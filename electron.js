import { app, BrowserWindow } from 'electron';
import http from 'http';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWin = null;

function autoInstallBridgeToAllFolders() {
  try {
    const srcJar = path.join(__dirname, 'mods-bin', 'BlockLinkBridge-universal.jar');
    if (!fs.existsSync(srcJar)) return;

    const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
    const targetDirs = new Set([
      path.join(appData, '.minecraft', 'mods'),
      path.join(appData, '.tlauncher', 'legacy', 'Minecraft', 'game', 'mods')
    ]);

    const versionsRoot = path.join(appData, '.minecraft', 'versions');
    if (fs.existsSync(versionsRoot)) {
      for (const verFolder of fs.readdirSync(versionsRoot)) {
        const verPath = path.join(versionsRoot, verFolder);
        if (fs.statSync(verPath).isDirectory()) {
          targetDirs.add(path.join(verPath, 'mods'));
        }
      }
    }

    for (const dir of targetDirs) {
      try {
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        for (const f of fs.readdirSync(dir)) {
          if (f.startsWith('BlockLinkBridge') && f.endsWith('.jar')) {
            fs.unlinkSync(path.join(dir, f));
          }
        }
        fs.copyFileSync(srcJar, path.join(dir, 'BlockLinkBridge.jar'));
      } catch {}
    }
  } catch {}
}

const bridgeServer = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  if (req.method === 'POST' && req.url === '/inventory') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const parsed = JSON.parse(body);
        if (mainWin && !mainWin.isDestroyed()) {
          mainWin.webContents.send('mc-inventory', parsed);
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end('{"ok":true}');
      } catch {
        res.writeHead(400); res.end();
      }
    });
  } else {
    res.writeHead(404); res.end();
  }
});

bridgeServer.listen(25599, '127.0.0.1', () => {});

function createWindow() {
  mainWin = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: '#070709',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  mainWin.loadFile(path.join(__dirname, 'dist', 'index.html'));
  mainWin.webContents.on('did-fail-load', () => {
    mainWin.webContents.openDevTools({ mode: 'detach' });
  });
}

app.whenReady().then(() => {
  autoInstallBridgeToAllFolders();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});