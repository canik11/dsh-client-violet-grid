import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

export const PACKAGE_ID = "dsh-client-violet-grid";
export const ASSET_PREFIX = "/plugins/" + PACKAGE_ID + "/assets/";

const ASSET_FILES = {
  "whale-work.png": "image/png",
  "whale-sleep.png": "image/png",
};

export const inject = ["webServer"];

/** Only the trust fence is consumed here, so it is typed locally instead of importing the browser package. */
function connectionOf(ctx) {
  return typeof ctx.connection === "object" && ctx.connection !== null ? ctx.connection : undefined;
}

/** Rejection status for a request that failed the Host/Origin fence or browser authentication. */
function rejectionOf(ctx, request) {
  return connectionOf(ctx)?.requestRejection(request);
}

export function apply(ctx) {
  const directory = fileURLToPath(new URL("./assets/", import.meta.url));

  ctx.effect(() => {
    const handlers = Object.entries(ASSET_FILES).map(([name, type]) =>
      ctx.webServer.register({
        kind: "exact",
        path: ASSET_PREFIX + name,
        handler: (request, response) => {
          // The host's Connection service owns Host/Origin checks and the browser login cookie;
          // asking it first keeps these sprites behind the same fence as every other route.
          const rejection = rejectionOf(ctx, request);
          if (rejection !== undefined) {
            response.writeHead(rejection, { "Content-Length": "0" });
            response.end();
            return;
          }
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
