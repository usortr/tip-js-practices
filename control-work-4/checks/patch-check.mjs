// КР4, задание 1: PATCH /api/tasks/4 против сервера ПР10 (чтение/запись разделены).
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const P10 = fileURLToPath(new URL('../../practice-10/', import.meta.url));
const API = 'http://127.0.0.1:5505/api';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const proc = spawn('node', ['src/server.js'], { cwd: P10, stdio: 'ignore' });
try {
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(API + '/health')).ok) break;
    } catch {}
    await sleep(150);
  }
  console.log('$ curl -i -X PATCH http://127.0.0.1:5505/api/tasks/4 \\');
  console.log('    -H "Content-Type: application/json" -d \'{"completed":true}\'');
  const r = await fetch(API + '/tasks/4', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ completed: true }),
  });
  const text = await r.text();
  console.log(`HTTP/1.1 ${r.status} ${r.statusText}`);
  for (const [k, v] of r.headers) console.log(`${k}: ${v}`);
  console.log();
  console.log(text);
  console.log();
  console.log('$ curl -s http://127.0.0.1:5505/api/tasks/4   # повторное чтение');
  const after = await (await fetch(API + '/tasks/4')).json();
  console.log(JSON.stringify(after));
  await fetch(API + '/debug/reset', { method: 'POST' });
} finally {
  proc.kill('SIGTERM');
}
