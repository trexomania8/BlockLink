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

ipcMain.handle('toggle-game-overlay', (_, show) => {
  if (!show) { if (overlayWin && !overlayWin.isDestroyed()) overlayWin.close(); overlayWin = null; return; }
  if (overlayWin && !overlayWin.isDestroyed()) { overlayWin.show(); return; }
  const { width, height } = screen.getPrimaryDisplay().bounds;
  overlayWin = new BrowserWindow({
    width, height, x: 0, y: 0, frame: false, transparent: true, alwaysOnTop: true, skipTaskbar: true, resizable: false,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), nodeIntegration: false, contextIsolation: true, webSecurity: false, backgroundThrottling: false }
  });
  overlayWin.setIgnoreMouseEvents(true, { forward: true });
  overlayWin.setAlwaysOnTop(true, 'screen-saver');
  overlayWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  const pinTimer = setInterval(() => {
    if (overlayWin && !overlayWin.isDestroyed()) overlayWin.setAlwaysOnTop(true, 'screen-saver');
    else clearInterval(pinTimer);
  }, 1500);
  overlayWin.webContents.on('did-finish-load', () => { if (lastOverlayState && overlayWin && !overlayWin.isDestroyed()) overlayWin.webContents.send('overlay-state', lastOverlayState); });
  overlayWin.loadFile(path.join(__dirname, 'dist', 'index.html'), { hash: 'overlay-hud' });
});

ipcMain.handle('check-app-update', async () => {
  return new Promise((resolve) => {
    const apiHost = 'api.' + 'github.com';
    const shaFile = path.join(app.getPath('userData'), 'installed_sha.txt');
    const savedSha = fs.existsSync(shaFile) ? fs.readFileSync(shaFile, 'utf8').trim() : '';
    https.get({ hostname: apiHost, path: '/repos/trexomania8/BlockLink/releases/tags/v1.0.0', headers: { 'User-Agent': 'BlockLink-Client' } }, (res) => {
      let data = ''; res.on('data', c => { data += c; });
      res.on('end', () => {
        try {
          const asset = (JSON.parse(data).assets || []).find(a => a.name && a.name.endsWith('.exe'));
          if (asset && (new Date(asset.updated_at).getTime() - APP_BUILD_TIME > 180000)) return resolve({ updateAvailable: true, mode: 'exe', url: asset.browser_download_url });
        } catch {}
        https.get({ hostname: apiHost, path: '/repos/trexomania8/BlockLink/commits/main', headers: { 'User-Agent': 'BlockLink-Client' } }, (res2) => {
          let d2 = ''; res2.on('data', c => { d2 += c; });
          res2.on('end', () => {
            try {
              const latestSha = JSON.parse(d2).sha || '';
              if (!savedSha && latestSha) { fs.writeFileSync(shaFile, latestSha); return resolve({ updateAvailable: false }); }
              if (latestSha && savedSha && latestSha !== savedSha) return resolve({ updateAvailable: true, mode: 'hot', sha: latestSha });
            } catch {}
            resolve({ updateAvailable: false });
          });
        }).on('error', () => resolve({ updateAvailable: false }));
      });
    }).on('error', () => resolve({ updateAvailable: false }));
  });
});

ipcMain.handle('apply-hot-update', async (_, sha) => {
  if (sha) fs.writeFileSync(path.join(app.getPath('userData'), 'installed_sha.txt'), sha);
  if (mainWin && !mainWin.isDestroyed()) await mainWin.loadURL('https://trexomania8.' + 'github.io/BlockLink/?v=' + Date.now());
  return { ok: true };
});

ipcMain.handle('download-and-install-update', async (_, downloadUrl) => {
  return new Promise((resolve) => {
    const dest = path.join(os.tmpdir(), 'BlockLink-Update-Setup.exe');
    const follow = (u) => {
      https.get(u, { headers: { 'User-Agent': 'BlockLink-Client' } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) return follow(res.headers.location);
        const total = parseInt(res.headers['content-length'] || '0', 10); let dl = 0;
        const file = fs.createWriteStream(dest);
        res.on('data', ch => { dl += ch.length; if (total > 0 && mainWin && !mainWin.isDestroyed()) mainWin.webContents.send('update-progress', Math.min(99, Math.round((dl / total) * 100))); });
        res.pipe(file);
        file.on('finish', () => { file.close(() => { if (mainWin && !mainWin.isDestroyed()) mainWin.webContents.send('update-progress', 100); spawn(dest, ['/S'], { detached: true, stdio: 'ignore' }).unref(); setTimeout(() => app.quit(), 800); resolve({ ok: true }); }); });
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
const psWatcherCode = `
Add-Type -TypeDefinition '
using System;
using System.Text;
using System.Runtime.InteropServices;
public class McWinCheck {
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int x; public int y; }
  [StructLayout(LayoutKind.Sequential)] public struct CURSORINFO { public int cbSize; public int flags; public IntPtr hCursor; public POINT ptScreenPos; }
  [DllImport("user32.dll")] public static extern bool GetCursorInfo(ref CURSORINFO pci);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
  public static string Poll() {
    CURSORINFO ci = new CURSORINFO(); ci.cbSize = Marshal.SizeOf(ci);
    GetCursorInfo(ref ci);
    IntPtr fg = GetForegroundWindow();
    StringBuilder sb = new StringBuilder(256);
    GetWindowText(fg, sb, 256);
    string title = sb.ToString();
    bool isMc = title.IndexOf("Minecraft", StringComparison.OrdinalIgnoreCase) >= 0 || title.IndexOf("LWJGL", StringComparison.OrdinalIgnoreCase) >= 0;
    return (isMc && ci.flags == 0) ? "1" : "0";
  }
}'
while ($true) {
  [Console]::WriteLine([McWinCheck]::Poll())
  Start-Sleep -Milliseconds 150
}
`;
const watcherProc = spawn('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', psWatcherCode], { windowsHide: true });
watcherProc.stdout.on('data', (buf) => {
  const val = buf.toString().trim().slice(-1);
  if (val === '1' || val === '0') {
    const inGame = (val === '1');
    if (inGame !== lastCursorInGame) {
      lastCursorInGame = inGame;
      if (overlayWin && !overlayWin.isDestroyed()) overlayWin.webContents.send('mc-inventory', { inGameActive: inGame });
    }
  }
});
app.on('will-quit', () => { try { watcherProc.kill(); } catch {} });

function createWindow() {
  const preloadPath = path.join(__dirname, 'preload.cjs');
  mainWin = new BrowserWindow({
    width: 1280, height: 800, minWidth: 960, minHeight: 600, backgroundColor: '#070709', autoHideMenuBar: true,
    webPreferences: { ...(fs.existsSync(preloadPath) ? { preload: preloadPath } : {}), nodeIntegration: false, contextIsolation: true, webSecurity: false }
  });
  const shaFile = path.join(app.getPath('userData'), 'installed_sha.txt');
  const savedSha = fs.existsSync(shaFile) ? fs.readFileSync(shaFile, 'utf8').trim() : '';
  if (savedSha) {
    mainWin.loadURL('https://trexomania8.' + 'github.io/BlockLink/?v=' + savedSha).catch(() => {
      mainWin.loadFile(path.join(__dirname, 'dist', 'index.html'));
    });
  } else {
    mainWin.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }
}
app.whenReady().then(() => { autoInstallBridgeToAllFolders(); createWindow(); app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); }); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });