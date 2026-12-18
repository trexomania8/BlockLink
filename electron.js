import { app, BrowserWindow, ipcMain } from 'electron';
import http from 'http';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWin = null;

function findMinecraftModsDir() {
  const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  const candidates = [
    path.join(appData, '.minecraft', 'mods'),
    path.join(appData, '.tlauncher', 'legacy', 'Minecraft', 'game', 'mods'),
    path.join(os.homedir(), 'Minecraft', 'mods')
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.dirname(dir))) {
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      return dir;
    }
  }
  const fallback = path.join(appData, '.minecraft', 'mods');
  fs.mkdirSync(fallback, { recursive: true });
  return fallback;
}

ipcMain.handle('install-mc-mod', async (_, ver) => {
  try {
    const cleanVer = String(ver || '').replace(/[^0-9.]/g, '');
    const modsSource = path.join(__dirname, 'mods-bin');
    const exactJar = path.join(modsSource, `BlockLinkBridge-${cleanVer}.jar`);
    const universalJar = path.join(modsSource, 'BlockLinkBridge-universal.jar');
    const srcJar = fs.existsSync(exactJar) ? exactJar : universalJar;

    if (!fs.existsSync(srcJar)) {
      return { ok: false, msg: `Файл мода для ${cleanVer} не найден. Дождитесь сборки новой версии клиента.` };
    }

    const targetDir = findMinecraftModsDir();
    // Удаляем старые версии моста BlockLink, чтобы не было конфликтов
    for (const f of fs.readdirSync(targetDir)) {
      if (f.startsWith('BlockLinkBridge-') && f.endsWith('.jar')) {
        fs.unlinkSync(path.join(targetDir, f));
      }
    }
    fs.copyFileSync(srcJar, path.join(targetDir, `BlockLinkBridge-${cleanVer}.jar`));
    return { ok: true, msg: `Мост для Minecraft ${cleanVer} установлен в ${targetDir}! Запустите Minecraft (Fabric).` };
  } catch (err) {
    return { ok: false, msg: 'Ошибка установки моста: ' + err.message };
  }
});

// Локальный мост на порту 25599: принимает реальный инвентарь с сервера/мира Minecraft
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
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  mainWin.loadURL('https://trexomania8.github.io/BlockLink/');
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
