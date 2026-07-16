import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import { config, isProd } from './config/env.js';
import { dbState } from './config/db.js';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(
  helmet({
    // All assets are same-origin and self-hosted, so the default CSP holds.
    // crossOriginResourcePolicy is relaxed only so the Vite dev server on :5173
    // can load /images/* proxied from this origin.
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Unnecessary in dev because Vite proxies same-origin, but kept env-driven and
// explicit. Note: origin '*' with credentials:true is silently rejected by browsers.
app.use(cors({ origin: config.CLIENT_ORIGIN, credentials: true }));

app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
if (!isProd) app.use(morgan('dev'));

// Product images. No external CDN — the catalog must render offline.
app.use(express.static(path.join(import.meta.dirname, '../public')));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, db: dbState() });
});

app.use('/api', routes);

if (isProd) {
  const clientDist = path.join(import.meta.dirname, '../../client/dist');
  app.use(express.static(clientDist));
  // Express 5 uses path-to-regexp v8: app.get('*') throws, '/*splat' is the new spelling.
  app.get('/*splat', (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

app.use(notFound);
app.use(errorHandler); // always last

export default app;
