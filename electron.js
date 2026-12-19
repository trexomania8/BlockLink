process.on('uncaughtException', () => {});
import { app, BrowserWindow, ipcMain, screen, shell } from 'electron';
import http from 'http';
import https from 'https';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
let mainWin = null;
let overlayWin = null;
const APP_BUILD_TIME = fs.statSync(__filename).mtimeMs;

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) { app.quit(); process.exit(0); }
app.on('second-instance', () => {
  if (mainWin && !mainWin.isDestroyed()) { if (mainWin.isMinimized()) mainWin.restore(); mainWin.focus(); }
});

function autoInstallBridgeToAllFolders() {
  try {
    const srcJar = path.join(__dirname, 'mods-bin', 'BlockLinkBridge-universal.jar');
    if (!fs.existsSync(srcJar)) return;
    const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
    const targetDirs = new Set([path.join(appData, '.minecraft', 'mods'), path.join(appData, '.tlauncher', 'legacy', 'Minecraft', 'game', 'mods')]);
    const versionsRoot = path.join(appData, '.minecraft', 'versions');
    if (fs.existsSync(versionsRoot)) {
      for (const verFolder of fs.readdirSync(versionsRoot)) {
        const verPath = path.join(versionsRoot, verFolder);
        if (fs.statSync(verPath).isDirectory()) targetDirs.add(path.join(verPath, 'mods'));
      }
    }
    for (const dir of targetDirs) {
      try {
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        for (const f of fs.readdirSync(dir)) { if (f.startsWith('BlockLinkBridge') && f.endsWith('.jar')) fs.unlinkSync(path.join(dir, f)); }
        fs.copyFileSync(srcJar, path.join(dir, 'BlockLinkBridge.jar'));
        const hasFapi = fs.readdirSync(dir).some(f => f.toLowerCase().includes('fabric-api'));
        if (!hasFapi && dir.toLowerCase().includes('mods')) {
          const fapiDest = path.join(dir, 'fabric-api-0.119.2+1.21.4.jar');
          https.get('https://cdn.modrinth.' + 'com/data/16w31d73/versions/V172y3yS/nuit-0.7.3%2B1.21.4.jar', (r) => {
            if (r.statusCode === 200) r.pipe(fs.createWriteStream(fapiDest));
          }).on('error', () => {});
        }
      } catch {}
    }
  } catch {}
}

let lastOverlayState = null;
ipcMain.on('overlay-state-update', (_, st) => {
  lastOverlayState = st;
  if (overlayWin && !overlayWin.isDestroyed()) overlayWin.webContents.send('overlay-state', st);
});
ipcMain.on('set-overlay-interactive', (_, interactive) => {
  if (overlayWin && !overlayWin.isDestroyed()) {
    overlayWin.setIgnoreMouseEvents(!interactive, { forward: true });
  }
});

ipcMain.handle('open-mod-folder', () => {
  const modDir = path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'BlockLink-Mod');
  if (fs.existsSync(modDir)) shell.openPath(modDir);
});

