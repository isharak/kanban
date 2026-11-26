import type { NextRequest } from "next/server";
import { handlers, thunderIdConfigured } from "../../../../auth/server/auth";

export const runtime = "nodejs";

function unavailable() {
  return Response.json(
    { error: "ThunderID sign-in requires configuration." },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}

export function GET(request: NextRequest) {
  return thunderIdConfigured ? handlers.GET(request) : unavailable();
}

export function POST(request: NextRequest) {
  return thunderIdConfigured ? handlers.POST(request) : unavailable();
}
