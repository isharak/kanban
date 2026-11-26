"use client";

import { Feedback } from "@dnd-kit/dom";
import { DragDropProvider } from "@dnd-kit/react";
import { Layers3 } from "lucide-react";
import { useState } from "react";
import { BoardColumn } from "./board-column";
import { BoardDialog, type DialogAction } from "./board-dialog";
import { useBoard } from "./use-board";
import { useBoardDrag } from "./use-board-drag";
import "./board.css";

export default function Board() {
  const { columns, isLoaded, isSaving, loadFailed, saveError, save, retryLoad, saving } = useBoard();
  const { dropPreview, startDrag, moveDrag, updateDragOver, endDrag } = useBoardDrag(columns, save);
  const [action, setAction] = useState<DialogAction | null>(null);
  const retry = saveError?.retry;
  const cardCount = columns.reduce((count, column) => count + column.cards.length, 0);

  function openAction(nextAction: DialogAction, trigger: HTMLButtonElement) {
    if (saving.current) return;
    trigger.focus();
    setAction(nextAction);
  }

  function saveAction(title: string, details: string) {
    if (!action) return;

    const { column, kind } = action;
    if (kind === "rename") {
      void save({
        change: { type: "renameColumn", columnId: column.id, name: title },
        focusId: `rename-${column.id}`,
      });
    } else if (kind === "delete") {
      void save({
        change: { type: "deleteCard", cardId: action.card.id },
        focusId: `add-${column.id}`,
      });
    } else {
      const card = { id: crypto.randomUUID(), title, details };
      void save({
        change: { type: "addCard", columnId: column.id, card },
        focusId: `add-${column.id}`,
      });
    }
  }

  return (
    <>
      <main className="board-main">
        <div className="board-intro">
          <div>
            <p className="project-name">Website redesign</p>
            <h1>Project board</h1>
            <p className="board-description">Drag cards to reorder them or move them between columns.</p>
          </div>
          {isLoaded && (
            <div className="board-summary">
              {isSaving && <span role="status">Saving changes…</span>}
              <div className="board-count" aria-live="polite">
                <Layers3 size={17} aria-hidden="true" />
                <span>{cardCount} {cardCount === 1 ? "card" : "cards"}</span>
              </div>
            </div>
          )}
        </div>

        {loadFailed && (
          <div className="board-feedback">
            <p role="alert">The board could not be loaded.</p>
            <button type="button" className="button button-neutral" onClick={retryLoad}>
              Retry loading
            </button>
          </div>
        )}
        {saveError && (
          <div className="board-feedback">
            <p role="alert">{saveError.message}</p>
            {retry && (
              <button type="button" className="button button-neutral" onClick={() => void save(retry)}>
                Retry save
              </button>
            )}
          </div>
        )}
        {!isLoaded && !loadFailed && <p className="board-feedback" role="status">Loading board…</p>}

        {isLoaded && (
          <DragDropProvider
            plugins={(defaults) => [
              ...defaults.filter((plugin) => plugin !== Feedback),
              Feedback.configure({ dropAnimation: null }),
            ]}
            onBeforeDragStart={(event) => {
              if (saving.current) event.preventDefault();
            }}
            onDragStart={startDrag}
            onDragMove={moveDrag}
            onDragOver={updateDragOver}
            onDragEnd={endDrag}
          >
            <div className="board-scroll" tabIndex={0} role="region" aria-label="Kanban columns">
              <div className="board-grid">
                {columns.map((column) => (
                  <BoardColumn
                    key={column.id}
                    column={column}
                    drop={dropPreview?.columnId === column.id ? dropPreview : null}
                    isSaving={isSaving}
                    openAction={openAction}
                  />
                ))}
              </div>
            </div>
          </DragDropProvider>
        )}
      </main>

      {action && <BoardDialog action={action} onClose={() => setAction(null)} onSave={saveAction} />}
    </>
  );
}
