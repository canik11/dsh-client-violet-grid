import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

export const PACKAGE_ID = "dsh-client-violet-grid";
export const ASSET_PREFIX = "/plugins/" + PACKAGE_ID + "/assets/";

const ASSET_FILES = {
  "whale-work.png": "image/png",
  "whale-sleep.png": "image/png",
};

export const inject = ["webServer"];

export function apply(ctx) {
  const directory = fileURLToPath(new URL("../assets/", import.meta.url));

  ctx.effect(() => {
    const handlers = Object.entries(ASSET_FILES).map(([name, type]) =>
      ctx.webServer.register({
        kind: "exact",
        path: ASSET_PREFIX + name,
        handler: (request, response) => {
          const method = request.method ?? "GET";
          if (method !== "GET" && method !== "HEAD") {
            response.writeHead(405, { Allow: "GET, HEAD", "Content-Length": "0" });
            response.end();
            return;
          }
          readFile(directory + name).then((body) => {
            response.writeHead(200, {
              "Content-Type": type,
              "Content-Length": String(body.length),
              "Cache-Control": "private, max-age=3600, must-revalidate",
              "X-Content-Type-Options": "nosniff",
            });
            response.end(method === "HEAD" ? undefined : body);
          }).catch(() => {
            if (!response.headersSent) {
              response.writeHead(404, { "Content-Length": "0" });
            }
            response.end();
          });
        },
      }),
    );
    return () => {
      for (const dispose of handlers) dispose();
    };
  }, "violet-grid: serve the desk-pet sprites");
}
