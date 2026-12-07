// 只读：把 app.asar 里的指定文件写到临时目录，便于用 read/grep 查看。
// 用法：node scripts/_asar-read.mjs <asar内路径> [输出文件名]
import { openSync, readSync, closeSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const ASAR = 'D:/dsh/DSH NEXT/resources/app.asar';
const target = (process.argv[2] || '').replace(/\\/g, '/');
if (!target) throw new Error('usage: node _asar-read.mjs <path-inside-asar> [out-name]');
const outName = process.argv[3] || target.split('/').filter(Boolean).pop();

const fd = openSync(ASAR, 'r');
const head = Buffer.alloc(16);
readSync(fd, head, 0, 16, 0);
const headerSize = head.readUInt32LE(12);
const header = Buffer.alloc(headerSize);
readSync(fd, header, 0, headerSize, 16);
const root = JSON.parse(header.toString('utf8'));

let node = root;
for (const part of target.split('/').filter(Boolean)) {
  if (!node.files || !node.files[part]) throw new Error('not found: ' + target);
  node = node.files[part];
}
if (!node.files && (!node.size || !Number.isFinite(Number(node.offset)))) throw new Error('unsupported entry: ' + target);
const size = node.size;
const padded = Buffer.alloc(size);
// asar 头部 size 含 8 字节对齐填充，去掉尾部的 0x00。
readSync(fd, padded, 0, size, 16 + headerSize + Number(node.offset));
closeSync(fd);
let end = padded.length;
while (end > 0 && padded[end - 1] === 0) end -= 1;
// 部分条目带前导杂字节：从第一个 { 或 [ 开始截取。
let start = 0;
while (start < end && padded[start] !== 0x7b && padded[start] !== 0x5b) start += 1;
const trimmed = padded.subarray(start, end);

const directory = join(tmpdir(), 'vg-asar');
mkdirSync(directory, { recursive: true });
const out = join(directory, outName);
writeFileSync(out, trimmed);
console.log(out);
