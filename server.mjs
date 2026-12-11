import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { networkInterfaces } from 'node:os';
import worker from './dist/server/index.js';

const database = new DatabaseSync(process.env.RALLY_DB || 'rooms.sqlite');
database.exec(readFileSync(new URL('./drizzle/0000_rooms.sql', import.meta.url), 'utf8'));
const DB = {
  prepare(sql) {
    const statement = database.prepare(sql);
    return {
      bind(...args) {
        return {
          first: async () => statement.get(...args),
          run: async () => ({ meta: { changes: statement.run(...args).changes } })
        };
      }
    };
  }
};
const port = Number(process.env.PORT || 3000);
createServer(async (req, res) => {
  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 16000) {
        res.writeHead(413).end();
        return;
      }
      chunks.push(chunk);
    }
    const request = new Request('http://' + req.headers.host + req.url, {
      method: req.method,
      headers: req.headers,
      body: chunks.length ? Buffer.concat(chunks) : undefined
    });
    const response = await worker.fetch(request, { DB });
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(error);
    res.writeHead(500).end();
  }
}).listen(port, '0.0.0.0', () => {
  console.log('http://localhost:' + port);
  let addresses;
  try { addresses = Object.values(networkInterfaces()).flat(); }
  catch { return; }
  for (const network of addresses) {
    if (!network.internal && network.family === 'IPv4') console.log('http://' + network.address + ':' + port);
  }
});
