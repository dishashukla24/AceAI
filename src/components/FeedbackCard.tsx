"use client";

import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface FeedbackCardProps {
  title: string;
  score: number;
  maxScore?: number;
  description?: string;
  trend?: "up" | "down" | "neutral";
  color?: string;
}

export function FeedbackCard({
  title,
  score,
  maxScore = 100,
  description,
  trend = "neutral",
  color = "#00d4ff",
}: FeedbackCardProps) {
  const percentage = (score / maxScore) * 100;

  const trendConfig = {
    up: { icon: TrendingUp, color: "text-green-400", label: "Improved" },
    down: { icon: TrendingDown, color: "text-red-400", label: "Needs work" },
    neutral: { icon: Minus, color: "text-muted-foreground", label: "Consistent" },
  };

  const TrendIcon = trendConfig[trend].icon;

  const getScoreColor = (pct: number) => {
    if (pct >= 80) return "text-green-400";
    if (pct >= 60) return "text-yellow-400";
    return "text-red-400";
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-border/50 bg-card p-6 hover:border-primary/30 transition-colors"
    >
      <div className="flex items-start justify-between mb-4">
        <h3 className="font-semibold text-foreground">{title}</h3>
        <div className={`flex items-center gap-1 text-xs ${trendConfig[trend].color}`}>
          <TrendIcon className="h-3 w-3" />
          <span>{trendConfig[trend].label}</span>
        </div>
      </div>

      <div className="flex items-end gap-2 mb-3">
        <span className={`text-4xl font-bold ${getScoreColor(percentage)}`}>
          {score}
        </span>
        <span className="text-muted-foreground text-sm mb-1">/ {maxScore}</span>
      </div>

      <div className="w-full h-2 bg-surface-elevated rounded-full overflow-hidden mb-4">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
      </div>

      {description && (
        <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
      )}
    </motion.div>
  );
}
