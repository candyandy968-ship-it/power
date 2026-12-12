import assert from "node:assert/strict";
import { readdir, readFile, stat } from "node:fs/promises";

const output = new URL("../../.vercel/output/", import.meta.url);

async function readJson(path) {
  return JSON.parse(await readFile(new URL(path, output), "utf8"));
}

async function checkVercelOutput() {
  const nitro = await readJson("nitro.json");
  assert.equal(nitro.preset, "vercel", "Build with NITRO_PRESET=vercel");

  const config = await readJson("config.json");
  assert.equal(config.version, 3, "Expected Vercel Build Output API v3");
  const filesystem = config.routes.findIndex(
    (route) => route.handle === "filesystem",
  );
  const fallback = config.routes.findIndex((route) => route.src === "/(.*)");
  assert.ok(
    filesystem >= 0 && fallback > filesystem,
    "Serve static assets before SSR",
  );

  const serverRoute = config.routes[fallback].dest;
  assert.match(
    serverRoute,
    /^\/[\w-]+$/,
    "Expected a generated server function route",
  );
  const functionDir = `functions${serverRoute}.func/`;
  const fn = await readJson(`${functionDir}.vc-config.json`);
  assert.match(
    fn.runtime,
    /^nodejs\d+\.x$/,
    "Expected a Vercel Node.js function",
  );
  assert.equal(
    nitro.serverEntry,
    `${functionDir}${fn.handler}`,
    "Check the routed handler",
  );
  const handler = await stat(new URL(nitro.serverEntry, output));
  assert.ok(
    handler.isFile() && handler.size > 0,
    "Expected a bundled SSR handler",
  );

  assert.equal(
    nitro.publicDir,
    "static",
    "Expected the Vercel static output directory",
  );
  const assets = await readdir(new URL("static/assets/", output), {
    withFileTypes: true,
  });
  assert.ok(
    assets.some((asset) => asset.isFile() && asset.name.endsWith(".js")),
    "Missing client JS",
  );
  assert.ok(
    assets.some((asset) => asset.isFile() && asset.name.endsWith(".css")),
    "Missing client CSS",
  );
  console.log(`Verified Vercel static assets and SSR routing (${fn.runtime})`);
}

try {
  await checkVercelOutput();
} catch (error) {
  console.error(`Vercel output check failed: ${error.message}`);
  process.exitCode = 1;
}
