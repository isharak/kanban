# Kanban MVP plan

## 1. Scaffold

- [x] Set up a Next.js App Router project in `frontend` with TypeScript, a dependency lockfile, and a repository `.gitignore` for generated files.
- [x] Document the minimum commands to run the app and tests.

## 2. Build the board

- [x] Show one seeded board with exactly five renameable columns and cards that contain a title and details.
- [x] Add and delete cards and support moving cards between columns with mouse, touch, and keyboard.
- [x] Support dragging from the card body and reordering cards within or across columns. Show the insertion point during the drag.
- [x] Use the specified palette, make all five columns reachable on small screens, and reset changes on reload.

## 3. Verify behavior

- [x] Pass unit tests for seed data, input normalization, and immutable add, delete, rename, and move operations.
- [x] Pass Playwright tests for the initial board, form validation, rename, add, delete, drag, reload, and mobile use. Fix any defects found.
- [x] Pass the type check and production build.

## 4. Handoff

- [x] Start the local server and verify that the board is reachable.

# Phase 2 plan

## 1. Set up persistence

- [x] Create the SQLite schema and seed the five columns and 12 sample cards once. Preserve names, cards, and order when the server restarts, including when every card has been deleted.

## 2. Build the API

- [x] Add `GET /api/board` and `PATCH /api/board`. Validate changes, save them in one transaction, and return the latest board when an edit is based on an older revision.

## 3. Connect the board

- [x] Load from the API and save all four board actions. Keep drag previews local and restore the last confirmed board if a save fails.

## 4. Verify and hand off

- [x] Pass database and API tests, the full Playwright suite with disposable databases, type checking, and the production build.
- [x] Verify that edits survive refresh and server restart. Document the database path and leave the local app running.

# Project structure cleanup

- [x] Keep Next.js entry points in `src/app` and group the board model, client, and server code under `src/board`.
- [x] Give rendering, saving, drag interactions, and SQLite setup clear owners. Group tests by scope and document where to find the code.
- [x] Pass the existing test suites and production build, then verify the running app uses the existing database file.

# ThunderID login

- [x] Integrate ThunderID-hosted OpenID Connect sign-in and add application sign-out.
- [x] Require a valid session for the board page and both API methods.
- [x] Verify the login flow, access restrictions, and existing board behavior. Document how to connect a ThunderID application.

# Board profile

- [x] Show the signed-in ThunderID account in an accessible profile panel in the board header.
- [x] Verify keyboard, mouse, and touch interaction and confirm sign-out closes access to the board.
