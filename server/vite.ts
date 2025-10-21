import { createServer as createViteServer } from 'vite';
import { ViteDevServer } from 'vite';
import { Server } from 'http';
import { Request, Response, NextFunction } from 'express';

let vite: ViteDevServer | null = null;

export async function setupVite(app: any, server: Server) {
  vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'custom',
  });

  app.use(vite.ssrLoadModule);
}

export function serveStatic(app: any) {
  const { default: sirv } = require('sirv');
  app.use(sirv('dist/client', { gzip: true }));
}

export async function handleViteRequest(req: Request, res: Response, next: NextFunction) {
  if (vite) {
    try {
      const { render } = await vite.ssrLoadModule('/client/src/entry-server.tsx');
      const html = await render(req.url);
      res.setHeader('Content-Type', 'text/html');
      res.end(html);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  } else {
    next();
  }
}