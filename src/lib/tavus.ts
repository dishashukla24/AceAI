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
  // Tavus expects API-key auth via `x-api-key` header.
  // Also trim/sanitize to avoid issues from accidental quotes/spaces in env files.
  const apiKey = getRequiredEnv("TAVUS_API_KEY").trim().replace(/^["']|["']$/g, "");
  const personaId = getRequiredEnv("TAVUS_PERSONA_ID").trim().replace(/^["']|["']$/g, "");
  const endpoint = `${getApiBaseUrl()}/conversations`;

  // Debug log: prefix only (avoid leaking secrets)
  console.log("API Key prefix:", process.env.TAVUS_API_KEY?.slice(0, 5));
  console.log("Tavus create conversation endpoint:", endpoint);
  console.log("Tavus personaId prefix:", personaId.slice(0, 5));

  // Tavus v2: keep request body strictly to supported fields.
  // Webhook is optional and should not block session creation.
  const body: Record<string, unknown> = {};
  body.persona_id = personaId;
  const baseUrl = getOptionalEnv("BASE_URL", "");
  const callbackUrl = baseUrl ? `${baseUrl}/api/tavus/webhook` : "";
  if (callbackUrl) body.callback_url = callbackUrl;
  console.log("Request Body:", body);

  // Pass interview context through persona instructions on Tavus side.
  // If your Tavus persona supports dynamic instruction/context fields, add them here.
  // For now we keep schema minimal and stable.

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  const responseText = await response.text().catch(() => "");
  const payload = ((): Record<string, unknown> => {
    if (!responseText) return {};
    try {
      return JSON.parse(responseText) as Record<string, unknown>;
    } catch {
      return { raw: responseText };
    }
  })();
  if (!response.ok) {
    console.error("Tavus create conversation failed", {
      status: response.status,
      statusText: response.statusText,
      endpoint,
      requestBodyKeys: Object.keys(body),
      response: payload,
    });
    const msg =
      typeof payload.error === "string"
        ? payload.error
        : typeof payload.message === "string"
          ? payload.message
          : "Failed to create Tavus conversation";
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
  const apiKey = getRequiredEnv("TAVUS_API_KEY").trim().replace(/^["']|["']$/g, "");
  const endpoint = `${getApiBaseUrl()}/conversations/${conversationId}/end`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({}),
  });

  if (!response.ok && response.status !== 404) {
    const responseText = await response.text().catch(() => "");
    const payload = ((): Record<string, unknown> => {
      if (!responseText) return {};
      try {
        return JSON.parse(responseText) as Record<string, unknown>;
      } catch {
        return { raw: responseText };
      }
    })();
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
  const apiKey = getRequiredEnv("TAVUS_API_KEY").trim().replace(/^["']|["']$/g, "");
  const endpoint = `${getApiBaseUrl()}/conversations/${conversationId}`;
  const response = await fetch(endpoint, {
    headers: { "x-api-key": apiKey, Authorization: `Bearer ${apiKey}` },
  });
  if (!response.ok) return "failed";
  const responseText = await response.text().catch(() => "");
  const payload = ((): Record<string, unknown> => {
    if (!responseText) return {};
    try {
      return JSON.parse(responseText) as Record<string, unknown>;
    } catch {
      return { raw: responseText };
    }
  })();
  return (payload.status as TavusConversationStatus) || "active";
}
