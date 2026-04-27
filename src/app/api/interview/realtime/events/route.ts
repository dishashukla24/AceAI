import { NextRequest, NextResponse } from "next/server";
import { appendInterviewEvent, getRealtimeInterviewSession } from "@/lib/interviewMemory";

interface EventRequest {
  sessionId?: string;
  role?: "interviewer" | "candidate" | "system";
  text?: string;
  timestamp?: number;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as EventRequest;
    if (!body.sessionId || !body.role || !body.text) {
      return NextResponse.json(
        { error: "sessionId, role, and text are required" },
        { status: 400 }
      );
    }

    const updated = appendInterviewEvent(body.sessionId, {
      role: body.role,
      text: body.text,
      timestamp: body.timestamp ?? Date.now(),
    });
    if (!updated) {
      return NextResponse.json({ error: "Realtime session not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, totalEvents: updated.events.length });
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
}

export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get("sessionId");
  if (!sessionId) {
    return NextResponse.json({ error: "sessionId is required" }, { status: 400 });
  }
  const session = getRealtimeInterviewSession(sessionId);
  if (!session) {
    return NextResponse.json({ error: "Realtime session not found" }, { status: 404 });
  }
  return NextResponse.json({ events: session.events, status: session.status });
}
