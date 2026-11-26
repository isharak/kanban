import { Pencil, Plus, Trash2, X } from "lucide-react";
import { type SubmitEvent, useEffect, useRef, useState } from "react";
import type { Card, Column } from "../model";
import "./dialog.css";

export type DialogAction = { column: Column } & (
  | { kind: "add" | "rename" }
  | { kind: "delete"; card: Card }
);

export function BoardDialog({
  action,
  onClose,
  onSave,
}: {
  action: DialogAction;
  onClose: () => void;
  onSave: (title: string, details: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const primaryField = useRef<HTMLInputElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const [value, setValue] = useState(action.kind === "rename" ? action.column.name : "");
  const isDelete = action.kind === "delete";
  const isAdd = action.kind === "add";
  const title = isDelete ? "Delete card?" : isAdd ? "Add a card" : "Rename column";

  useEffect(() => {
    dialog.current?.showModal();
    (primaryField.current ?? cancelButton.current)?.focus();
  }, []);

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const details = new FormData(event.currentTarget).get("details");
    dialog.current?.close();
    onSave(value, typeof details === "string" ? details : "");
  }

  return (
    <dialog
      className="dialog"
      ref={dialog}
      aria-labelledby="dialog-title"
      aria-describedby={isDelete || isAdd ? "dialog-description" : undefined}
      onClose={onClose}
    >
      <form onSubmit={submit}>
        <div className="dialog-header">
          <div className={isDelete ? "dialog-icon danger-icon" : "dialog-icon"} aria-hidden="true">
            {isDelete ? <Trash2 size={21} /> : isAdd ? <Plus size={22} /> : <Pencil size={20} />}
          </div>
          <button
            type="button"
            className="icon-button dialog-close"
            aria-label="Close dialog"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <h2 id="dialog-title">{title}</h2>
        {isDelete ? (
          <p id="dialog-description">Remove <strong>{action.card.title}</strong> from the board?</p>
        ) : (
          <>
            {isAdd && <p id="dialog-description">Add to <strong>{action.column.name}</strong>.</p>}
            <div className="dialog-fields">
              <label>
                {isAdd ? "Title" : "Column name"}
                <input
                  ref={primaryField}
                  required
                  placeholder={isAdd ? "Enter a card title" : undefined}
                  value={value}
                  onChange={(event) => setValue(event.target.value)}
                />
              </label>
              {isAdd && (
                <label>
                  <span>Details <span className="optional">(optional)</span></span>
                  <textarea name="details" rows={4} placeholder="Add a short description" />
                </label>
              )}
            </div>
          </>
        )}
        <div className="dialog-actions">
          <button
            type="button"
            className="button button-neutral"
            ref={cancelButton}
            onClick={() => dialog.current?.close()}
          >
            Cancel
          </button>
          <button
            type="submit"
            className={isDelete ? "button button-danger" : "button button-primary"}
            disabled={!isDelete && !value.trim()}
          >
            {isDelete ? "Delete card" : isAdd ? "Add card" : "Save name"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
