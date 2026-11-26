import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addCard,
  deleteCard,
  moveCard,
  renameColumn,
} from "../../src/board/model.ts";
import { initialBoard } from "../../src/board/server/seed-board.ts";

const card = { id: "test-card", title: "Test card", details: "Test details" };

test("the seed has five distinct, populated columns and unique card IDs", () => {
  assert.deepEqual(
    initialBoard.map((column) => column.name),
    ["Backlog", "To Do", "In Progress", "In Review", "Done"],
  );
  assert.equal(new Set(initialBoard.map(({ id }) => id)).size, 5);
  assert.ok(initialBoard.every((column) => column.cards.length > 0));
  const cards = initialBoard.flatMap((column) => column.cards);
  assert.equal(cards.length, 12);
  assert.equal(new Set(cards.map(({ id }) => id)).size, cards.length);
  for (const card of cards) {
    assert.deepEqual(Object.keys(card).sort(), ["details", "id", "title"]);
    assert.ok(card.title && card.details);
  }
});

test("renaming trims the name and keeps its column ID and cards", () => {
  const before = structuredClone(initialBoard);
  const board = renameColumn(initialBoard, "progress", "  Building  ");

  assert.deepEqual(board[2], { ...initialBoard[2], name: "Building" });
  assert.equal(board[2].cards, initialBoard[2].cards);
  assert.equal(board[0], initialBoard[0]);
  assert.deepEqual(initialBoard, before);
});

test("renaming with a whitespace-only name leaves the board untouched", () => {
  assert.equal(renameColumn(initialBoard, "progress", " \n "), initialBoard);
});

test("adding a card trims outer whitespace, preserves line breaks, and appends it", () => {
  const before = structuredClone(initialBoard);
  const board = addCard(initialBoard, "review", {
    ...card,
    title: "  Test card ",
    details: " Test details\nSecond line ",
  });

  assert.deepEqual(board[3].cards, [
    ...initialBoard[3].cards,
    { ...card, details: "Test details\nSecond line" },
  ]);
  assert.equal(board[4], initialBoard[4]);
  assert.deepEqual(initialBoard, before);
});

test("adding requires a title and accepts an empty description", () => {
  assert.equal(addCard(initialBoard, "done", { ...card, title: " " }), initialBoard);
  const board = addCard(initialBoard, "done", { ...card, details: "  " });
  assert.deepEqual(board[4].cards.at(-1), { ...card, details: "" });
});

test("deleting uses the card ID when two cards share a title", () => {
  const existing = initialBoard[0].cards[0];
  const board = addCard(initialBoard, "backlog", { ...card, title: existing.title });
  const result = deleteCard(board, "backlog", existing.id);

  assert.deepEqual(result[0].cards.map(({ id }) => id), ["resources", "mobile", card.id]);
  assert.deepEqual(board[0].cards.map(({ id }) => id), ["research", "resources", "mobile", card.id]);
  assert.equal(result[1], board[1]);
});

test("moving keeps the card intact and preserves other cards' order", () => {
  const before = structuredClone(initialBoard);
  const board = moveCard(initialBoard, "components", "done");

  assert.deepEqual(board[1].cards.map(({ id }) => id), ["homepage", "assets"]);
  assert.deepEqual(board[4].cards.map(({ id }) => id), ["kickoff", "analytics", "components"]);
  assert.equal(board[4].cards.at(-1), initialBoard[1].cards[1]);
  assert.equal(board[2], initialBoard[2]);
  assert.deepEqual(initialBoard, before);
});

test("cards can move into an empty renamed column and be deleted there", () => {
  const empty = deleteCard(deleteCard(initialBoard, "done", "kickoff"), "done", "analytics");
  const renamed = renameColumn(empty, "done", "Shipped");
  const added = addCard(renamed, "todo", card);
  const moved = moveCard(added, card.id, "done");
  const removed = deleteCard(moved, "done", card.id);

  assert.deepEqual(moved[4], { id: "done", name: "Shipped", cards: [card] });
  assert.deepEqual(removed, renamed);
  assert.equal(removed.length, 5);
});

test("reordering within one column moves the card in either direction", () => {
  const last = moveCard(initialBoard, "research", "backlog", 2);
  assert.deepEqual(last[0].cards.map(({ id }) => id), ["resources", "mobile", "research"]);
  const first = moveCard(last, "research", "backlog", 0);
  assert.deepEqual(first, initialBoard);
  assert.equal(last[1], initialBoard[1]);
});

test("moving between columns can insert before an existing card", () => {
  const board = moveCard(initialBoard, "research", "done", 1);
  assert.deepEqual(board[0].cards.map(({ id }) => id), ["resources", "mobile"]);
  assert.deepEqual(board[4].cards.map(({ id }) => id), ["kickoff", "research", "analytics"]);
  assert.equal(board[4].cards[1], initialBoard[0].cards[0]);
});

test("unchanged and unknown drops leave the board untouched", () => {
  assert.equal(moveCard(initialBoard, "research", "backlog"), initialBoard);
  assert.equal(moveCard(initialBoard, "resources", "backlog", 1), initialBoard);
  assert.equal(moveCard(initialBoard, "research", "missing"), initialBoard);
  assert.equal(moveCard(initialBoard, "missing", "done"), initialBoard);
});
