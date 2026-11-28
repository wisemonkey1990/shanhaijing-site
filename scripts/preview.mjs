import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');
const localMedia = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../shj-img/site');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.xml': 'application/xml' };
const port = Number(process.env.PORT ?? 4173);

http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if ((url.startsWith('/media/') || url.startsWith('/_media/')) && fs.existsSync(localMedia)) {
    const prefix = url.startsWith('/media/') ? '/media/' : '/_media/';
    const mf = path.join(localMedia, url.slice(prefix.length));
    if (mf.startsWith(localMedia) && fs.existsSync(mf) && fs.statSync(mf).isFile()) {
      res.writeHead(200, { 'content-type': types[path.extname(mf)] ?? 'application/octet-stream' });
      fs.createReadStream(mf).pipe(res);
      return;
    }
  }
  const candidates = [path.join(dist, url), path.join(dist, url, 'index.html')];
  const file = candidates.find((f) => f.startsWith(dist) && fs.existsSync(f) && fs.statSync(f).isFile());
  if (!file) {
    res.writeHead(404, { 'content-type': types['.html'] });
    res.end(fs.readFileSync(path.join(dist, '404.html')));
    return;
  }
  res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(port, () => console.log(`http://localhost:${port}`));
