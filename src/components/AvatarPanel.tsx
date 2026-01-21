"use client";

import { motion } from "framer-motion";
import { Volume2, VolumeX } from "lucide-react";
import { useState } from "react";

interface AvatarPanelProps {
  status: "idle" | "listening" | "speaking" | "processing";
  avatarUrl?: string;
}

export function AvatarPanel({ status, avatarUrl }: AvatarPanelProps) {
  const [isMuted, setIsMuted] = useState(false);

  const statusConfig = {
    idle: { label: "Ready", color: "bg-gray-400", pulse: false },
    listening: { label: "Listening...", color: "bg-green-500", pulse: true },
    speaking: { label: "Speaking...", color: "bg-primary", pulse: true },
    processing: { label: "Processing...", color: "bg-yellow-500", pulse: true },
  };

  const currentStatus = statusConfig[status];

  return (
    <div className="relative flex flex-col h-full rounded-2xl border border-border/50 bg-card overflow-hidden">
      <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-background/80 backdrop-blur-sm border border-border/50">
          <motion.div
            className={`h-2 w-2 rounded-full ${currentStatus.color}`}
            animate={currentStatus.pulse ? { scale: [1, 1.2, 1] } : {}}
            transition={{ repeat: Infinity, duration: 1 }}
          />
          <span className="text-xs font-medium text-foreground">{currentStatus.label}</span>
        </div>
      </div>

      <button
        onClick={() => setIsMuted(!isMuted)}
        className="absolute top-4 right-4 z-10 p-2 rounded-full bg-background/80 backdrop-blur-sm border border-border/50 text-muted-foreground hover:text-foreground transition-colors"
      >
        {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      </button>

      <div className="flex-1 flex items-center justify-center p-8">
        <div className="relative">
          <motion.div
            className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/30 to-accent/30 blur-2xl"
            animate={status === "speaking" ? { scale: [1, 1.1, 1] } : {}}
            transition={{ repeat: Infinity, duration: 1.5 }}
          />
          
          <div className="relative h-48 w-48 sm:h-64 sm:w-64 rounded-full overflow-hidden border-4 border-primary/30">
            {avatarUrl ? (
              <video
                src={avatarUrl}
                autoPlay
                loop
                muted={isMuted}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-surface to-surface-elevated flex items-center justify-center">
                <motion.div
                  className="text-6xl"
                  animate={{ 
                    scale: status === "speaking" ? [1, 1.05, 1] : 1,
                  }}
                  transition={{ repeat: Infinity, duration: 0.5 }}
                >
                  🤖
                </motion.div>
              </div>
            )}
          </div>

          {status === "listening" && (
            <motion.div
              className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 flex gap-1"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {[...Array(5)].map((_, i) => (
                <motion.div
                  key={i}
                  className="w-1 bg-green-500 rounded-full"
                  animate={{ height: [8, 24, 8] }}
                  transition={{ repeat: Infinity, duration: 0.5, delay: i * 0.1 }}
                />
              ))}
            </motion.div>
          )}
        </div>
      </div>

      <div className="px-6 py-4 border-t border-border/50 bg-surface/50">
        <p className="text-center text-sm font-medium text-foreground">AI Interviewer</p>
        <p className="text-center text-xs text-muted-foreground mt-1">Powered by Advanced AI</p>
      </div>
    </div>
  );
}
