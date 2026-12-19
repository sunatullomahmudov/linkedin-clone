import { Router, static as serveStatic } from "express";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const swaggerPath = require("swagger-ui-dist").getAbsoluteFSPath();
const specPath = fileURLToPath(new URL("./openapi.json", import.meta.url));
const router = Router();

// Serve the local OpenAPI document and UI assets; no external CDN or validator.
router.get("/openapi.json", (_req, res) => res.sendFile(specPath));
router.get("/api-docs/", (_req, res) => res.type("html").send(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LinkedIn Clone API</title>
<link rel="stylesheet" href="/api-docs/assets/swagger-ui.css">
</head>
<body>
<div id="swagger-ui"></div>
<script src="/api-docs/assets/swagger-ui-bundle.js"></script>
<script src="/api-docs/init.js"></script>
</body>
</html>`));
router.get("/api-docs/init.js", (_req, res) => res.type("application/javascript").send(`
SwaggerUIBundle({
  url: "/openapi.json",
  dom_id: "#swagger-ui",
  presets: [SwaggerUIBundle.presets.apis],
  layout: "BaseLayout",
  deepLinking: true,
  persistAuthorization: false,
  validatorUrl: null
});
`));
router.use("/api-docs/assets", serveStatic(swaggerPath, { index: false }));
export default router;
