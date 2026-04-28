const http = require('http');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;

// Simple HTTP server — Render needs this to stay alive
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Dubh Dubh Chat Server running');
});

const wss = new WebSocketServer({ server });

// Keep track of all connected clients
const clients = new Set();

wss.on('connection', (ws) => {
  clients.add(ws);
  console.log(`Client connected. Total: ${clients.size}`);

  // Broadcast online count to everyone
  broadcast({ type: 'online', count: clients.size });

  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data.toString());
      // Stamp with server time and relay to all clients
      msg.ts = Date.now();
      const out = JSON.stringify(msg);
      for (const client of clients) {
        if (client.readyState === 1) { // OPEN
          client.send(out);
        }
      }
    } catch (e) {
      // ignore bad JSON
    }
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

  // Ping every 25s to keep Render's free tier from sleeping mid-connection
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
});
