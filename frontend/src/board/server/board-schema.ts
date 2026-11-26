import type { DatabaseSync } from "node:sqlite";
import { initialBoard } from "./seed-board.ts";

export function migrateBoard(db: DatabaseSync) {
  const version = () => db.prepare("PRAGMA user_version").get()?.user_version;
  if (version() === 1) return;

  db.exec("BEGIN IMMEDIATE");
  // Check again after obtaining the write lock so two starters seed only once.
  const schemaVersion = version();
  if (schemaVersion === 0) {
    db.exec(`
      CREATE TABLE board (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        revision INTEGER NOT NULL CHECK (revision >= 0)
      ) STRICT;
      CREATE TABLE columns (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL CHECK (length(name) > 0),
        position INTEGER NOT NULL UNIQUE CHECK (position BETWEEN 0 AND 4)
      ) STRICT;
      CREATE TABLE cards (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL CHECK (length(title) > 0),
        details TEXT NOT NULL,
        column_id TEXT NOT NULL REFERENCES columns (id),
        position INTEGER NOT NULL CHECK (position >= 0),
        UNIQUE (column_id, position)
      ) STRICT;
      INSERT INTO board (id, revision) VALUES (1, 0);
    `);
    const insertColumn = db.prepare("INSERT INTO columns (id, name, position) VALUES (?, ?, ?)");
    const insertCard = db.prepare(
      "INSERT INTO cards (id, title, details, column_id, position) VALUES (?, ?, ?, ?, ?)",
    );
    initialBoard.forEach((column, position) => {
      insertColumn.run(column.id, column.name, position);
      column.cards.forEach((card, index) => {
        insertCard.run(card.id, card.title, card.details, column.id, index);
      });
    });
    db.exec("PRAGMA user_version = 1");
  } else if (schemaVersion !== 1) {
    throw new Error(`Unsupported board database version ${schemaVersion}`);
  }
  db.exec("COMMIT");
}
