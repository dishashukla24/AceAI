"use client";

import { AvatarPanel } from "@/components/AvatarPanel";
import { Navbar } from "@/components/Navbar";
import type { TranscriptEvent } from "@/components/InterviewTranscriptPanel";
import { Button } from "@/components/ui/button";
import { PhoneOff } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

type InterviewUiStatus = "idle" | "connecting" | "live" | "reconnecting" | "ended" | "error";

interface StartRealtimeResponse {
  sessionId: string;
  mode: "hr" | "technical" | "data-analyst";
  tone: "friendly" | "strict";
  tavusConversationId: string;
  joinUrl: string;
  status: string;
  provider?: "tavus" | "mock";
  warning?: string;
}

function InterviewContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const interviewType = (searchParams.get("type") ||
    "hr") as StartRealtimeResponse["mode"];
  const roleDomain = searchParams.get("domain") || undefined;

  const [status, setStatus] = useState<InterviewUiStatus>("idle");
  const [isInterviewEnded, setIsInterviewEnded] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [events, setEvents] = useState<TranscriptEvent[]>([]);
  const [joinUrl, setJoinUrl] = useState<string>("");
  const [sessionId, setSessionId] = useState<string>("");
  const [tavusConversationId, setTavusConversationId] = useState<string>("");
  const [provider, setProvider] = useState<"tavus" | "mock">("tavus");

  const pollRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (status === "live" && !isInterviewEnded) {
      interval = setInterval(() => setElapsedTime((t) => t + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [status, isInterviewEnded]);

  const pollEvents = useCallback(async (activeSessionId: string) => {
    try {
      const res = await fetch(
        `/api/interview/realtime/events?sessionId=${encodeURIComponent(activeSessionId)}`
      );
      if (!res.ok) return;
      const data = (await res.json()) as { events?: TranscriptEvent[] };
      if (Array.isArray(data.events)) {
        setEvents(data.events);
      }
    } catch {
      setStatus((prev) => (prev === "live" ? "reconnecting" : prev));
    }
  }, []);

  const startPolling = useCallback(
    (activeSessionId: string) => {
      if (pollRef.current) clearInterval(pollRef.current);
      pollRef.current = setInterval(() => {
        void pollEvents(activeSessionId);
      }, 3000);
    },
    [pollEvents]
  );

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const startInterview = useCallback(async () => {
    try {
      setStatus("connecting");
      const res = await fetch("/api/interview/realtime/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: interviewType,
          roleDomain,
          tone: "friendly",
        }),
      });
      const data = (await res.json()) as StartRealtimeResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to start realtime interview");
      }
      setSessionId(data.sessionId);
      setTavusConversationId(data.tavusConversationId);
      setJoinUrl(data.joinUrl);
      setProvider(data.provider ?? (data.joinUrl ? "tavus" : "mock"));
      setStatus("live");

      const now = Date.now();
      if ((data.provider ?? "tavus") === "mock" || !data.joinUrl) {
        if (data.warning) toast.message(data.warning);
        setEvents([
          {
            role: "system",
            text: "Tavus video is unavailable. Continuing in mock interview mode.",
            timestamp: now,
          },
        ]);

        const mockRes = await fetch("/api/interview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "start",
            sessionId: data.sessionId,
            interviewType,
          }),
        });
        const mockData = (await mockRes.json()) as { question?: string; error?: string };
        if (!mockRes.ok || !mockData.question) {
          throw new Error(mockData.error || "Failed to start mock interview");
        }
        setEvents((prev) => [
          ...prev,
          { role: "interviewer", text: mockData.question, timestamp: Date.now() },
        ]);
        toast.success("Mock interview started.");
      } else {
        setEvents([
          {
            role: "system",
            text: "Interview session connected. Conversation starts automatically with no microphone button.",
            timestamp: now,
          },
        ]);
        startPolling(data.sessionId);
        toast.success("Connected to Tavus interview room.");
      }
    } catch (error) {
      setStatus("error");
      const message = error instanceof Error ? error.message : "Connection failed";
      toast.error(message);
    }
  }, [interviewType, roleDomain, startPolling]);

  useEffect(() => {
    if (status === "idle" && !isInterviewEnded) {
      void startInterview();
    }
  }, [status, isInterviewEnded, startInterview]);

  const endInterview = useCallback(async () => {
    if (isInterviewEnded) return;
    setIsInterviewEnded(true);
    setStatus("ended");
    stopPolling();

    try {
      if (sessionId) {
        if (provider === "mock") {
          await fetch("/api/interview", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "end",
              sessionId,
              interviewType,
            }),
          });
        }
        await fetch("/api/interview/realtime/end", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });
      }

      localStorage.setItem(
        "lastInterview",
        JSON.stringify({
          type: interviewType,
          duration: elapsedTime,
          transcript: events,
          questionsAnswered: events.filter((e) => e.role === "candidate").length,
          totalQuestions: events.filter((e) => e.role === "interviewer").length,
          tavusConversationId,
          timestamp: new Date().toISOString(),
          provider,
        })
      );
      const storedStats = window.localStorage.getItem("interviewStats");
      const stats = storedStats
        ? JSON.parse(storedStats)
        : { completed: 0, hours: 0, avgScore: 0, bestScore: 0 };
      stats.completed += 1;
      stats.hours = Math.round(((stats.hours * 3600 + elapsedTime) / 3600) * 10) / 10;
      window.localStorage.setItem("interviewStats", JSON.stringify(stats));
    } catch {
      // Non-blocking end flow
    }

    toast.success("Interview completed.");
    setTimeout(() => router.push("/feedback?new=true"), 2000);
  }, [isInterviewEnded, elapsedTime, events, interviewType, provider, router, sessionId, stopPolling, tavusConversationId]);

  useEffect(() => {
    return () => stopPolling();
  }, [stopPolling]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="w-full pt-[70px]">
        <div className="relative h-[calc(100vh-70px)] min-h-[calc(100vh-70px)] w-full">
          <AvatarPanel status={status} joinUrl={joinUrl || undefined} />
          <div className="absolute inset-x-0 bottom-4 z-20 flex justify-center px-4">
            {status !== "idle" && status !== "ended" ? (
              <Button
                onClick={endInterview}
                variant="outline"
                className="h-12 px-6 border-destructive bg-background/85 text-destructive backdrop-blur-sm hover:bg-destructive hover:text-destructive-foreground"
                disabled={isInterviewEnded}
              >
                <PhoneOff className="mr-2 h-5 w-5" />
                End Interview
              </Button>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function InterviewPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <InterviewContent />
    </Suspense>
  );
}
