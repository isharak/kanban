import { getSignedInUser } from "../../../auth/server/auth";
import { readBoardResponse, saveBoardResponse } from "../../../board/server/board-handlers.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function unauthorized() {
  return Response.json(
    { error: "Sign in to access the board." },
    { status: 401, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET() {
  if (!await getSignedInUser()) return unauthorized();
  return readBoardResponse();
}

export async function PATCH(request: Request) {
  if (!await getSignedInUser()) return unauthorized();
  return saveBoardResponse(request);
}
