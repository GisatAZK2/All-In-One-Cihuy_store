import './config/env';
import fs from 'fs';
import path from 'path';
import next from 'next';
import { app, server } from './app';
import { serverEnv } from './config/env';

const oneUp = path.resolve(__dirname, '..');
const appDir = fs.existsSync(path.join(oneUp, 'package.json'))
  ? oneUp
  : path.resolve(__dirname, '..', '..');

const nextApp = next({ dev: serverEnv.isDev, dir: appDir });
const handle = nextApp.getRequestHandler();

nextApp
  .prepare()
  .then(() => {
    app.use((req, res) => handle(req, res));

    server.listen(serverEnv.port, '0.0.0.0', () => {
      console.log(`Cihuy Backend-Admin ready on http://localhost:${serverEnv.port}`);
    });
  })
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Unable to start Cihuy Backend-Admin:', message);
    process.exitCode = 1;
  });
