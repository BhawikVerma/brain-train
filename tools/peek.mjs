import fs from 'node:fs'; import zlib from 'node:zlib';
const d = zlib.createZstdDecompress(); let out = '';
d.on('data', c => out += c); d.on('error', () => {}); d.on('close', fin); d.on('end', fin);
let done = false;
function fin() { if (done) return; done = true; const lines = out.split('\n'); console.log(lines.length); console.log(lines.slice(0, 3).join('\n')); }
fs.createReadStream(process.argv[2]).pipe(d);
