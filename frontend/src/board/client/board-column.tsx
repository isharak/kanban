import { useDraggable, useDroppable } from "@dnd-kit/react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import type { Card, Column } from "../model";
import type { DialogAction } from "./board-dialog";
import type { DropPosition } from "./use-board-drag";

function TaskCard({
  card,
  dropBefore,
  isSaving,
  onDelete,
}: {
  card: Card;
  dropBefore: boolean;
  isSaving: boolean;
  onDelete: (trigger: HTMLButtonElement) => void;
}) {
  const { ref, isDragging } = useDraggable({ id: card.id });

  return (
    <article
      id={`card-${card.id}`}
      className="card"
      role="article"
      tabIndex={0}
      aria-labelledby={`card-title-${card.id}`}
      data-card-id={card.id}
      data-dragging={isDragging || undefined}
      data-drop-before={dropBefore || undefined}
      ref={ref}
    >
      <h3 id={`card-title-${card.id}`}>{card.title}</h3>
      {card.details && <p>{card.details}</p>}
      <div className="card-actions">
        <button
          type="button"
          className="icon-button delete-button"
          aria-label={`Delete ${card.title}`}
          title="Delete card"
          disabled={isSaving}
          onClick={(event) => onDelete(event.currentTarget)}
        >
          <Trash2 size={15} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

export function BoardColumn({
  column,
  drop,
  isSaving,
  openAction,
}: {
  column: Column;
  drop: DropPosition | null;
  isSaving: boolean;
  openAction: (action: DialogAction, trigger: HTMLButtonElement) => void;
}) {
  const { isDropTarget, ref } = useDroppable({ id: column.id });
  const beforeCard = drop && column.cards.filter((card) => card.id !== drop.cardId)[drop.index];

  return (
    <section
      id={`column-${column.id}`}
      className="column"
      data-column={column.id}
      data-drop-target={isDropTarget || undefined}
      aria-labelledby={`heading-${column.id}`}
      ref={ref}
    >
      <div className="column-header">
        <span className="column-dot" aria-hidden="true" />
        <h2 id={`heading-${column.id}`}>{column.name}</h2>
        <span className="column-count" aria-label={`${column.cards.length} cards`}>
          {column.cards.length}
        </span>
        <button
          type="button"
          id={`rename-${column.id}`}
          className="icon-button rename-button"
          aria-label={`Rename ${column.name}`}
          title="Rename column"
          disabled={isSaving}
          onClick={(event) => openAction({ kind: "rename", column }, event.currentTarget)}
        >
          <Pencil size={15} aria-hidden="true" />
        </button>
      </div>
      <div className="column-cards">
        {column.cards.map((card) => (
          <TaskCard
            key={card.id}
            card={card}
            dropBefore={card === beforeCard}
            isSaving={isSaving}
            onDelete={(trigger) => openAction({ kind: "delete", column, card }, trigger)}
          />
        ))}
        {column.cards.length === 0 && <p className="empty-column">Drop a card here</p>}
        <button
          type="button"
          className="add-button"
          id={`add-${column.id}`}
          data-drop-before={Boolean(drop && !beforeCard && column.cards.length) || undefined}
          aria-label={`Add card to ${column.name}`}
          disabled={isSaving}
          onClick={(event) => openAction({ kind: "add", column }, event.currentTarget)}
        >
          <Plus size={17} aria-hidden="true" />
          Add card
        </button>
      </div>
    </section>
  );
}
