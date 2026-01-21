"use client";

import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";
import Link from "next/link";

interface InterviewCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  color: string;
  href: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  duration: string;
}

export function InterviewCard({
  title,
  description,
  icon: Icon,
  color,
  href,
  difficulty,
  duration,
}: InterviewCardProps) {
  const difficultyColors = {
    Beginner: "text-green-400 bg-green-400/10",
    Intermediate: "text-yellow-400 bg-yellow-400/10",
    Advanced: "text-red-400 bg-red-400/10",
  };

  return (
    <Link href={href}>
      <motion.div
        whileHover={{ y: -4, scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="group relative h-full cursor-pointer overflow-hidden rounded-2xl border border-border/50 bg-card p-6 transition-all duration-300 hover:border-primary/30 hover:glow-cyber"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-accent/5 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        
        <div className="relative z-10">
          <div
            className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl"
            style={{ backgroundColor: `${color}15` }}
          >
            <Icon className="h-7 w-7" style={{ color }} />
          </div>

          <h3 className="mb-2 text-xl font-semibold tracking-tight">{title}</h3>
          <p className="mb-4 text-sm text-muted-foreground leading-relaxed">{description}</p>

          <div className="flex items-center gap-3">
            <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${difficultyColors[difficulty]}`}>
              {difficulty}
            </span>
            <span className="text-xs text-muted-foreground">{duration}</span>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 h-1 w-0 bg-gradient-to-r from-primary to-accent transition-all duration-300 group-hover:w-full" />
      </motion.div>
    </Link>
  );
}
