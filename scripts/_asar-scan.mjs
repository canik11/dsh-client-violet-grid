// 只读：在 DSH 的 app.asar 里按内容搜关键词，打印命中的文件路径。
// 用法：node scripts/_asar-scan.mjs requestRejection
import { openSync, readSync, closeSync } from 'node:fs';

const ASAR = 'D:/dsh/DSH NEXT/resources/app.asar';
const keyword = process.argv[2];
if (!keyword) throw new Error('usage: node _asar-scan.mjs <keyword>');

const fd = openSync(ASAR, 'r');
const head = Buffer.alloc(16);
readSync(fd, head, 0, 16, 0);
const headerSize = head.readUInt32LE(12);
const header = Buffer.alloc(headerSize);
readSync(fd, header, 0, headerSize, 16);
const json = JSON.parse(header.toString('utf8'));
const entries = [];
(function walk(node, path) {
  for (const [name, value] of Object.entries(node.files || {})) {
    const next = path + '/' + name;
    if (value.files) walk(value, next);
    else if (value.size > 0 && Number.isFinite(Number(value.offset))) entries.push({ path: next, offset: Number(value.offset), size: value.size });
  }
})(json, '');

const hits = [];
for (const entry of entries) {
  if (entry.size > 8 * 1024 * 1024) continue;
  const body = Buffer.alloc(entry.size);
  readSync(fd, body, 0, entry.size, 16 + headerSize + entry.offset);
  const text = body.toString('utf8');
  if (text.includes(keyword)) hits.push(entry.path);
}
closeSync(fd);
console.log(hits.slice(0, 60).join('\n'));
console.log('total hits:', hits.length);
