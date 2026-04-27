export type InterviewMode = "hr" | "technical" | "data-analyst";
export type InterviewTone = "friendly" | "strict";

export interface InterviewTurnEvent {
  role: "interviewer" | "candidate" | "system";
  text: string;
  timestamp: number;
}

export interface RealtimeInterviewSession {
  sessionId: string;
  tavusConversationId: string;
  mode: InterviewMode;
  roleDomain?: string;
  tone: InterviewTone;
  profileSummary?: string;
  resumeSummary?: string;
  status: "created" | "active" | "ended" | "failed";
  startedAt: number;
  endedAt?: number;
  events: InterviewTurnEvent[];
}

const memoryStore = new Map<string, RealtimeInterviewSession>();

export function createRealtimeInterviewSession(
  session: Omit<RealtimeInterviewSession, "events">
): RealtimeInterviewSession {
  const withEvents: RealtimeInterviewSession = { ...session, events: [] };
  memoryStore.set(session.sessionId, withEvents);
  return withEvents;
}

export function appendInterviewEvent(
  sessionId: string,
  event: InterviewTurnEvent
): RealtimeInterviewSession | null {
  const session = memoryStore.get(sessionId);
  if (!session) return null;
  session.events.push(event);
  memoryStore.set(sessionId, session);
  return session;
}

export function getRealtimeInterviewSession(
  sessionId: string
): RealtimeInterviewSession | null {
  return memoryStore.get(sessionId) ?? null;
}

export function updateRealtimeInterviewStatus(
  sessionId: string,
  status: RealtimeInterviewSession["status"]
): RealtimeInterviewSession | null {
  const session = memoryStore.get(sessionId);
  if (!session) return null;
  session.status = status;
  if (status === "ended" || status === "failed") {
    session.endedAt = Date.now();
  }
  memoryStore.set(sessionId, session);
  return session;
}

export function endRealtimeInterviewSession(
  sessionId: string
): RealtimeInterviewSession | null {
  return updateRealtimeInterviewStatus(sessionId, "ended");
}
