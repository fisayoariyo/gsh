import http from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import {resolve, extname, join} from 'node:path';
import {createStore, validate, communityPrompt} from './store.mjs';

const dev = process.argv.includes('--dev');
const store = createStore(process.env.MOTION_DB || './data/motion.sqlite');
const vite = dev ? await (await import('vite')).createServer({server:{middlewareMode:true},appType:'spa'}) : null;
const root = resolve('dist');
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.ttf':'font/ttf','.svg':'image/svg+xml','.json':'application/json'};
const requests = new Map();
function json(res, status, data) {
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
}
async function body(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 8192) throw new Error('too large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString());
}
const server = http.createServer(async (req,res) => {
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options','DENY');
  const path = new URL(req.url,'http://localhost').pathname;
  try {
    if (path === '/api/community' && req.method === 'GET') return json(res,200,{prompt:communityPrompt(),posts:store.publicAnswers()});
    if (['/api/join','/api/answers'].includes(path) && req.method === 'POST') {
      if (!req.headers['content-type']?.startsWith('application/json')) return json(res,415,{error:'Please send JSON.'});
      // Same-origin requests only. Configure the public origin when running behind a proxy.
      if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host &&
          req.headers.origin !== process.env.PUBLIC_ORIGIN) return json(res,403,{error:'Request not allowed.'});
      const now = Date.now(), ip = req.socket.remoteAddress;
      for (const [key,value] of requests) if (now - value.start > 600000) requests.delete(key);
      const entry = requests.get(ip) || {start:now,count:0};
      if (++entry.count > 30) return json(res,429,{error:'Too many attempts. Please try again later.'});
      requests.set(ip,entry);
      const raw = await body(req);
      if (path === '/api/answers') {
        if (typeof raw.name !== 'string' || !raw.name.trim() || raw.name.trim().length > 60 ||
            typeof raw.answer !== 'string' || !raw.answer.trim() || raw.answer.trim().length > 600 || raw.consent !== true)
          return json(res,400,{error:'Add your name, answer and permission to share.'});
        store.addAnswer(raw.name.trim(),raw.answer.trim());
        return json(res,200,{ok:true});
      }
      const input = validate(raw);
      if (!input) return json(res,400,{error:'Check your details and consent, then try again.'});
      store.join(input);
      return json(res,200,{ok:true});
    }
    if (path.startsWith('/api/')) return json(res,404,{error:'Not found.'});
    if (vite) return vite.middlewares(req,res);
    if (req.method !== 'GET' && req.method !== 'HEAD') {res.writeHead(405); return res.end();}
    const page = ['/', '/founding', '/founding/', '/community', '/community/'].includes(path) ? '/index.html' : path;
    const file = resolve(root, '.' + decodeURIComponent(page));
    if (!file.startsWith(root + '\\') && !file.startsWith(root + '/')) {res.writeHead(403); return res.end();}
    if (!(await stat(file)).isFile()) {res.writeHead(404); return res.end();}
    res.writeHead(200,{'Content-Type':types[extname(file)] || 'application/octet-stream'});
    res.end(req.method === 'HEAD' ? undefined : await readFile(file));
  } catch {
    if (!res.headersSent) {res.writeHead(path.startsWith('/api/') ? 400 : 404); res.end();}
    else res.end();
  }
});
server.listen(Number(process.env.PORT || 3000),'0.0.0.0',() => console.log('Motion listening on port ' + (process.env.PORT || 3000)));
