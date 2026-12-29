const {app, BrowserWindow} = require('electron');
const fs = require('node:fs');
const http = require('node:http');
const server = http.createServer((req, res) => {
  res.setHeader('content-type','text/html');
  res.end('<html><body></body></html>');
});
setTimeout(()=>app.exit(2),90000);
app.whenReady().then(async()=>{
  server.listen(0,'127.0.0.1', async()=>{
    try {
      const w = new BrowserWindow({show:false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}});
      await w.loadURL('http://127.0.0.1:'+server.address().port);
      console.log('Electron',process.versions.electron,process.versions.chrome);
      const result = await w.webContents.executeJavaScript(fs.readFileSync('browser.js','utf8')+'\n;window.probe('+JSON.stringify(process.env.GOOSE_SERVER__SECRET_KEY)+')');
      console.log(JSON.stringify(result));
      app.exit(result.ok?0:1);
    } catch (e) { console.error(String(e.message).split('?')[0].slice(0,200)); app.exit(1); }
  });
});
