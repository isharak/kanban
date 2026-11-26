import { spawn, type ChildProcess } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer, type AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test as base } from "@playwright/test";
import { encode } from "next-auth/jwt";

type TestServer = { url: string; sessionToken: string; restart: () => Promise<void> };

const sessionCookieName = "authjs.session-token";

async function availablePort() {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  await new Promise<void>((resolve) => server.close(() => resolve()));
  return String(port);
}

export const test = base.extend<{ server: TestServer }>({
  server: async ({}, use) => {
    const directory = await mkdtemp(join(tmpdir(), "kanban-e2e-"));
    const database = join(directory, "board.sqlite");
    const authSecret = randomBytes(32).toString("hex");
    let child: ChildProcess | undefined;

    async function stop() {
      if (!child || child.exitCode !== null || child.signalCode !== null) return;
      const stopped = once(child, "exit");
      child.kill("SIGTERM");
      await stopped;
    }

    async function start(port: string) {
      let output = "";
      const url = `http://localhost:${port}`;
      child = spawn(
        process.execPath,
        ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", port],
        {
          env: {
            ...process.env,
            KANBAN_DB_PATH: database,
            AUTH_URL: url,
            AUTH_SECRET: authSecret,
            AUTH_THUNDERID_ISSUER: "https://thunderid.example.test",
            AUTH_THUNDERID_ID: "kanban-e2e",
            AUTH_THUNDERID_SECRET: "test-only",
          },
          stdio: ["ignore", "pipe", "pipe"],
        },
      );
      child.stdout?.on("data", (chunk) => { output += chunk; });
      child.stderr?.on("data", (chunk) => { output += chunk; });
      try {
        await expect.poll(async () => {
          const response = await fetch(`${url}/api/auth/providers`).catch(() => undefined);
          await response?.body?.cancel();
          return response?.status;
        }, { timeout: 10_000 }).toBe(200);
      } catch (error) {
        throw new Error(`Kanban test server could not start.\n${output.slice(-6000)}`, { cause: error });
      }
      return url;
    }

    try {
      const url = await start(await availablePort());
      await use({
        url,
        sessionToken: await encode({
          token: { sub: "e2e-user", name: "Board Tester", email: "tester@example.test" },
          secret: authSecret,
          salt: sessionCookieName,
        }),
        restart: async () => {
          await stop();
          await start(new URL(url).port);
        },
      });
    } finally {
      await stop();
      await rm(directory, { recursive: true, force: true });
    }
  },
  baseURL: async ({ server }, use) => {
    await use(server.url);
  },
  storageState: async ({ server }, use) => {
    await use({
      cookies: [{
        name: sessionCookieName,
        value: server.sessionToken,
        domain: "localhost",
        path: "/",
        expires: -1,
        httpOnly: true,
        secure: false,
        sameSite: "Lax",
      }],
      origins: [],
    });
  },
});

export { expect };
