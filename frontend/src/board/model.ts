export type Card = {
  id: string;
  title: string;
  details: string;
};

export type Column = {
  id: string;
  name: string;
  cards: Card[];
};

export type BoardSnapshot = {
  revision: number;
  columns: Column[];
};

export type BoardChange =
  | { type: "renameColumn"; columnId: string; name: string }
  | { type: "addCard"; columnId: string; card: Card }
  | { type: "deleteCard"; cardId: string }
  | { type: "moveCard"; cardId: string; columnId: string; index: number };

export type BoardUpdate = {
  expectedRevision: number;
  change: BoardChange;
};

export function renameColumn(board: Column[], columnId: string, name: string): Column[] {
  const trimmedName = name.trim();
  if (!trimmedName) return board;

  return board.map((column) =>
    column.id === columnId ? { ...column, name: trimmedName } : column,
  );
}

export function addCard(board: Column[], columnId: string, card: Card): Column[] {
  const title = card.title.trim();
  if (!title) return board;

  const newCard = { ...card, title, details: card.details.trim() };
  return board.map((column) =>
    column.id === columnId ? { ...column, cards: [...column.cards, newCard] } : column,
  );
}

export function deleteCard(board: Column[], columnId: string, cardId: string): Column[] {
  return board.map((column) =>
    column.id === columnId
      ? { ...column, cards: column.cards.filter((card) => card.id !== cardId) }
      : column,
  );
}

export function moveCard(board: Column[], cardId: string, targetId: string, index?: number): Column[] {
  const source = board.find((column) => column.cards.some((card) => card.id === cardId));
  const target = board.find((column) => column.id === targetId);
  if (!source || !target) return board;

  const sourceIndex = source.cards.findIndex((card) => card.id === cardId);
  const remaining = source.cards.filter((card) => card.id !== cardId);
  const targetCards = source === target ? remaining : target.cards;
  const requestedIndex = index ?? (source === target ? sourceIndex : targetCards.length);
  const position = Math.max(0, Math.min(requestedIndex, targetCards.length));
  if (source === target && position === sourceIndex) return board;

  const reordered = [
    ...targetCards.slice(0, position),
    source.cards[sourceIndex],
    ...targetCards.slice(position),
  ];

  return board.map((column) => {
    if (column === target) return { ...column, cards: reordered };
    if (column === source) return { ...column, cards: remaining };
    return column;
  });
}

export function applyBoardChange(columns: Column[], change: BoardChange): Column[] {
  switch (change.type) {
    case "renameColumn": {
      const name = change.name.trim();
      if (columns.find(({ id }) => id === change.columnId)?.name === name) return columns;
      return renameColumn(columns, change.columnId, name);
    }
    case "addCard":
      return addCard(columns, change.columnId, change.card);
    case "deleteCard": {
      const column = columns.find(({ cards }) => cards.some(({ id }) => id === change.cardId));
      return column ? deleteCard(columns, column.id, change.cardId) : columns;
    }
    case "moveCard":
      return moveCard(columns, change.cardId, change.columnId, change.index);
  }
}
