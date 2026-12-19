// A tiny SMTP server for local testing: it accepts every email and saves it to ./mail/<to>.eml.
// Nothing leaves this computer. Usage: node smtp-sink.mjs [port=2500]
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.argv[2] || 2500);
const DIR = path.join(path.dirname(new URL(import.meta.url).pathname), 'mail');
fs.mkdirSync(DIR, { recursive: true });

net.createServer((s) => {
  let to = 'unknown', data = false, buf = '';
  s.write('220 echo-local ESMTP\r\n');
  s.on('data', (chunk) => {
    buf += chunk.toString('utf8');
    for (;;) {
      if (data) {
        const end = buf.indexOf('\r\n.\r\n');
        if (end < 0) return;
        fs.writeFileSync(path.join(DIR, to.toLowerCase() + '.eml'), buf.slice(0, end));
        buf = buf.slice(end + 5); data = false; s.write('250 OK saved\r\n'); continue;
      }
      const i = buf.indexOf('\r\n');
      if (i < 0) return;
      const line = buf.slice(0, i); buf = buf.slice(i + 2);
      const cmd = line.slice(0, 4).toUpperCase();
      if (cmd === 'EHLO' || cmd === 'HELO') s.write('250 echo-local\r\n');
      else if (cmd === 'RCPT') { to = (line.match(/<([^>]+)>/) || [, 'unknown'])[1]; s.write('250 OK\r\n'); }
      else if (cmd === 'DATA') { data = true; s.write('354 End with <CR><LF>.<CR><LF>\r\n'); }
      else if (cmd === 'QUIT') { s.end('221 Bye\r\n'); return; }
      else s.write('250 OK\r\n');
    }
  });
  s.on('error', () => {});
}).listen(PORT, '127.0.0.1', () => console.log(`smtp sink on 127.0.0.1:${PORT}, mail in ${DIR}`));