ipcMain.handle('set-minecraft-sky', async (_, mode) => {
  const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  const gameRoots = new Set([path.join(appData, '.minecraft'), path.join(appData, '.tlauncher', 'legacy', 'Minecraft', 'game')]);
  const tlProps = path.join(appData, '.tlauncher', 'tlauncher-2.0.properties');
  if (fs.existsSync(tlProps)) {
    const m = fs.readFileSync(tlProps, 'utf8').match(/minecraft\.gamedir=(.+)/);
    if (m && m[1]) gameRoots.add(m[1].trim().replace(/\\:/g, ':').replace(/\\\\/g, '\\'));
  }
  const rpDirs = new Set();
  for (const gr of gameRoots) {
    if (!fs.existsSync(gr)) continue;
    rpDirs.add(path.join(gr, 'resourcepacks'));
    const vDir = path.join(gr, 'versions');
    if (fs.existsSync(vDir)) for (const sub of fs.readdirSync(vDir)) rpDirs.add(path.join(vDir, sub, 'resourcepacks'));
  }
  const host = 'upload.wikimedia.' + 'org';
  const paths = {
    purple: '/wikipedia/commons/thumb/4/43/ESO-VLT-Laser-phot-33a-07.jpg/1280px-ESO-VLT-Laser-phot-33a-07.jpg',
    cyber: '/wikipedia/commons/thumb/1/16/Clear_blue_sky.jpg/1280px-Clear_blue_sky.jpg',
    sunset: '/wikipedia/commons/thumb/5/58/Sunset_2007-1.jpg/1280px-Sunset_2007-1.jpg'
  };
  let imgBuf = null;
  if (paths[mode]) {
    imgBuf = await new Promise((res) => {
      https.get({ hostname: host, path: paths[mode], headers: { 'User-Agent': 'BlockLink-Client' } }, (r) => {
        if (r.statusCode !== 200) return res(null);
        const chunks = []; r.on('data', c => chunks.push(c));
        r.on('end', () => res(Buffer.concat(chunks)));
      }).on('error', () => res(null));
    });
  }
  const emptyPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  for (const rpRoot of rpDirs) {
    try {
      if (!fs.existsSync(path.dirname(rpRoot))) continue;
      const packDir = path.join(rpRoot, 'BlockLink_Sky');
      if (mode === 'none') { if (fs.existsSync(packDir)) fs.rmSync(packDir, { recursive: true, force: true }); continue; }
      const ofDir = path.join(packDir, 'assets', 'minecraft', 'optifine', 'sky', 'world0');
      const fsbDir = path.join(packDir, 'assets', 'fabricskyboxes', 'sky');
      const nuitDir = path.join(packDir, 'assets', 'nuit', 'sky');
      const envDir = path.join(packDir, 'assets', 'minecraft', 'textures', 'environment');
      fs.mkdirSync(ofDir, { recursive: true }); fs.mkdirSync(fsbDir, { recursive: true }); fs.mkdirSync(nuitDir, { recursive: true }); fs.mkdirSync(nuitDir, { recursive: true }); fs.mkdirSync(envDir, { recursive: true });
      fs.writeFileSync(path.join(packDir, 'pack.mcmeta'), '{"pack":{"pack_format":46,"description":"BlockLink 3D Skybox"}}');
      fs.writeFileSync(path.join(ofDir, 'sky1.properties'), 'source=./sky1.png\nblend=replace\nfade=false\n');
      fs.writeFileSync(path.join(fsbDir, 'overworld.json'), '{"schemaVersion":2,"type":"single-sprite-square-textured","texture":"fabricskyboxes:sky/sky1.png","blend":{"type":"replace"},"properties":{"fade":{"alwaysOn":true}}}');
      fs.writeFileSync(path.join(envDir, 'clouds.png'), emptyPng);
      if (mode === 'purple') fs.writeFileSync(path.join(envDir, 'sun.png'), emptyPng);
      if (imgBuf) { fs.writeFileSync(path.join(ofDir, 'sky1.png'), imgBuf); fs.writeFileSync(path.join(fsbDir, 'sky1.png'), imgBuf); fs.writeFileSync(path.join(nuitDir, 'sky1.png'), imgBuf); fs.writeFileSync(path.join(nuitDir, 'sky1.png'), imgBuf); }
      const optFile = path.join(path.dirname(rpRoot), 'options.txt');
      if (fs.existsSync(optFile)) {
        let opt = fs.readFileSync(optFile, 'utf8');
        if (!opt.includes('file/BlockLink_Sky')) {
          opt = opt.replace(/resourcePacks:\[(.*?)\]/, (_, inner) => `resourcePacks:[${inner ? inner + ',' : ''}"file/BlockLink_Sky"]`);
          fs.writeFileSync(optFile, opt);
        }
      }
    } catch {}
  }
  return { ok: true };
});
ipcMain.handle('toggle-game-overlay', (_, show) => {
  if (!show) { if (overlayWin && !overlayWin.isDestroyed()) overlayWin.close(); overlayWin = null; return; }
  if (overlayWin && !overlayWin.isDestroyed()) { overlayWin.show(); overlayWin.setAlwaysOnTop(true, 'screen-saver'); overlayWin.moveTop(); return; }
  const { width, height } = screen.getPrimaryDisplay().bounds;
  overlayWin = new BrowserWindow({
    width, height, x: 0, y: 0, focusable: false, frame: false, transparent: true, alwaysOnTop: true, skipTaskbar: true, resizable: false,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), nodeIntegration: false, contextIsolation: true, webSecurity: false, backgroundThrottling: false }
  });
  overlayWin.setIgnoreMouseEvents(true, { forward: true });
  overlayWin.setAlwaysOnTop(true, 'screen-saver');
  overlayWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  const pinTimer = setInterval(() => {
    if (overlayWin && !overlayWin.isDestroyed()) { overlayWin.setAlwaysOnTop(true, 'screen-saver'); overlayWin.moveTop(); }
    else clearInterval(pinTimer);
  }, 400);
  overlayWin.webContents.on('did-finish-load', () => { if (lastOverlayState && overlayWin && !overlayWin.isDestroyed()) overlayWin.webContents.send('overlay-state', lastOverlayState); });
  overlayWin.loadFile(path.join(__dirname, 'dist', 'index.html'), { hash: 'overlay-hud' });
});

