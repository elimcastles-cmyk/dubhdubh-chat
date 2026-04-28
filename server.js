const http = require('http');
const https = require('https');
const { WebSocketServer } = require('ws');
 
const PORT = process.env.PORT || 3000;
 
// ── Keep-alive: ping ourselves every 14 min so Render never sleeps ──
// Render automatically sets RENDER_EXTERNAL_URL to your app's public URL
const SELF_URL = process.env.RENDER_EXTERNAL_URL;
function keepAlive() {
  if (!SELF_URL) return;
  https.get(SELF_URL, (res) => {
    console.log('Keep-alive ping OK:', res.statusCode);
  }).on('error', (e) => {
    console.log('Keep-alive error:', e.message);
  });
}
setInterval(keepAlive, 14 * 60 * 1000); // every 14 minutes
 
// ── HTTP server (Render needs this) ──
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Dubh Dubh Chat Server running');
});
 
const wss = new WebSocketServer({ server });
 
const clients = new Set();
 
wss.on('connection', (ws) => {
  clients.add(ws);
  console.log(`Client connected. Total: ${clients.size}`);
  broadcast({ type: 'online', count: clients.size });
 
  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data.toString());
      msg.ts = Date.now();
      const out = JSON.stringify(msg);
      for (const client of clients) {
        if (client.readyState === 1) client.send(out);
      }
    } catch (e) {}
  });
 
  ws.on('close', () => {
    clients.delete(ws);
    console.log(`Client left. Total: ${clients.size}`);
    broadcast({ type: 'online', count: clients.size });
  });
 
  ws.on('error', () => {
    clients.delete(ws);
    broadcast({ type: 'online', count: clients.size });
  });
 
  const pingInterval = setInterval(() => {
    if (ws.readyState === 1) ws.ping();
    else clearInterval(pingInterval);
  }, 25000);
});
 
function broadcast(obj) {
  const msg = JSON.stringify(obj);
  for (const client of clients) {
    if (client.readyState === 1) client.send(msg);
  }
}
 
server.listen(PORT, () => {
  console.log(`Dubh Dubh Chat server listening on port ${PORT}`);
  // Kick off first ping after 1 minute so the server is fully up
  setTimeout(keepAlive, 60 * 1000);
});
 
