"use client";

import { motion } from "framer-motion";

export interface TranscriptEvent {
  role: "interviewer" | "candidate" | "system";
  text: string;
  timestamp: number;
}

interface InterviewTranscriptPanelProps {
  events: TranscriptEvent[];
  isLive: boolean;
}

export function InterviewTranscriptPanel({
  events,
  isLive,
}: InterviewTranscriptPanelProps) {
  return (
    <div className="rounded-2xl border border-border/50 bg-card p-5 h-full flex flex-col min-h-0">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold">Conversation Timeline</h2>
        <span
          className={`text-xs px-2 py-1 rounded-full border ${
            isLive ? "border-green-500/40 text-green-400" : "border-border text-muted-foreground"
          }`}
        >
          {isLive ? "Live" : "Not connected"}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        {events.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Conversation transcript will appear automatically once the session starts.
          </p>
        ) : (
          events.map((entry, i) => (
            <motion.div
              key={`${entry.timestamp}-${i}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-3 rounded-lg text-sm ${
                entry.role === "interviewer"
                  ? "bg-primary/10 border-l-2 border-primary"
                  : entry.role === "candidate"
                  ? "bg-surface-elevated border-l-2 border-accent"
                  : "bg-muted border-l-2 border-muted-foreground/40"
              }`}
            >
              <p className="text-xs text-muted-foreground mb-1 capitalize font-medium">
                {entry.role === "interviewer"
                  ? "AI Interviewer"
                  : entry.role === "candidate"
                  ? "You"
                  : "System"}
              </p>
              <p className="leading-relaxed">{entry.text}</p>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
