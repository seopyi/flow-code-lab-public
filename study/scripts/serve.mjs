import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, resolve, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../dist');
const port = 2010;
const contentTypes = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405, { Allow: 'GET, HEAD' }); res.end(); return; }
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const target = resolve(root, path === '/' ? 'index.html' : `.${path}`);
    if (!target.startsWith(root + sep) || path.split(/[\\/]/).some(part => part.startsWith('.'))) {
      res.writeHead(403); res.end('Forbidden'); return;
    }
    if (!(await stat(target)).isFile()) { res.writeHead(404); res.end('Not found'); return; }
    const bytes = await readFile(target);
    res.writeHead(200, { 'Content-Type': contentTypes[extname(target)] ?? 'application/octet-stream', 'Content-Length': bytes.length, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : bytes);
  } catch (error) {
    const status = error instanceof URIError ? 400 : error?.code === 'ENOENT' ? 404 : 500;
    res.writeHead(status); res.end(status === 404 ? 'Not found' : 'Request failed');
  }
});
server.on('error', error => { process.stderr.write(`${error.message}\n`); process.exitCode = 1; });
server.listen(port, '0.0.0.0', () => process.stdout.write(`Flow study ready at http://localhost:${port}/\n`));
