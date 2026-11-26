import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, test } from "node:test";
import type { BoardChange, BoardSnapshot } from "../../src/board/model.ts";
import { readBoardResponse as GET, saveBoardResponse as PATCH } from "../../src/board/server/board-handlers.ts";
import { readBoard, updateBoard } from "../../src/board/server/board-store.ts";
import { initialBoard } from "../../src/board/server/seed-board.ts";

const originalPath = process.env.KANBAN_DB_PATH;
let directory: string;
let database: string;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), "kanban-unit-"));
  database = join(directory, "board.sqlite");
  process.env.KANBAN_DB_PATH = database;
});

afterEach(() => {
  if (originalPath === undefined) delete process.env.KANBAN_DB_PATH;
  else process.env.KANBAN_DB_PATH = originalPath;
  rmSync(directory, { recursive: true, force: true });
});

function patch(body: unknown) {
  return PATCH(new Request("http://localhost/api/board", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }));
}

async function save(expectedRevision: number, change: BoardChange): Promise<BoardSnapshot> {
  const response = await patch({ expectedRevision, change });
  assert.equal(response.status, 200);
  return response.json();
}

test("the API seeds a new database once and keeps an intentionally empty board", async () => {
  const response = GET();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(await response.json(), { revision: 0, columns: initialBoard });

  let revision = 0;
  for (const { id } of initialBoard.flatMap(({ cards }) => cards)) {
    const updated = await save(revision, { type: "deleteCard", cardId: id });
    revision = updated.revision;
  }
  const empty = { revision: 12, columns: initialBoard.map((column) => ({ ...column, cards: [] })) };
  assert.deepEqual(readBoard(database), empty);
  assert.deepEqual(await GET().json(), empty);
});

test("renames, additions, deletions and card order persist across connections", async () => {
  const added = { id: "new-card", title: "  Design review  ", details: " First line\nSecond line " };
  await save(0, { type: "renameColumn", columnId: "backlog", name: "  Ideas " });
  await save(1, { type: "addCard", columnId: "backlog", card: added });
  await save(2, { type: "deleteCard", cardId: "resources" });
  await save(3, { type: "moveCard", cardId: added.id, columnId: "backlog", index: 0 });
  const updated = await save(4, { type: "moveCard", cardId: "research", columnId: "done", index: 1 });

  const reopened = readBoard(database);
  assert.deepEqual(updated, reopened);
  assert.equal(reopened.revision, 5);
  assert.equal(reopened.columns[0].name, "Ideas");
  assert.deepEqual(reopened.columns[0].cards.map(({ id }) => id), ["new-card", "mobile"]);
  assert.deepEqual(reopened.columns[0].cards[0], {
    id: added.id, title: "Design review", details: "First line\nSecond line",
  });
  assert.deepEqual(reopened.columns[4].cards.map(({ id }) => id), ["kickoff", "research", "analytics"]);
});

test("adding with omitted details stores an empty string and no-op moves keep the revision", async () => {
  const added = await patch({
    expectedRevision: 0,
    change: { type: "addCard", columnId: "todo", card: { id: "brief", title: "Title only" } },
  });
  assert.equal(added.status, 200);
  const board = await save(1, { type: "moveCard", cardId: "brief", columnId: "todo", index: 3 });
  assert.equal(board.revision, 1);
  assert.deepEqual(board.columns[1].cards.at(-1), { id: "brief", title: "Title only", details: "" });
  assert.equal((await save(1, { type: "renameColumn", columnId: "todo", name: " To Do " })).revision, 1);
});

test("invalid payloads, unknown IDs and invalid positions leave the board intact", async () => {
  const malformed = await PATCH(new Request("http://localhost/api/board", { method: "PATCH", body: "{" }));
  assert.equal(malformed.status, 400);
  const changes: [number, unknown][] = [
    [400, { type: "renameColumn", columnId: "backlog", name: "   " }],
    [400, { type: "addCard", columnId: "backlog", card: { id: "brief", title: "", details: "" } }],
    [400, { type: "addCard", columnId: "backlog", card: initialBoard[0].cards[0] }],
    [400, { type: "moveCard", cardId: "research", columnId: "backlog", index: -1 }],
    [400, { type: "moveCard", cardId: "research", columnId: "backlog", index: 3 }],
    [400, { type: "moveCard", cardId: "research", columnId: "done", index: 9 }],
    [404, { type: "moveCard", cardId: "research", columnId: "missing", index: 0 }],
    [404, { type: "deleteCard", cardId: "missing" }],
    [400, { type: "createColumn", name: "Extra" }],
  ];
  for (const [status, change] of changes) {
    assert.equal((await patch({ expectedRevision: 0, change })).status, status);
  }
  assert.equal((await patch({
    expectedRevision: 0.1, change: { type: "deleteCard", cardId: "research" },
  })).status, 400);
  assert.deepEqual(await GET().json(), { revision: 0, columns: initialBoard });
});

test("only one edit can save against a revision and stale clients receive the saved board", async () => {
  const [first, second] = await Promise.all([
    patch({ expectedRevision: 0, change: { type: "renameColumn", columnId: "backlog", name: "Ideas" } }),
    patch({ expectedRevision: 0, change: { type: "deleteCard", cardId: "research" } }),
  ]);
  const edits = [first, second];
  assert.deepEqual(edits.map(({ status }) => status).sort(), [200, 409]);
  const saved = await edits.find(({ status }) => status === 200)!.json();
  const conflict = await edits.find(({ status }) => status === 409)!.json();
  assert.equal(saved.revision, 1);
  assert.deepEqual(conflict.board, saved);
  assert.deepEqual(readBoard(database), saved);
});

test("a write failure rolls back the source, destination and revision together", () => {
  const before = readBoard(database);
  const connection = new DatabaseSync(database);
  connection.exec(`
    CREATE TRIGGER reject_test_move BEFORE INSERT ON cards
    WHEN NEW.id = 'research' AND NEW.column_id = 'done'
    BEGIN SELECT RAISE(ABORT, 'test write failure'); END;
  `);
  connection.close();

  assert.throws(() => updateBoard({
    expectedRevision: 0,
    change: { type: "moveCard", cardId: "research", columnId: "done", index: 1 },
  }, database), /test write failure/);
  assert.deepEqual(readBoard(database), before);
});
