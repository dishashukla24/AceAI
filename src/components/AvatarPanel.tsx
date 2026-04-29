"use client";

import { LoaderCircle, Video } from "lucide-react";

interface AvatarPanelProps {
  status: "idle" | "connecting" | "live" | "reconnecting" | "ended" | "error";
  joinUrl?: string;
}

export function AvatarPanel({ status, joinUrl }: AvatarPanelProps) {
  return (
    <div className="relative flex flex-col w-full h-full bg-card overflow-hidden">

      <div className="flex-1 flex items-center justify-center relative">
        {joinUrl ? (
          <div className="w-full h-full overflow-hidden bg-background/20">
            <iframe
              src={joinUrl}
              title="Tavus AI Interview Session"
              allow="camera; microphone; autoplay; clipboard-read; clipboard-write"
              className="w-full h-full"
            />
          </div>
        ) : (
          <div className="w-full h-full bg-surface/30 flex flex-col items-center justify-center gap-3 p-6">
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
    </div>
  );
}
