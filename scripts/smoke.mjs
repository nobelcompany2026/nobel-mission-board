import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const files = ['index.html', 'src/main.js', 'src/styles.css', 'src/sessionAdapter.js', 'docs/session-contract.md'];
for (const f of files) {
  if (!fs.existsSync(path.join(root, f))) throw new Error(`missing ${f}`);
}

const src = fs.readFileSync(path.join(root, 'src/main.js'), 'utf8');
const banned = ['read-only', 'no spend', 'no auto-post', 'ส่งต่อจาก Chat', 'Preview Mode', 'Agent Split'];
for (const token of banned) {
  if (src.includes(token)) throw new Error(`unnecessary UI token found: ${token}`);
}

for (const token of ["'data-page': id", "'data-tab': id", "chat", "affiliate", "assets", "approvals", "video", "images", "script"]) {
  if (!src.includes(token)) throw new Error(`missing UI contract token: ${token}`);
}

const adapter = fs.readFileSync(path.join(root, 'src/sessionAdapter.js'), 'utf8');
for (const token of ['/api/ws', 'session.create', 'prompt.submit', '/api/plugins/nobel-chat/thread', '/api/plugins/nobel-chat/leaf']) {
  if (!adapter.includes(token)) throw new Error(`missing session adapter token: ${token}`);
}

console.log(JSON.stringify({ ok: true, checked: files.length, banned: banned.length }));
