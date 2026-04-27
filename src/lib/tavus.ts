import { getOptionalEnv, getRequiredEnv } from "@/lib/env";
import type { InterviewMode, InterviewTone } from "@/lib/interviewMemory";

type TavusConversationStatus = "created" | "active" | "ended" | "failed";

interface TavusCreateConversationInput {
  sessionId: string;
  mode: InterviewMode;
  roleDomain?: string;
  tone: InterviewTone;
  profileSummary?: string;
  resumeSummary?: string;
}

export interface TavusCreateConversationResult {
  conversationId: string;
  joinUrl: string;
  status: TavusConversationStatus;
  raw: unknown;
}

function buildSeedInstruction(input: TavusCreateConversationInput): string {
  const modePromptMap: Record<InterviewMode, string> = {
    hr: "Conduct a behavioral interview. Ask STAR-based follow-up questions.",
    technical:
      "Conduct a technical interview. Focus on depth, trade-offs, and architecture reasoning.",
    "data-analyst":
      "Conduct a data analyst interview. Ask SQL, metrics, experimentation, and business-case questions.",
  };
  const tonePrompt =
    input.tone === "strict"
      ? "Maintain a professional, strict interviewer tone."
      : "Maintain a friendly but professional interviewer tone.";

  const roleDomain = input.roleDomain
    ? `Candidate target role/domain: ${input.roleDomain}.`
    : "Candidate role/domain is not specified.";
  const profile = input.profileSummary
    ? `Candidate profile: ${input.profileSummary}.`
    : "";
  const resume = input.resumeSummary
    ? `Resume highlights: ${input.resumeSummary}.`
    : "";

  return [
    "You are a live AI interviewer conducting a one-to-one interview over video.",
    modePromptMap[input.mode],
    tonePrompt,
    roleDomain,
    profile,
    resume,
    "Interview in a natural conversational loop: ask a question, listen, then follow up based on answer quality and specifics.",
    "Do not ask multiple unrelated questions in one turn.",
  ]
    .filter(Boolean)
    .join(" ");
}

function getApiBaseUrl(): string {
  return getOptionalEnv("TAVUS_API_BASE_URL", "https://tavusapi.com/v2");
}

export async function createTavusConversation(
  input: TavusCreateConversationInput
): Promise<TavusCreateConversationResult> {
  const apiKey = getRequiredEnv("TAVUS_API_KEY");
  const personaId = getRequiredEnv("TAVUS_PERSONA_ID");
  const endpoint = `${getApiBaseUrl()}/conversations`;

  const callbackUrl = getOptionalEnv("TAVUS_WEBHOOK_URL", "");

  // Tavus v2: keep request body strictly to supported fields.
  // Webhook is optional and should not block session creation.
  const body: Record<string, unknown> = {};
  body.persona_id = personaId;
  if (callbackUrl) body.callback_url = callbackUrl;

  // Pass interview context through persona instructions on Tavus side.
  // If your Tavus persona supports dynamic instruction/context fields, add them here.
  // For now we keep schema minimal and stable.

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      "x-api-key": apiKey,
    },
    body: JSON.stringify(body),
  });

  const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    console.error("Tavus create conversation failed", {
      status: response.status,
      statusText: response.statusText,
      endpoint,
      requestBodyKeys: Object.keys(body),
      response: payload,
    });
    const msg = typeof payload.error === "string" ? payload.error : "Failed to create Tavus conversation";
    throw new Error(`${msg} (HTTP ${response.status})`);
  }

  const conversationId =
    (payload.conversation_id as string) ||
    (payload.id as string) ||
    (payload.conversationId as string);
  const joinUrl =
    (payload.video_url as string) ||
    (payload.session_url as string) ||
    (payload.conversation_url as string) ||
    (payload.join_url as string) ||
    (payload.url as string);

  if (!conversationId || !joinUrl) {
    console.error("Tavus create conversation unexpected response", payload);
    throw new Error("Tavus response missing required fields (conversationId/joinUrl)");
  }

  const status = (payload.status as TavusConversationStatus) || "created";

  return {
    conversationId,
    joinUrl,
    status,
    raw: payload,
  };
}

export async function endTavusConversation(conversationId: string): Promise<void> {
  const apiKey = getRequiredEnv("TAVUS_API_KEY");
  const endpoint = `${getApiBaseUrl()}/conversations/${conversationId}/end`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      "x-api-key": apiKey,
    },
    body: JSON.stringify({}),
  });

  if (!response.ok && response.status !== 404) {
    const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    console.error("Tavus end conversation failed", {
      status: response.status,
      statusText: response.statusText,
      endpoint,
      response: payload,
    });
    const msg =
      typeof payload.error === "string"
        ? payload.error
        : "Failed to end Tavus conversation";
    throw new Error(msg);
  }
}

export async function getTavusConversationStatus(
  conversationId: string
): Promise<TavusConversationStatus> {
  const apiKey = getRequiredEnv("TAVUS_API_KEY");
  const endpoint = `${getApiBaseUrl()}/conversations/${conversationId}`;
  const response = await fetch(endpoint, {
    headers: { Authorization: `Bearer ${apiKey}`, "x-api-key": apiKey },
  });
  if (!response.ok) return "failed";
  const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  return (payload.status as TavusConversationStatus) || "active";
}
