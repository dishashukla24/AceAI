"use client";

import { Navbar } from "@/components/Navbar";
import { InterviewCard } from "@/components/InterviewCard";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { 
  Users, 
  Code, 
  BarChart2, 
  History, 
  Trophy,
  Target,
  Clock,
  TrendingUp
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const interviewTypes = [
  {
    title: "HR Interview",
    description: "Practice behavioral questions, situational scenarios, and soft skill assessments commonly asked by HR professionals.",
    icon: Users,
    color: "#00d4ff",
    href: "/interview?type=hr",
    difficulty: "Beginner" as const,
    duration: "15-20 min",
  },
  {
    title: "Technical Interview",
    description: "Prepare for coding challenges, system design questions, and technical problem-solving discussions.",
    icon: Code,
    color: "#7c3aed",
    href: "/interview?type=technical",
    difficulty: "Advanced" as const,
    duration: "30-45 min",
  },
  {
    title: "Data Analyst Interview",
    description: "Master SQL queries, data visualization concepts, and analytical thinking questions for data roles.",
    icon: BarChart2,
    color: "#10b981",
    href: "/interview?type=data-analyst",
    difficulty: "Intermediate" as const,
    duration: "25-35 min",
  },
];

const stats = [
  { label: "Interviews Completed", value: 0, icon: Target },
  { label: "Practice Hours", value: 0, icon: Clock },
  { label: "Average Score", value: 0, icon: TrendingUp, suffix: "%" },
  { label: "Best Score", value: 0, icon: Trophy, suffix: "%" },
];

export default function DashboardPage() {
  const [userName, setUserName] = useState("User");
  const [userStats, setUserStats] = useState(stats);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const stored = localStorage.getItem("user");
      if (stored) {
        const user = JSON.parse(stored);
        setUserName(user.name || "User");
      }

      const storedStats = localStorage.getItem("interviewStats");
      if (storedStats) {
        const parsedStats = JSON.parse(storedStats);
        setUserStats([
          { ...stats[0], value: parsedStats.completed || 0 },
          { ...stats[1], value: parsedStats.hours || 0 },
          { ...stats[2], value: parsedStats.avgScore || 0, suffix: "%" },
          { ...stats[3], value: parsedStats.bestScore || 0, suffix: "%" },
        ]);
      }
    } catch {
      // localStorage may be unavailable in private browsing
    }
  }, []);

  return (
    <div className="min-h-screen">
      <Navbar />
      
      <main className="pt-24 pb-12 px-4">
        <div className="mx-auto max-w-7xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-12"
          >
            <h1 className="text-3xl md:text-4xl font-bold mb-2">
              Welcome back, <span className="text-gradient">{userName}</span>
            </h1>
            <p className="text-muted-foreground text-lg">
              Ready to ace your next interview? Choose a practice session below.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12"
          >
            {userStats.map((stat, index) => (
              <div
                key={stat.label}
                className="p-4 rounded-xl border border-border/50 bg-card"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <stat.icon className="h-5 w-5 text-primary" />
                  </div>
                </div>
                <p className="text-2xl font-bold">
                  {stat.value}
                  {stat.suffix}
                </p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="mb-8"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold">Start an Interview</h2>
              <Link href="/feedback">
                <Button variant="outline" size="sm" className="gap-2">
                  <History className="h-4 w-4" />
                  View History
                </Button>
              </Link>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {interviewTypes.map((interview, index) => (
                <motion.div
                  key={interview.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + index * 0.1 }}
                >
                  <InterviewCard {...interview} />
                </motion.div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-12 p-6 rounded-2xl border border-border/50 bg-gradient-to-br from-card to-surface"
          >
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold mb-1">Pro Tips for Success</h3>
                <p className="text-sm text-muted-foreground">
                  Speak clearly, maintain eye contact with the camera, and take a moment to think before answering.
                </p>
              </div>
              <Link href="/interview?type=hr">
                <Button className="bg-primary text-primary-foreground hover:bg-primary/90 glow-cyber whitespace-nowrap">
                  Start Quick Practice
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
