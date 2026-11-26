import type { DragDropManager, DragEndEvent, DragMoveEvent, DragOverEvent, DragStartEvent } from "@dnd-kit/react";
import { useRef, useState } from "react";
import type { Column } from "../model";
import type { Save } from "./use-board";

export type DropPosition = { cardId: string; columnId: string; index: number };

function cardsInColumn(column: HTMLElement, draggedId: string) {
  return Array.from(column.querySelectorAll<HTMLElement>("[data-card-id]"))
    .filter((card) => card.dataset.cardId !== draggedId);
}

function pointerDrop(cardId: string, x: number, y: number): DropPosition | null {
  const column = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-column]");
  if (!column?.dataset.column) return null;

  const cards = cardsInColumn(column, cardId);
  const index = cards.findIndex((card) => {
    const { top, height } = card.getBoundingClientRect();
    return y < top + height / 2;
  });
  return { cardId, columnId: column.dataset.column, index: index < 0 ? cards.length : index };
}

export function useBoardDrag(columns: Column[], save: (attempt: Save) => Promise<void>) {
  const [dropPreview, setDropPreview] = useState<DropPosition | null>(null);
  const dropPosition = useRef<DropPosition | null>(null);

  function previewDrop(next: DropPosition | null) {
    const current = dropPosition.current;
    if (
      current?.cardId === next?.cardId &&
      current?.columnId === next?.columnId &&
      current?.index === next?.index
    ) {
      return;
    }
    dropPosition.current = next;
    setDropPreview(next);
  }

  function startDrag({ nativeEvent, operation: { source } }: DragStartEvent) {
    if (!(nativeEvent instanceof KeyboardEvent) || !source) return;
    const column = columns.find(({ cards }) => cards.some((card) => card.id === source.id));
    if (!column) return;
    const index = column.cards.findIndex((card) => card.id === source.id);
    previewDrop({ cardId: String(source.id), columnId: column.id, index });
  }

  function moveDrag(event: DragMoveEvent, manager: DragDropManager) {
    const { nativeEvent, operation: { source }, by } = event;
    if (!source) return;

    if (nativeEvent instanceof PointerEvent) {
      previewDrop(pointerDrop(String(source.id), nativeEvent.clientX, nativeEvent.clientY));
      return;
    }

    const current = dropPosition.current;
    if (!(nativeEvent instanceof KeyboardEvent) || !by || !current) return;
    event.preventDefault();

    const columnIndex = columns.findIndex((column) => column.id === current.columnId);
    const nextColumn = columns[columnIndex + Math.sign(by.x)];
    if (!nextColumn) return;
    const element = document.getElementById(`column-${nextColumn.id}`)!;
    const cards = cardsInColumn(element, current.cardId);
    const index = Math.max(0, Math.min(current.index + Math.sign(by.y), cards.length));
    if (nextColumn.id === current.columnId && index === current.index) return;

    const anchor = cards[index] ?? document.getElementById(`add-${nextColumn.id}`)!;
    anchor.scrollIntoView({ block: "nearest", inline: "nearest" });
    const { left, top, width } = anchor.getBoundingClientRect();
    previewDrop({ ...current, columnId: nextColumn.id, index });
    manager.actions.move({ to: { x: left + width / 2, y: top }, propagate: false });
  }

  function updateDragOver({ operation: { source, activatorEvent, position } }: DragOverEvent) {
    if (source && activatorEvent instanceof PointerEvent) {
      previewDrop(pointerDrop(String(source.id), position.current.x, position.current.y));
    }
  }

  function endDrag({ canceled, nativeEvent, operation: { source } }: DragEndEvent) {
    // A release can arrive before the last drag-over update.
    const position = source && nativeEvent instanceof PointerEvent
      ? pointerDrop(String(source.id), nativeEvent.clientX, nativeEvent.clientY)
      : dropPosition.current;
    previewDrop(null);
    if (canceled || !position) return;

    void save({
      change: { type: "moveCard", ...position },
      focusId: nativeEvent instanceof KeyboardEvent ? `card-${position.cardId}` : undefined,
    });
  }

  return { dropPreview, startDrag, moveDrag, updateDragOver, endDrag };
}
