import './config/env';
import { server } from './app';

const port = Number(process.env.PORT || 4000);

server.listen(port, '0.0.0.0', () => {
  console.log(`Cihuy Backend API ready on port ${port}`);
});

function shutdown(signal: string): void {
  console.log(`${signal} received; shutting down backend API.`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));