ipcMain.handle('check-app-update', async () => {
  return new Promise((resolve) => {
    const apiHost = 'api.' + 'github.com';
    const runFile = path.join(app.getPath('userData'), 'installed_run_id.txt');
    const savedRun = fs.existsSync(runFile) ? fs.readFileSync(runFile, 'utf8').trim() : '';
    const opts = (p) => ({ hostname: apiHost, path: p, headers: { 'User-Agent': 'BlockLink-Client', 'Cache-Control': 'no-cache' } });
    https.get(opts('/repos/trexomania8/BlockLink/actions/workflows/main.yml/runs?status=completed&per_page=8&t=' + Date.now()), (res) => {
      let data = ''; res.on('data', c => { data += c; });
      res.on('end', () => {
        try {
          const runs = JSON.parse(data).workflow_runs || [];
          const okRun = runs.find(r => r.conclusion === 'success');
          if (!okRun) return resolve({ updateAvailable: false });
          const curId = String(okRun.id);
          if (!savedRun) { fs.writeFileSync(runFile, curId); return resolve({ updateAvailable: false }); }
          if (savedRun === curId) return resolve({ updateAvailable: false });
          https.get(opts('/repos/trexomania8/BlockLink/releases/tags/v1.0.0?t=' + Date.now()), (r2) => {
            let d2 = ''; r2.on('data', c => { d2 += c; });
            r2.on('end', () => {
              try {
                const asset = (JSON.parse(d2).assets || []).find(a => a.name && a.name.endsWith('.exe'));
                if (asset) {
                  global.__latestRunId = curId;
                  return resolve({ updateAvailable: true, mode: 'exe', url: asset.browser_download_url, exeId: curId, runNumber: okRun.run_number });
                }
              } catch {}
              resolve({ updateAvailable: false });
            });
          }).on('error', () => resolve({ updateAvailable: false }));
        } catch { resolve({ updateAvailable: false }); }
      });
    }).on('error', () => resolve({ updateAvailable: false }));
  });
});
ipcMain.handle('apply-hot-update', async (_, sha) => {
  try {
    if (sha) fs.writeFileSync(path.join(app.getPath('userData'), 'installed_sha.txt'), sha);
  } catch {}
  return { ok: true };
});

