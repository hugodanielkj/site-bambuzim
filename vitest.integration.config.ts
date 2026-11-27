import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * Testes de integração: rodam contra um banco separado (bambuzim_test) no
 * mesmo container do docker-compose. Requer `npm run db:up`.
 */
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgres://bambuzim:bambuzim@localhost:5434/bambuzim_test";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["tests/integration/**/*.test.ts"],
    environment: "node",
    globalSetup: ["tests/integration/global-setup.ts"],
    fileParallelism: false,
    env: {
      DATABASE_URL: TEST_DATABASE_URL,
      ADMIN_PASSWORD: "senha-de-teste",
      SESSION_SECRET: "segredo-de-teste-com-mais-de-32-caracteres!!",
      STORAGE_DIR: "./storage-test",
      PIX_KEY: "12345678000195",
    },
  },
});
