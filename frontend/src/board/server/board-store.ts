import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { applyBoardChange, type BoardSnapshot, type BoardUpdate } from "../model.ts";
import { migrateBoard } from "./board-schema.ts";

export class BoardChangeError extends Error {
  readonly status: 400 | 404;

  constructor(status: 400 | 404, message: string) {
    super(message);
    this.status = status;
  }
}

function databasePath() {
  return process.env.KANBAN_DB_PATH || resolve("data", "board.sqlite");
}

function withDatabase<T>(path: string, use: (db: DatabaseSync) => T): T {
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path, { enableForeignKeyConstraints: true });
  try {
    db.exec("PRAGMA busy_timeout = 3000");
    migrateBoard(db);
    return use(db);
  } finally {
    // Closing the connection rolls back any transaction that did not commit.
    db.close();
  }
}

function readSnapshot(db: DatabaseSync): BoardSnapshot {
  const meta = db.prepare("SELECT revision FROM board WHERE id = 1").get() as { revision: number };
  const columns = db.prepare("SELECT id, name FROM columns ORDER BY position").all() as {
    id: string;
    name: string;
  }[];
  const cardsByColumn = db.prepare("SELECT id, title, details FROM cards WHERE column_id = ? ORDER BY position");
  return {
    revision: meta.revision,
    columns: columns.map((column) => ({
      ...column,
      cards: (cardsByColumn.all(column.id) as BoardSnapshot["columns"][number]["cards"])
        .map((card) => ({ ...card })),
    })),
  };
}

export function readBoard(path = databasePath()): BoardSnapshot {
  return withDatabase(path, (db) => {
    db.exec("BEGIN");
    const board = readSnapshot(db);
    db.exec("COMMIT");
    return board;
  });
}

export function updateBoard({ expectedRevision, change }: BoardUpdate, path = databasePath()) {
  return withDatabase(path, (db) => {
    db.exec("BEGIN IMMEDIATE");
    const board = readSnapshot(db);
    if (expectedRevision !== board.revision) {
      db.exec("COMMIT");
      return { conflict: true, board };
    }

    const destination = "columnId" in change && board.columns.find(({ id }) => id === change.columnId);
    if ("columnId" in change && !destination) throw new BoardChangeError(404, "Column not found.");
    const source = "cardId" in change && board.columns.find(
      ({ cards }) => cards.some(({ id }) => id === change.cardId),
    );
    if ("cardId" in change && !source) throw new BoardChangeError(404, "Card not found.");

    if (change.type === "addCard" && board.columns.some(
      ({ cards }) => cards.some(({ id }) => id === change.card.id),
    )) {
      throw new BoardChangeError(400, "Card ID is already in use.");
    }
    if (change.type === "moveCard" && destination) {
      const lastIndex = destination.cards.length - Number(source === destination);
      if (change.index > lastIndex) throw new BoardChangeError(400, "Card position is out of range.");
    }

    const columns = applyBoardChange(board.columns, change);
    if (columns === board.columns) {
      db.exec("COMMIT");
      return { conflict: false, board };
    }

    const rename = db.prepare("UPDATE columns SET name = ? WHERE id = ?");
    const clearCards = db.prepare("DELETE FROM cards WHERE column_id = ?");
    const insert = db.prepare("INSERT INTO cards (id, title, details, column_id, position) VALUES (?, ?, ?, ?, ?)");
    const reordered = columns.filter((column, index) => column.cards !== board.columns[index].cards);
    columns.forEach((column, index) => {
      if (column.name !== board.columns[index].name) rename.run(column.name, column.id);
    });
    // Rewrite only affected lists within the transaction, preserving card IDs and dense positions.
    for (const column of reordered) clearCards.run(column.id);
    for (const column of reordered) {
      column.cards.forEach((card, position) => {
        insert.run(card.id, card.title, card.details, column.id, position);
      });
    }
    const revision = board.revision + 1;
    db.prepare("UPDATE board SET revision = ? WHERE id = 1").run(revision);
    db.exec("COMMIT");
    return { conflict: false, board: { revision, columns } };
  });
}