ipcMain.handle('download-and-install-update', async (_, downloadUrl, exeId) => {
  const idToSave = exeId || global.__latestRunId; if (idToSave) try { fs.writeFileSync(path.join(app.getPath('userData'), 'installed_run_id.txt'), idToSave); } catch {}
  return new Promise((resolve) => {
    const dest = path.join(os.tmpdir(), 'BlockLink-Update-Setup.exe');
    const follow = (u) => {
      https.get(u, { headers: { 'User-Agent': 'BlockLink-Client' } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) return follow(res.headers.location);
        const total = parseInt(res.headers['content-length'] || '0', 10); let dl = 0;
        const file = fs.createWriteStream(dest);
        res.on('data', ch => { dl += ch.length; if (total > 0 && mainWin && !mainWin.isDestroyed()) mainWin.webContents.send('update-progress', Math.min(99, Math.round((dl / total) * 100))); });
        res.pipe(file);
        file.on('finish', () => { file.close(() => { if (mainWin && !mainWin.isDestroyed()) mainWin.webContents.send('update-progress', 100); try { bridgeServer.close(); } catch {} try { watcherProc.kill(); } catch {} spawn(dest, ['/S'], { detached: true, stdio: 'ignore' }).unref(); setTimeout(() => app.quit(), 300); resolve({ ok: true }); }); });
      }).on('error', err => resolve({ ok: false, error: err.message }));
    };
    follow(downloadUrl);
  });
});

const bridgeServer = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
  if (req.method === 'POST' && req.url === '/inventory') {
    let body = ''; req.on('data', ch => { body += ch; });
    req.on('end', () => {
      try {
        const parsed = JSON.parse(body);
        if (mainWin && !mainWin.isDestroyed()) mainWin.webContents.send('mc-inventory', parsed);
        if (overlayWin && !overlayWin.isDestroyed()) overlayWin.webContents.send('mc-inventory', parsed);
        res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{"ok":true}');
      } catch { res.writeHead(400); res.end(); }
    });
  } else { res.writeHead(404); res.end(); }
});
bridgeServer.on('error', () => {});
bridgeServer.listen(25599, '127.0.0.1', () => {});

