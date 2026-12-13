import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { Readable } from "node:stream";

const output = new URL("../../.vercel/output/", import.meta.url);
const metadata = JSON.parse(
  await readFile(new URL("nitro.json", output), "utf8"),
);
const backendOrigin = "http://127.0.0.1:54329";
const upstreamFetch = globalThis.fetch;
globalThis.fetch = async (input, options) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.origin !== backendOrigin) {
    throw new Error(
      "Build the QA Vercel artifact with the loopback fixture URL",
    );
  }
  return upstreamFetch(input, { ...options, redirect: "error" });
};

const { default: handler } = await import(
  new URL(metadata.serverEntry, output).href
);
const staticDir = resolve(".vercel/output/static");
const contentTypes = new Map([
  [".js", "text/javascript"],
  [".css", "text/css"],
  [".svg", "image/svg+xml"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".webp", "image/webp"],
  [".ico", "image/x-icon"],
  [".txt", "text/plain"],
]);

const port = 4173;
createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://127.0.0.1:${port}`);
    const path = resolve(staticDir, `.${decodeURIComponent(url.pathname)}`);
    const file = path.startsWith(staticDir + sep)
      ? await stat(path).catch((error) => {
          if (error.code !== "ENOENT" && error.code !== "ENOTDIR") throw error;
        })
      : undefined;
    if (file?.isFile()) {
      response.setHeader(
        "content-type",
        contentTypes.get(extname(path)) ?? "application/octet-stream",
      );
      response.setHeader("content-length", file.size);
      if (request.method === "HEAD") return response.end();
      return createReadStream(path).pipe(response);
    }
    const result = await handler.fetch(
      new Request(url, {
        method: request.method,
        headers: request.headers,
      }),
    );
    response.writeHead(result.status, Object.fromEntries(result.headers));
    if (result.body && request.method !== "HEAD") {
      return Readable.fromWeb(result.body).pipe(response);
    }
    response.end();
  } catch (error) {
    console.error(error);
    response.writeHead(500).end("Local Vercel fixture failed");
  }
}).listen(port, "127.0.0.1");

// The app's product loader fetches inside SSR, outside the browser interceptor.
createServer((request, response) => {
  const url = new URL(request.url, backendOrigin);
  if (request.method !== "GET" || url.pathname !== "/rest/v1/products") {
    return response.writeHead(404).end();
  }
  const slug = url.searchParams.get("slug");
  response.setHeader("content-type", "application/json");
  if (slug === "eq.qa-outage") {
    return response
      .writeHead(503)
      .end(JSON.stringify({ message: "QA upstream outage" }));
  }
  response.end(
    JSON.stringify(
      slug === "eq.qa-listed"
        ? [
            {
              id: "c0000000-0000-4000-8000-000000000002",
              name: "QA SSR Pizza",
              slug: "qa-listed",
              price: 900,
              is_available: true,
              categories: { slug: "pizza" },
            },
          ]
        : [],
    ),
  );
}).listen(54329, "127.0.0.1");
