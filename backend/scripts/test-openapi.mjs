import assert from "node:assert/strict";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";

const read = path => readFile(new URL(path, import.meta.url), "utf8");
const spec = JSON.parse(await read("../src/docs/openapi.json"));
const server = await read("../src/server.js");
const imports = Object.fromEntries([...server.matchAll(/import (\w+) from "\.\/routes\/(\w+\.js)";/g)].map(m => [m[1], m[2]]));
const expected = new Set(["get /api/health", "get /uploads/images/{filename}"]);
for (const [, base, handler] of server.matchAll(/app\.use\("(\/api\/[^"]+)",\s*(\w+)\);/g)) {
  const source = await read("../src/routes/" + imports[handler]);
  for (const [, method, , relative] of source.matchAll(/router\.(get|post|put|patch|delete)\((["`])([^"`]+)\2/g)) {
    const variants = relative.includes("${type}") ? ["groups", "events"].map(t => relative.replace("${type}", t)) : [relative];
    for (const variant of variants) expected.add(method + " " + (base + (variant === "/" ? "" : variant)).replace(/:([A-Za-z]+)\b/g, "{$1}"));
  }
}
const actual = new Set(), ids = new Set();
for (const [path, operations] of Object.entries(spec.paths)) {
  for (const [method, op] of Object.entries(operations)) {
    assert.ok(op.responses && Object.keys(op.responses).some(s => s.startsWith("2")));
    assert.ok(op.operationId && !ids.has(op.operationId), "Unique operation ID required");
    ids.add(op.operationId);
    for (const [, name] of path.matchAll(/{([^}]+)}/g)) {
      assert.ok(op.parameters?.some(p => p.name === name && p.in === "path" && p.required), "Missing path param " + name);
    }
    actual.add(method + " " + path);
  }
}
assert.deepEqual([...actual].sort(), [...expected].sort());
function checkRefs(value) {
  if (!value || typeof value !== "object") return;
  if (value.$ref) {
    assert.ok(value.$ref.startsWith("#/components/schemas/"));
    assert.ok(spec.components.schemas[value.$ref.split("/").at(-1)], "Unresolved schema");
  }
  Object.values(value).forEach(checkRefs);
}
checkRefs(spec);
assert.equal(spec.paths["/api/auth/login"].post.security.length, 0);
assert.equal(spec.components.securitySchemes.BearerAuth.scheme, "bearer");
assert.equal(spec.paths["/api/upload/image"].post.requestBody.content["multipart/form-data"].schema.properties.image.format, "binary");
assert.equal(spec.paths["/api/upload/cv"].post.requestBody.content["multipart/form-data"].schema.properties.file.format, "binary");
console.log("PASS: all " + actual.size + " HTTP operations match backend routes; parameters, references, Bearer and uploads checked.");

const temp = await mkdtemp(join(tmpdir(), "swagger-check-"));
const probe = createServer();
await new Promise((resolve, reject) => probe.listen(0, "127.0.0.1", resolve).once("error", reject));
const port = probe.address().port;
await new Promise(resolve => probe.close(resolve));
const child = spawn(process.execPath, [fileURLToPath(new URL("../src/server.js", import.meta.url))], {
  cwd: temp, env: {...process.env, PORT:String(port), JWT_SECRET:randomBytes(32).toString("hex"), NODE_ENV:"test"}, stdio:["ignore","pipe","pipe"]
});
let logs = "";
for (const stream of [child.stdout, child.stderr]) stream.on("data", d => logs += d);
const base = "http://127.0.0.1:" + port;
try {
  for (let i=0;i<80;i++) {
    try { if ((await fetch(base+"/api/health")).ok) break; } catch {}
    await new Promise(r=>setTimeout(r,100));
  }
  for (const url of ["/api-docs", "/api-docs/"]) {
    const response = await fetch(base+url);
    assert.equal(response.status,200);
    assert.match(await response.text(),/swagger-ui-bundle\.js/);
  }
  const served = await fetch(base+"/openapi.json");
  assert.equal(served.status,200);
  assert.deepEqual(await served.json(),spec);
  const js = await fetch(base+"/api-docs/assets/swagger-ui-bundle.js");
  assert.equal(js.status,200);
  assert.ok((await js.arrayBuffer()).byteLength > 100000);
  const css = await fetch(base+"/api-docs/assets/swagger-ui.css");
  assert.equal(css.status,200);
  assert.ok((await css.arrayBuffer()).byteLength > 10000);
  assert.match(await (await fetch(base+"/api-docs/init.js")).text(),/validatorUrl: null/);
  assert.equal((await fetch(base+"/api/jobs")).status,401);
  console.log("PASS: local Swagger UI HTML, JSON spec, JS/CSS assets, and protected API on isolated server.");
} catch(error) { console.error(logs); throw error; }
finally {
  if(child.exitCode===null){const done=once(child,"exit");child.kill();await done;}
  await rm(temp,{recursive:true,force:true});
}
