import { NextRequest, NextResponse } from "next/server";

interface InterviewSession {
  id: string;
  userId: string;
  type: string;
  status: "active" | "completed" | "cancelled";
  startedAt: string;
  endedAt?: string;
  roomName: string;
}

const sessions: Map<string, InterviewSession> = new Map();

export async function GET(request: NextRequest) {
  const userId = request.nextUrl.searchParams.get("userId");

  if (!userId) {
    return NextResponse.json(
      { error: "User ID is required" },
      { status: 400 }
    );
  }

  const userSessions = Array.from(sessions.values()).filter(
    (session) => session.userId === userId
  );

  return NextResponse.json({ sessions: userSessions });
}

export async function POST(request: NextRequest) {
  try {
    const { userId, type } = await request.json();

    if (!userId || !type) {
      return NextResponse.json(
        { error: "User ID and interview type are required" },
        { status: 400 }
      );
    }

    const session: InterviewSession = {
      id: `session_${Date.now()}`,
      userId,
      type,
      status: "active",
      startedAt: new Date().toISOString(),
      roomName: `interview_${userId}_${Date.now()}`,
    };

    sessions.set(session.id, session);

    return NextResponse.json({ session });
  } catch {
    return NextResponse.json(
      { error: "Invalid request" },
      { status: 400 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { sessionId, status } = await request.json();

    if (!sessionId || !status) {
      return NextResponse.json(
        { error: "Session ID and status are required" },
        { status: 400 }
      );
    }

    const session = sessions.get(sessionId);

    if (!session) {
      return NextResponse.json(
        { error: "Session not found" },
        { status: 404 }
      );
    }

    session.status = status;
    if (status === "completed" || status === "cancelled") {
      session.endedAt = new Date().toISOString();
    }

    sessions.set(sessionId, session);

    return NextResponse.json({ session });
  } catch {
    return NextResponse.json(
      { error: "Invalid request" },
      { status: 400 }
    );
  }
}
