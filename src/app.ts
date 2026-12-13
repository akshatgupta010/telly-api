import express from "express";
import morgan from "morgan";
import db from "../db/knex.js";
import authRouter from "./routes/auth.routes.ts";
import watchlistRouter from "./routes/watchlist.routes.ts";
import importsRouter from "./routes/imports.routes.ts";
import docsRouter from "./routes/docs.routes.ts";
import showsRouter from "./routes/shows.routes.ts";
import { notFound, errorHandler } from "./middleware/errorHandler.ts";

const app = express();
app.disable('x-powered-by');
const proxyHops = Number(process.env.TRUST_PROXY_HOPS ?? 0);
if (Number.isInteger(proxyHops) && proxyHops > 0) app.set('trust proxy', proxyHops);

if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));
app.use(express.json());

app.get('/', (_req, res) => res.redirect('/docs'));
app.get("/health", (req, res) => res.json({ status: "ok" }));
app.get('/ready', async (_req, res) => {
  try {
    await db.raw('select 1').timeout(1000, { cancel: true });
    res.json({ status: 'ready' });
  } catch {
    res.status(503).json({ status: 'unavailable' });
  }
});
app.use("/api/v1/shows", showsRouter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/me/watchlist', watchlistRouter);
app.use('/api/v1/admin/imports', importsRouter);
app.use('/docs', docsRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
