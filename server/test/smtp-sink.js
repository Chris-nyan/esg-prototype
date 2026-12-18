// Minimal SMTP sink for local tests: accepts every message and appends it to the given log file.
const net = require('net');
const fs = require('fs');

const out = process.argv[2];
net.createServer((sock) => {
  let inData = false;
  let buf = '';
  sock.write('220 sink\r\n');
  sock.on('data', (chunk) => {
    buf += chunk.toString();
    for (;;) {
      if (inData) {
        const end = buf.indexOf('\r\n.\r\n');
        if (end === -1) return;
        fs.appendFileSync(out, `${buf.slice(0, end)}\n=====MSG=====\n`);
        buf = buf.slice(end + 5);
        inData = false;
        sock.write('250 queued\r\n');
        continue;
      }
      const i = buf.indexOf('\r\n');
      if (i === -1) return;
      const line = buf.slice(0, i);
      buf = buf.slice(i + 2);
      const cmd = line.slice(0, 4).toUpperCase();
      if (cmd === 'EHLO' || cmd === 'HELO') sock.write('250-sink\r\n250 AUTH PLAIN LOGIN\r\n');
      else if (cmd === 'AUTH') sock.write('235 ok\r\n');
      else if (cmd === 'DATA') { inData = true; sock.write('354 go\r\n'); }
      else if (cmd === 'QUIT') { sock.write('221 bye\r\n'); sock.end(); return; }
      else sock.write('250 ok\r\n');
    }
  });
}).listen(Number(process.argv[3] || 2525), '127.0.0.1');