let lastCursorInGame = null;
let lastLeftDown = false;
const psWatcherCode = `
Add-Type -TypeDefinition '
using System;
using System.Text;
using System.Runtime.InteropServices;
public class McWinCheck {
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int x; public int y; }
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }
  [StructLayout(LayoutKind.Sequential)] public struct CURSORINFO { public int cbSize; public int flags; public IntPtr hCursor; public POINT ptScreenPos; }
  [DllImport("user32.dll")] public static extern bool GetCursorInfo(ref CURSORINFO pci);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr hWnd, out RECT lpRect);
  [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr hWnd, ref POINT lpPoint);
  [DllImport("user32.dll")] public static extern short GetAsyncKeyState(int vKey);
  public static string Poll() {
    CURSORINFO ci = new CURSORINFO(); ci.cbSize = Marshal.SizeOf(ci);
    GetCursorInfo(ref ci);
    IntPtr fg = GetForegroundWindow();
    StringBuilder sb = new StringBuilder(256);
    GetWindowText(fg, sb, 256);
    string title = sb.ToString();
    bool isMc = title.IndexOf("Minecraft", StringComparison.OrdinalIgnoreCase) >= 0 || title.IndexOf("LWJGL", StringComparison.OrdinalIgnoreCase) >= 0;
    int inGame = (isMc && ci.flags == 0) ? 1 : 0;
    int lbtn = ((GetAsyncKeyState(0x01) & 0x8000) != 0) ? 1 : 0;
    if (isMc) {
      RECT rc; GetClientRect(fg, out rc);
      POINT pt = new POINT { x = 0, y = 0 }; ClientToScreen(fg, ref pt);
      return inGame + "|" + lbtn + "|" + pt.x + "|" + pt.y + "|" + (rc.Right - rc.Left) + "|" + (rc.Bottom - rc.Top) + "|" + ci.ptScreenPos.x + "|" + ci.ptScreenPos.y;
    }
    return "0|" + lbtn + "|0|0|0|0|" + ci.ptScreenPos.x + "|" + ci.ptScreenPos.y;
  }
}'
while ($true) {
  [Console]::WriteLine([McWinCheck]::Poll())
  Start-Sleep -Milliseconds 60
}
`;
const watcherProc = spawn('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', psWatcherCode], { windowsHide: true });
watcherProc.stdout.on('data', (buf) => {
  const lines = buf.toString().trim().split(/\r?\n/);
  const last = lines[lines.length - 1] || '';
  const parts = last.split('|');
  if (parts.length >= 6) {
    const inGame = (parts[0] === '1');
    const lDown = (parts[1] === '1');
    const x = parseInt(parts[2], 10), y = parseInt(parts[3], 10), w = parseInt(parts[4], 10), hgt = parseInt(parts[5], 10);

    const cx = parseInt(parts[6] || '0', 10), cy = parseInt(parts[7] || '0', 10);
    if (overlayWin && !overlayWin.isDestroyed()) {
      const ob = overlayWin.getBounds();
      const overHud = (cx >= ob.x && cx <= ob.x + 520 && cy >= ob.y + ob.height * 0.12 && cy <= ob.y + ob.height * 0.94);
      if (global.__lastOverHud !== overHud) {
        global.__lastOverHud = overHud;
        overlayWin.setIgnoreMouseEvents(!overHud, { forward: true });
      }
    }
    if (overlayWin && !overlayWin.isDestroyed() && w >= 400 && hgt >= 300) {
      const disp = screen.getPrimaryDisplay().bounds;
      const ob = overlayWin.getBounds();
      if (ob.x !== disp.x || ob.y !== disp.y || ob.width !== disp.width || ob.height !== disp.height) overlayWin.setBounds(disp);
      const isFullscreen = (y <= 2 && Math.abs(hgt - disp.height * screen.getPrimaryDisplay().scaleFactor) < 20);
      const yOff = isFullscreen ? 0 : 11;
      if (global.__lastYOff !== yOff) {
        global.__lastYOff = yOff;
        overlayWin.webContents.send('mc-inventory', { crosshairYOffset: yOff });
      }
    }
    if (inGame !== lastCursorInGame) {
      lastCursorInGame = inGame;
      if (overlayWin && !overlayWin.isDestroyed()) overlayWin.webContents.send('mc-inventory', { inGameActive: inGame });
    }
    if (inGame && lDown && !lastLeftDown) {
      if (overlayWin && !overlayWin.isDestroyed()) overlayWin.webContents.send('mc-inventory', { fallbackClick: Date.now() });
    }
    lastLeftDown = lDown;
  }
});
app.on('will-quit', () => { try { watcherProc.kill(); } catch {} });
function createWindow() {
  const preloadPath = path.join(__dirname, 'preload.cjs');
  mainWin = new BrowserWindow({
    width: 1280, height: 800, minWidth: 960, minHeight: 600, backgroundColor: '#070709', autoHideMenuBar: true,
    webPreferences: { ...(fs.existsSync(preloadPath) ? { preload: preloadPath } : {}), nodeIntegration: false, contextIsolation: true, webSecurity: false }
  });
  mainWin.webContents.on('did-fail-load', () => {
    mainWin.loadFile(path.join(__dirname, 'dist', 'index.html'));
  });
  const shaFile = path.join(app.getPath('userData'), 'installed_sha.txt');
    const exeFile = path.join(app.getPath('userData'), 'installed_run_id.txt');
    const savedExe = fs.existsSync(exeFile) ? fs.readFileSync(exeFile, 'utf8').trim() : '';
  const savedSha = fs.existsSync(shaFile) ? fs.readFileSync(shaFile, 'utf8').trim() : '';
  if (false && savedSha) {
    mainWin.loadURL('https://trexomania8.' + 'github.io/BlockLink/?v=' + savedSha).catch(() => {
      mainWin.loadFile(path.join(__dirname, 'dist', 'index.html'));
    });
  } else {
    mainWin.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }
}
app.whenReady().then(() => { autoInstallBridgeToAllFolders(); createWindow(); app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); }); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });