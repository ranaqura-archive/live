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
      // D1 database. The placeholder id is enough for local dev; replace it with the
      // real id printed by `npx cf d1 create --name ranaqura-live-archive-db` before deploying.
      DB: bindings.d1({ name: "ranaqura-live-archive-db", id: "8f1c2a3e-4b5d-4e6f-9a0b-1c2d3e4f5a6b" }),
      // Secrets: values come from .dev.vars locally and `npx cf workers secrets put <NAME>` in production.
      SESSION_SECRET: bindings.secret(),
      RATE_LIMIT_SALT: bindings.secret(),
      GITHUB_CLIENT_ID: bindings.secret(),
      GITHUB_CLIENT_SECRET: bindings.secret(),
      ADMIN_GITHUB_LOGINS: bindings.secret(),
    },
  }),
});
