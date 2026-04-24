"use client";

import { motion } from "framer-motion";
import { Volume2, VolumeX, Camera, CameraOff } from "lucide-react";
import { RefObject, useState } from "react";

interface AvatarPanelProps {
  status: "idle" | "listening" | "speaking" | "processing";
  avatarUrl?: string;
  /** Live MediaStream from getUserMedia — passed in from interview page */
  cameraStream?: MediaStream | null;
  /** Ref to the <video> element rendered by the parent (avoids duplicate streams) */
  cameraRef?: RefObject<HTMLVideoElement | null>;
}

export function AvatarPanel({ status, avatarUrl, cameraStream, cameraRef }: AvatarPanelProps) {
  const [isMuted, setIsMuted] = useState(false);
  const [showCamera, setShowCamera] = useState(true);

  const statusConfig = {
    idle: { label: "Ready", color: "bg-gray-400", pulse: false },
    listening: { label: "Listening…", color: "bg-green-500", pulse: true },
    speaking: { label: "Speaking…", color: "bg-primary", pulse: true },
    processing: { label: "Processing…", color: "bg-yellow-500", pulse: true },
  };

  const currentStatus = statusConfig[status];
  const hasCameraFeed = !!cameraStream && showCamera;

  return (
    <div className="relative flex flex-col h-full rounded-2xl border border-border/50 bg-card overflow-hidden">
      {/* Status badge */}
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

      {/* Top-right controls */}
      <div className="absolute top-4 right-4 z-10 flex gap-2">
        {cameraStream && (
          <button
            onClick={() => setShowCamera((v) => !v)}
            className="p-2 rounded-full bg-background/80 backdrop-blur-sm border border-border/50 text-muted-foreground hover:text-foreground transition-colors"
            title={showCamera ? "Hide camera" : "Show camera"}
          >
            {showCamera ? <Camera className="h-4 w-4" /> : <CameraOff className="h-4 w-4" />}
          </button>
        )}
        <button
          onClick={() => setIsMuted((v) => !v)}
          className="p-2 rounded-full bg-background/80 backdrop-blur-sm border border-border/50 text-muted-foreground hover:text-foreground transition-colors"
        >
          {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>

      {/* Avatar area */}
      <div className="flex-1 flex items-center justify-center p-8 relative">
        {/* Glow effect */}
        <motion.div
          className="absolute inset-0 bg-gradient-to-br from-primary/10 to-accent/10 blur-3xl"
          animate={status === "speaking" ? { opacity: [0.4, 0.7, 0.4] } : { opacity: 0.2 }}
          transition={{ repeat: Infinity, duration: 2 }}
        />

        <div className="relative">
          {/* Outer glow ring */}
          <motion.div
            className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/30 to-accent/30 blur-2xl"
            animate={status === "speaking" ? { scale: [1, 1.15, 1] } : {}}
            transition={{ repeat: Infinity, duration: 1.5 }}
          />

          {/* Avatar circle */}
          <div className="relative h-48 w-48 sm:h-56 sm:w-56 rounded-full overflow-hidden border-4 border-primary/30 shadow-2xl">
            {avatarUrl ? (
              <video
                src={avatarUrl}
                autoPlay
                loop
                muted={isMuted}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-surface to-surface-elevated flex flex-col items-center justify-center gap-2">
                <motion.div
                  className="text-5xl"
                  animate={{ scale: status === "speaking" ? [1, 1.06, 1] : 1 }}
                  transition={{ repeat: Infinity, duration: 0.5 }}
                >
                  🤖
                </motion.div>
                <span className="text-xs text-muted-foreground font-medium">AI Interviewer</span>
              </div>
            )}
          </div>

          {/* Listening bars */}
          {status === "listening" && (
            <motion.div
              className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 flex gap-1 items-end"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {[...Array(5)].map((_, i) => (
                <motion.div
                  key={i}
                  className="w-1.5 bg-green-500 rounded-full"
                  animate={{ height: [6, 20 + i * 4, 6] }}
                  transition={{ repeat: Infinity, duration: 0.4 + i * 0.07, ease: "easeInOut" }}
                />
              ))}
            </motion.div>
          )}

          {/* Processing spinner ring */}
          {status === "processing" && (
            <div className="absolute inset-0 rounded-full border-4 border-yellow-500/40 border-t-yellow-500 animate-spin" />
          )}
        </div>
      </div>

      {/* Webcam feed */}
      {hasCameraFeed && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute bottom-16 right-4 w-28 h-20 rounded-xl overflow-hidden border-2 border-primary/30 shadow-xl z-10"
        >
          <video
            ref={cameraRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover scale-x-[-1]"
          />
          <div className="absolute bottom-1 left-1 flex items-center gap-1 px-1.5 py-0.5 rounded bg-background/70 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
            <span className="text-[10px] text-foreground">You</span>
          </div>
        </motion.div>
      )}

      {/* No camera placeholder when camera off */}
      {!hasCameraFeed && cameraStream && !showCamera && (
        <div className="absolute bottom-16 right-4 w-28 h-20 rounded-xl border-2 border-border/30 bg-surface flex items-center justify-center z-10">
          <CameraOff className="h-5 w-5 text-muted-foreground" />
        </div>
      )}

      {/* Footer */}
      <div className="px-6 py-3 border-t border-border/50 bg-surface/50 shrink-0">
        <p className="text-center text-sm font-medium text-foreground">AI Interviewer</p>
        <p className="text-center text-xs text-muted-foreground">Powered by AceAI</p>
      </div>
    </div>
  );
}
