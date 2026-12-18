import './config/env';
import http from 'http';
import { server } from './app';

const port = Number(process.env.PORT || 4000);
const clientPort = Number(process.env.CLIENT_PORT || 5173);
let storefrontServer: http.Server | undefined;

server.listen(port, '0.0.0.0', () => {
  console.log(`Cihuy Backend API ready on port ${port}`);
});

if (clientPort !== port) {
  // Railway assigns a separate public port to the buyer site. Proxy it to the
  // same API server so relative API calls and WebSocket chat keep working.
  storefrontServer = http.createServer((req, res) => {
    const upstream = http.request(
      {
        hostname: '127.0.0.1',
        port,
        method: req.method,
        path: req.url,
        headers: { ...req.headers, host: `127.0.0.1:${port}` },
      },
      (upstreamRes) => {
        res.writeHead(upstreamRes.statusCode || 502, upstreamRes.headers);
        upstreamRes.pipe(res);
      }
    );
    upstream.on('error', () => {
      if (!res.headersSent) res.writeHead(502);
      res.end('Storefront upstream unavailable');
    });
    req.pipe(upstream);
  });

  storefrontServer.on('upgrade', (req, clientSocket, head) => {
    const upstream = http.request({
      hostname: '127.0.0.1',
      port,
      method: req.method,
      path: req.url,
      headers: { ...req.headers, host: `127.0.0.1:${port}` },
    });
    upstream.on('upgrade', (res, upstreamSocket, upstreamHead) => {
      const status = `HTTP/${res.httpVersion} ${res.statusCode} ${res.statusMessage}\r\n`;
      clientSocket.write(status);
      for (const [name, value] of Object.entries(res.headers)) {
        if (Array.isArray(value)) {
          for (const item of value) clientSocket.write(`${name}: ${item}\r\n`);
        } else if (value !== undefined) {
          clientSocket.write(`${name}: ${value}\r\n`);
        }
      }
      clientSocket.write('\r\n');
      if (upstreamHead.length) clientSocket.write(upstreamHead);
      if (head.length) upstreamSocket.write(head);
      upstreamSocket.pipe(clientSocket);
      clientSocket.pipe(upstreamSocket);
    });
    upstream.on('error', () => clientSocket.destroy());
    upstream.end();
  });

  storefrontServer.listen(clientPort, '0.0.0.0', () => {
    console.log(`Cihuy Storefront proxy ready on port ${clientPort}`);
  });
}

function shutdown(signal: string): void {
  console.log(`${signal} received; shutting down backend API.`);
  server.close(() => {
    if (storefrontServer?.listening) {
      storefrontServer.close(() => process.exit(0));
      return;
    }
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));
