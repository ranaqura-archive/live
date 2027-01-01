import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "ranaqura-live-archive",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-29",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      // D1 database (created with `npx cf d1 create --name ranaqura-live-archive-db`).
      // The same database serves production; local dev uses a copy under .cloudflare/state.
      DB: bindings.d1({ name: "ranaqura-live-archive-db", id: "d5221440-8077-4681-acfd-03ea718c2237" }),
      // Secrets: values come from .dev.vars locally and `npx cf workers secrets update <NAME>` in production.
      SESSION_SECRET: bindings.secret(),
      RATE_LIMIT_SALT: bindings.secret(),
      GITHUB_CLIENT_ID: bindings.secret(),
      GITHUB_CLIENT_SECRET: bindings.secret(),
      ADMIN_GITHUB_LOGINS: bindings.secret(),
      // X (Twitter) app for the visitor login (/me): create it at https://developer.x.com
      X_CLIENT_ID: bindings.secret(),
      X_CLIENT_SECRET: bindings.secret(),
    },
  }),
});
