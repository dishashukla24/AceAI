import { NextRequest, NextResponse } from "next/server";
import {
  endRealtimeInterviewSession,
  getRealtimeInterviewSession,
} from "@/lib/interviewMemory";
import { endTavusConversation } from "@/lib/tavus";

interface EndRequest {
  sessionId?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as EndRequest;
    if (!body.sessionId) {
      return NextResponse.json({ error: "sessionId is required" }, { status: 400 });
    }

    const session = getRealtimeInterviewSession(body.sessionId);
    if (!session) {
      return NextResponse.json({ error: "Realtime session not found" }, { status: 404 });
    }

    if (session.tavusConversationId !== "mock") {
      await endTavusConversation(session.tavusConversationId);
    }
    const ended = endRealtimeInterviewSession(body.sessionId);

    return NextResponse.json({
      ok: true,
      session: ended,
      summary: {
        sessionId: body.sessionId,
        mode: session.mode,
        roleDomain: session.roleDomain ?? null,
        startedAt: session.startedAt,
        endedAt: ended?.endedAt ?? Date.now(),
        totalTurns: session.events.length,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to end session";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
