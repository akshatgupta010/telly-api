import express, { Router } from 'express';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const swagger = dirname(require.resolve('swagger-ui-dist/package.json'));
const router = Router();

router.get('/openapi.json', (_req, res) => res.sendFile(resolve('openapi.json')));
router.get('/init.js', (_req, res) => res.type('js').send(`
  const base = document.currentScript.src;
  SwaggerUIBundle({ url: new URL('openapi.json', base).href,
    dom_id: '#swagger-ui', deepLinking: true, validatorUrl: null });
`));
router.get('/', (req, res) => {
  const docs = req.baseUrl;
  res.set('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:");
  res.type('html').send(`<!doctype html>
    <html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>TV Watchlist API</title><link rel="stylesheet" href="${docs}/assets/swagger-ui.css"></head>
    <body><div id="swagger-ui"></div><script src="${docs}/assets/swagger-ui-bundle.js"></script>
    <script src="${docs}/init.js"></script></body></html>`);
});
router.use('/assets', express.static(swagger, { index: false, redirect: false }));

export default router;
