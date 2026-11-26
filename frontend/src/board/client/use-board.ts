import { useEffect, useRef, useState } from "react";
import { applyBoardChange, type BoardChange, type BoardSnapshot, type BoardUpdate, type Column } from "../model";

export type Save = { change: BoardChange; focusId?: string };

const emptyColumns: Column[] = [];
const saveErrors = {
  renameColumn: "The column name could not be saved.",
  addCard: "The card could not be added.",
  deleteCard: "The card could not be deleted.",
  moveCard: "The card move could not be saved.",
};

export function useBoard() {
  const [board, setBoard] = useState<BoardSnapshot | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [pendingColumns, setPendingColumns] = useState<Column[] | null>(null);
  const [saveError, setSaveError] = useState<{ message: string; retry?: Save } | null>(null);
  const saving = useRef(false);
  const moveFocus = useRef<string | null>(null);
  const columns = pendingColumns ?? board?.columns ?? emptyColumns;
  const isSaving = pendingColumns !== null;

  useEffect(() => {
    const controller = new AbortController();
    async function loadBoard() {
      try {
        const response = await fetch("/api/board", { signal: controller.signal });
        if (response.status === 401) {
          if (!controller.signal.aborted) window.location.replace("/");
          return;
        }
        if (!response.ok) throw new Error("Board request failed");
        const snapshot: BoardSnapshot = await response.json();
        if (!controller.signal.aborted) setBoard(snapshot);
      } catch {
        if (!controller.signal.aborted) setLoadFailed(true);
      }
    }
    void loadBoard();
    return () => controller.abort();
  }, [loadAttempt]);

  useEffect(() => {
    if (!moveFocus.current) return;
    document.getElementById(moveFocus.current)?.focus();
    moveFocus.current = null;
  }, [columns]);

  async function save(attempt: Save) {
    if (!board || saving.current) return;
    const { change, focusId } = attempt;
    const next = applyBoardChange(board.columns, change);
    if (next === board.columns) return;

    saving.current = true;
    if (change.type === "moveCard" && focusId) moveFocus.current = focusId;
    setPendingColumns(next);
    setSaveError(null);

    try {
      const update: BoardUpdate = { expectedRevision: board.revision, change };
      const response = await fetch("/api/board", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(update),
      });
      if (response.status === 401) {
        window.location.replace("/");
      } else if (response.status === 409) {
        const conflict: { board: BoardSnapshot } = await response.json();
        setBoard(conflict.board);
        setSaveError({ message: `${saveErrors[change.type]} The latest board is shown.` });
      } else if (response.ok) {
        const snapshot: BoardSnapshot = await response.json();
        setBoard(snapshot);
      } else {
        throw new Error("Board save failed");
      }
    } catch {
      setSaveError({ message: saveErrors[change.type], retry: attempt });
    } finally {
      if (focusId && document.activeElement === document.body) moveFocus.current = focusId;
      saving.current = false;
      setPendingColumns(null);
    }
  }

  function retryLoad() {
    setLoadFailed(false);
    setLoadAttempt((previous) => previous + 1);
  }

  return { columns, isLoaded: board !== null, isSaving, loadFailed, saveError, save, retryLoad, saving };
}
