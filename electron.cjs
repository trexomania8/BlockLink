const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

let mainWin;

function startMinecraftBridge() {
  const server = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method === 'POST' && req.url === '/sync') {
      let body = '';
      req.on('data', chunk => { body += chunk; });
      req.on('end', () => {
        try {
          const data = JSON.parse(body);
          if (mainWin && !mainWin.isDestroyed()) {
            mainWin.webContents.send('mc-sync', data);
          }
        } catch {}
        res.writeHead(200);
        res.end('ok');
      });
    } else {
      res.writeHead(404);
      res.end();
    }
  });
  server.listen(25599, '127.0.0.1');
}

ipcMain.handle('install-mc-mod', async (_, version) => {
  const defaultMods = path.join(process.env.APPDATA || '', '.minecraft', 'mods');
  let targetDir = defaultMods;

  if (!fs.existsSync(defaultMods)) {
    const res = await dialog.showOpenDialog(mainWin, {
      title: 'Выберите папку .minecraft/mods',
      properties: ['openDirectory']
    });
    if (res.canceled || !res.filePaths[0]) return { ok: false, msg: 'Установка отменена' };
    targetDir = res.filePaths[0];
  }

  const modSource = path.join(__dirname, 'mods-bin', `BlockLinkBridge-${version}.jar`);
  if (!fs.existsSync(modSource)) {
    return { ok: false, msg: `Файл моста для ${version} ещё не скомпилирован в сборке.` };
  }

  fs.copyFileSync(modSource, path.join(targetDir, 'BlockLinkBridge.jar'));
  return { ok: true, msg: `Мост для ${version} установлен в ${targetDir}` };
});

app.whenReady().then(() => {
  startMinecraftBridge();
  mainWin = new BrowserWindow({
    width: 1280,
    height: 800,
    autoHideMenuBar: true,
    backgroundColor: '#070709',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });
  mainWin.loadFile('dist/index.html');
});
