import type { BoardChange, BoardUpdate } from "../model.ts";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]+$/.test(value);
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && !value.includes("\0");
}

function isIndex(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function parseChange(value: unknown): BoardChange | undefined {
  if (!isRecord(value)) return;
  switch (value.type) {
    case "renameColumn":
      if (isId(value.columnId) && isText(value.name)) {
        return { type: value.type, columnId: value.columnId, name: value.name };
      }
      break;
    case "addCard": {
      const card = value.card;
      if (!isRecord(card)) break;
      const details = card.details === undefined ? "" : card.details;
      if (isId(value.columnId) && isId(card.id) && isText(card.title) &&
        typeof details === "string" && !details.includes("\0")) {
        return {
          type: value.type,
          columnId: value.columnId,
          card: { id: card.id, title: card.title, details },
        };
      }
      break;
    }
    case "deleteCard":
      if (isId(value.cardId)) return { type: value.type, cardId: value.cardId };
      break;
    case "moveCard":
      if (isId(value.cardId) && isId(value.columnId) && isIndex(value.index)) {
        return { type: value.type, cardId: value.cardId, columnId: value.columnId, index: value.index };
      }
      break;
  }
}

export function parseBoardUpdate(value: unknown): BoardUpdate | undefined {
  if (!isRecord(value) || !isIndex(value.expectedRevision)) return;
  const change = parseChange(value.change);
  if (change) return { expectedRevision: value.expectedRevision, change };
}
