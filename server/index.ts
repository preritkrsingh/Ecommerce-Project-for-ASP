import express from 'express';
import path from 'node:path';
import { createDatabase } from './db.ts';
import { seedDatabase } from './seed.ts';
import { createApiRouter } from './routes.ts';

export function createApp(dbPath?: string) {
  const db = createDatabase(dbPath);
  seedDatabase(db);

  const app = express();
  app.use(express.json());
  const apiRouter = createApiRouter(db);
  app.use('/api', apiRouter);
  app.use((req, res, next) => {
    if (
      process.env.NODE_ENV === 'production' &&
      req.method === 'GET' &&
      req.headers.accept?.includes('text/html')
    ) {
      next();
      return;
    }
    apiRouter(req, res, next);
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return { app, db };
}

const isMainModule =
  import.meta.url === `file://${process.argv[1]}` ||
  process.argv[1]?.endsWith('server/index.ts');

if (isMainModule) {
  const port = Number(process.env.PORT ?? 3001);
  const { app } = createApp();
  app.listen(port, () => {
    console.log(`Kiln & Form API listening on http://localhost:${port}`);
  });
}
