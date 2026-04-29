"use client";

import { LoaderCircle, Video } from "lucide-react";

interface AvatarPanelProps {
  status: "idle" | "connecting" | "live" | "reconnecting" | "ended" | "error";
  joinUrl?: string;
}

export function AvatarPanel({ status, joinUrl }: AvatarPanelProps) {
  return (
    <div className="relative flex h-full w-full flex-col bg-background">
      <div className="relative flex flex-1 items-center justify-center">
        {joinUrl ? (
          <div className="h-full w-full bg-background/20">
            <iframe
              src={joinUrl}
              title="Tavus AI Interview Session"
              allow="camera; microphone; autoplay; clipboard-read; clipboard-write"
              className="h-full w-full"
            />
          </div>
        ) : (
          <div className="flex h-full w-full flex-1 items-center justify-center bg-surface/30 p-4 md:p-8">
            <div className="w-full max-w-[900px] rounded-2xl border border-border/50 bg-card/80 p-8 text-center backdrop-blur-sm">
              {status === "connecting" ? (
                <LoaderCircle className="mx-auto h-8 w-8 animate-spin text-primary" />
              ) : (
                <Video className="mx-auto h-8 w-8 text-muted-foreground" />
              )}
              <p className="mt-3 text-sm text-muted-foreground">
                {status === "connecting"
                  ? "Preparing Tavus interview room..."
                  : "Interview room will appear here."}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
