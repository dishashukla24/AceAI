import { NextRequest, NextResponse } from "next/server";
import { validateRealtimeInterviewEnv } from "@/lib/env";
import {
  createRealtimeInterviewSession,
  type InterviewMode,
  type InterviewTone,
} from "@/lib/interviewMemory";
import { createTavusConversation } from "@/lib/tavus";

interface StartRealtimeRequest {
  mode?: InterviewMode;
  roleDomain?: string;
  tone?: InterviewTone;
  profileSummary?: string;
  resumeSummary?: string;
}

function createSessionId(): string {
  return `rt_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

export async function POST(request: NextRequest) {
  try {
    validateRealtimeInterviewEnv();

    const body = (await request.json().catch(() => ({}))) as StartRealtimeRequest;
    const mode = body.mode ?? "hr";
    const tone = body.tone ?? "friendly";

    if (!["hr", "technical", "data-analyst"].includes(mode)) {
      return NextResponse.json({ error: "Invalid interview mode" }, { status: 400 });
    }
    if (!["friendly", "strict"].includes(tone)) {
      return NextResponse.json({ error: "Invalid tone value" }, { status: 400 });
    }

    const sessionId = createSessionId();
    const tavus = await createTavusConversation({
      sessionId,
      mode,
      tone,
      roleDomain: body.roleDomain,
      profileSummary: body.profileSummary,
      resumeSummary: body.resumeSummary,
    });

    createRealtimeInterviewSession({
      sessionId,
      tavusConversationId: tavus.conversationId,
      mode,
      roleDomain: body.roleDomain,
      tone,
      profileSummary: body.profileSummary,
      resumeSummary: body.resumeSummary,
      status: "active",
      startedAt: Date.now(),
    });

    return NextResponse.json({
      sessionId,
      mode,
      tone,
      tavusConversationId: tavus.conversationId,
      joinUrl: tavus.joinUrl,
      status: tavus.status,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to start realtime interview";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
