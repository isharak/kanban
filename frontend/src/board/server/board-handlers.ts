import { BoardChangeError, readBoard, updateBoard } from "./board-store.ts";
import { parseBoardUpdate } from "./board-validation.ts";

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export function readBoardResponse(): Response {
  try {
    return json(readBoard());
  } catch (error) {
    console.error("Could not load the board", error);
    return json({ error: "Could not load the board." }, 500);
  }
}

export async function saveBoardResponse(request: Request): Promise<Response> {
  const body: unknown = await request.json().catch(() => null);
  const update = parseBoardUpdate(body);
  if (!update) return json({ error: "Invalid board change." }, 400);

  try {
    const result = updateBoard(update);
    if (result.conflict) {
      return json({ error: "The board changed. The latest version is included.", board: result.board }, 409);
    }
    return json(result.board);
  } catch (error) {
    if (error instanceof BoardChangeError) return json({ error: error.message }, error.status);
    console.error("Could not save the board", error);
    return json({ error: "Could not save the board." }, 500);
  }
}
