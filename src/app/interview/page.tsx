"use client";

import { Navbar } from "@/components/Navbar";
import { AvatarPanel } from "@/components/AvatarPanel";
import {
  InterviewTranscriptPanel,
  type TranscriptEvent,
} from "@/components/InterviewTranscriptPanel";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Clock, PhoneOff, RotateCcw } from "lucide-react";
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

  const pollRef = useRef<NodeJS.Timeout | null>(null);

  const interviewTypeLabels: Record<string, string> = {
    hr: "HR Interview",
    technical: "Technical Interview",
    "data-analyst": "Data Analyst Interview",
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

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
      setStatus("live");
      setEvents([
        {
          role: "system",
          text: "Interview session connected. Conversation starts automatically with no microphone button.",
          timestamp: Date.now(),
        },
      ]);
      startPolling(data.sessionId);
      toast.success("Connected to Tavus interview room.");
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
  }, [isInterviewEnded, elapsedTime, events, interviewType, router, sessionId, stopPolling, tavusConversationId]);

  useEffect(() => {
    return () => stopPolling();
  }, [stopPolling]);

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="pt-20 pb-8 px-4 h-screen flex flex-col">
        <div className="mx-auto max-w-7xl w-full flex-1 flex flex-col">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between mb-4"
          >
            <div>
              <h1 className="text-2xl font-bold">{interviewTypeLabels[interviewType]}</h1>
              <p className="text-sm text-muted-foreground">
                {status === "idle"
                  ? "Ready to begin"
                  : status === "live"
                  ? "Live one-to-one AI interview in progress"
                  : "Session state: " + status}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-card border border-border/50">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-mono">{formatTime(elapsedTime)}</span>
              </div>
            </div>
          </motion.div>

          {/* Main grid */}
          <div className="flex-1 grid lg:grid-cols-2 gap-6 min-h-0">
            {/* Left: Avatar + webcam */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="h-full"
            >
              <AvatarPanel
                status={status}
                joinUrl={joinUrl}
                modeLabel={interviewTypeLabels[interviewType]}
              />
            </motion.div>

            {/* Right: Transcript + controls */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex flex-col h-full"
            >
              <InterviewTranscriptPanel events={events} isLive={status === "live"} />
              <div className="mt-4 rounded-2xl border border-border/50 bg-card p-4">
                <div className="flex items-center gap-3">
                  {status === "idle" || status === "error" || status === "ended" ? (
                    <Button onClick={startInterview} className="flex-1 h-12">
                      <RotateCcw className="mr-2 h-4 w-4" />
                      {status === "idle" ? "Start Realtime Interview" : "Reconnect Interview"}
                    </Button>
                  ) : null}
                  {status !== "idle" && status !== "ended" ? (
                    <Button
                      onClick={endInterview}
                      variant="outline"
                      size="lg"
                      className="h-12 px-5 border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                      disabled={isInterviewEnded}
                    >
                      <PhoneOff className="mr-2 h-5 w-5" />
                      End Interview
                    </Button>
                  ) : null}
                </div>
              </div>
            </motion.div>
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
