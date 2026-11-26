# Kanban

A single, five-column board with persistent card order and column names.

Requires Node.js 22.14 or later.

```sh
cd frontend
npm ci
npm run dev
```

Open http://localhost:3000.

## ThunderID sign-in

1. In ThunderID, create a confidential **Full-stack App** with hosted sign-in, the authorization code grant, and `client_secret_basic`. Register `http://localhost:3000/api/auth/callback/thunderid` as an authorized redirect URI. Use the exact origin at which you open Kanban.
2. Copy `frontend/.env.example` to `frontend/.env.local`. Set `AUTH_URL` to the Kanban origin, `AUTH_THUNDERID_ISSUER` to the `issuer` from ThunderID's OpenID discovery document, and `AUTH_THUNDERID_ID` and `AUTH_THUNDERID_SECRET` to the client credentials. Generate `AUTH_SECRET` with `openssl rand -base64 32`.
3. Restart Next.js and open the origin in `AUTH_URL`. For a local ThunderID with a self-signed certificate, trust its certificate in the browser and launch Node with `NODE_EXTRA_CA_CERTS` set to the absolute path of that certificate.

Signed-in users work on the same board. Sign out ends the Kanban session.

Kanban shows the account name and email from the ThunderID ID token. In the ThunderID application's **Token** settings, map `name` to the `profile` scope and `email` to the `email` scope, and include both attributes in the ID token. Sign in again after changing these settings.

If this checkout has the local ThunderID instance in `frontend/data/thunderid`, run `./start.sh` from that directory. Use this command from `frontend` to start Kanban with the local certificate.

```sh
NODE_EXTRA_CA_CERTS="$PWD/data/thunderid/config/certs/server.cert" npm run dev -- --hostname 127.0.0.1
```

The local test account is in `frontend/data/thunderid-login.txt`.

## Board storage and API

The app seeds `frontend/data/board.sqlite` on first use. Set `KANBAN_DB_PATH` to use a different file on a writable, durable disk.

The board API exposes `GET /api/board` and `PATCH /api/board`. Each change includes the revision from the last board response.

```json
{"expectedRevision":0,"change":{"type":"renameColumn","columnId":"backlog","name":"Ideas"}}
```

## Project layout

```text
frontend/
  src/app/            Next.js pages, API route, and global styles
  src/auth/           ThunderID sign-in and session configuration
  src/board/model.ts  Shared board rules and API types
  src/board/client/   Board components, styles, saving, and drag interactions
  src/board/server/   Request validation, SQLite storage, schema, and seed data
  tests/              Unit, integration, and browser tests
```

```sh
npm test
npm run typecheck
npm run build
npx playwright install chromium firefox webkit
npm run test:e2e
```

Playwright builds the production app and starts a server with a disposable database for each test.
