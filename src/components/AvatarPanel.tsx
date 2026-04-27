"use client";

import { motion } from "framer-motion";
import { LoaderCircle, Video } from "lucide-react";

interface AvatarPanelProps {
  status: "idle" | "connecting" | "live" | "reconnecting" | "ended" | "error";
  joinUrl?: string;
  modeLabel: string;
}

export function AvatarPanel({ status, joinUrl, modeLabel }: AvatarPanelProps) {
  const statusConfig = {
    idle: { label: "Ready", color: "bg-gray-400", pulse: false },
    connecting: { label: "Connecting...", color: "bg-yellow-500", pulse: true },
    live: { label: "Live", color: "bg-green-500", pulse: true },
    reconnecting: { label: "Reconnecting...", color: "bg-yellow-500", pulse: true },
    ended: { label: "Ended", color: "bg-gray-500", pulse: false },
    error: { label: "Connection error", color: "bg-red-500", pulse: false },
  };

  const currentStatus = statusConfig[status];

  return (
    <div className="relative flex flex-col h-full rounded-2xl border border-border/50 bg-card overflow-hidden">
      <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-background/80 backdrop-blur-sm border border-border/50">
          <motion.div
            className={`h-2 w-2 rounded-full ${currentStatus.color}`}
            animate={currentStatus.pulse ? { scale: [1, 1.3, 1], opacity: [1, 0.7, 1] } : {}}
            transition={{ repeat: Infinity, duration: 0.9 }}
          />
          <span className="text-xs font-medium text-foreground">{currentStatus.label}</span>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8 relative">
        {joinUrl ? (
          <div className="w-full h-full rounded-xl border border-border/60 overflow-hidden bg-background/40">
            <iframe
              src={joinUrl}
              title="Tavus AI Interview Session"
              allow="camera; microphone; autoplay; clipboard-read; clipboard-write"
              className="w-full h-full"
            />
          </div>
        ) : (
          <div className="w-full h-full rounded-xl border border-dashed border-border/60 bg-surface/40 flex flex-col items-center justify-center gap-3">
            {status === "connecting" ? (
              <LoaderCircle className="h-8 w-8 animate-spin text-primary" />
            ) : (
              <Video className="h-8 w-8 text-muted-foreground" />
            )}
            <p className="text-sm text-muted-foreground">
              {status === "connecting"
                ? "Preparing Tavus interview room..."
                : "Interview room will appear here."}
            </p>
          </div>
        )}
      </div>

      <div className="px-6 py-3 border-t border-border/50 bg-surface/50 shrink-0">
        <p className="text-center text-sm font-medium text-foreground">AI Interviewer</p>
        <p className="text-center text-xs text-muted-foreground">
          {modeLabel} • Powered by Tavus
        </p>
      </div>
    </div>
  );
}
