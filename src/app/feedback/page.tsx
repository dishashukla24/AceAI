"use client";

import { Navbar } from "@/components/Navbar";
import { FeedbackCard } from "@/components/FeedbackCard";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Download,
  Share2,
  CheckCircle,
  AlertCircle,
  Lightbulb,
  Clock,
  Target,
  MessageSquare,
  RefreshCw,
  Mic,
  Eye,
  Brain,
  Volume2,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

interface FillerWordStats {
  total: number;
  unique: string[];
  ratio: number;
}

interface FeedbackData {
  overallScore: number;
  communicationScore: number;
  confidenceScore: number;
  technicalScore: number;
  clarityScore: number;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  fillerWordStats?: FillerWordStats;
  interviewType: string;
  duration: number;
  questionsAnswered: number;
  totalQuestions: number;
  transcript?: Array<{ role: string; text: string }>;
}

function buildFeedback(interviewData: Record<string, unknown> | null): FeedbackData {
  // Use API-generated feedback if available
  const apiFeedback = interviewData?.feedback as Record<string, unknown> | undefined;

  if (apiFeedback) {
    return {
      overallScore: (apiFeedback.overallScore as number) ?? 70,
      communicationScore: (apiFeedback.communicationScore as number) ?? 70,
      confidenceScore: (apiFeedback.confidenceScore as number) ?? 70,
      technicalScore: (apiFeedback.technicalScore as number) ?? 70,
      clarityScore: (apiFeedback.clarityScore as number) ?? 70,
      strengths: (apiFeedback.strengths as string[]) ?? [],
      weaknesses: (apiFeedback.weaknesses as string[]) ?? [],
      suggestions: (apiFeedback.suggestions as string[]) ?? [],
      fillerWordStats: apiFeedback.fillerWordStats as FillerWordStats | undefined,
      interviewType: (interviewData?.type as string) ?? "hr",
      duration: (interviewData?.duration as number) ?? 0,
      questionsAnswered: (apiFeedback.questionsAnswered as number) ?? 0,
      totalQuestions: (interviewData?.totalQuestions as number) ?? 7,
      transcript: apiFeedback.transcript as Array<{ role: string; text: string }> | undefined,
    };
  }

  // Fallback — basic heuristic scores when API data is missing
  const base = 65;
  return {
    overallScore: base,
    communicationScore: base + 5,
    confidenceScore: base - 3,
    technicalScore: base,
    clarityScore: base + 3,
    strengths: [
      "Completed the interview session",
      "Engaged with the AI interviewer",
    ],
    weaknesses: ["Limited data available for detailed analysis"],
    suggestions: [
      "Practice the STAR method for behavioral questions",
      "Speak clearly into the microphone for better transcript quality",
    ],
    interviewType: (interviewData?.type as string) ?? "hr",
    duration: (interviewData?.duration as number) ?? 0,
    questionsAnswered: (interviewData?.questionsAnswered as number) ?? 0,
    totalQuestions: (interviewData?.totalQuestions as number) ?? 7,
  };
}

function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= 80 ? "text-green-400 bg-green-500/10 border-green-500/30" :
    score >= 60 ? "text-yellow-400 bg-yellow-500/10 border-yellow-500/30" :
    "text-red-400 bg-red-500/10 border-red-500/30";
  return (
    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${color}`}>
      {score}/100
    </span>
  );
}

function FeedbackContent() {
  const searchParams = useSearchParams();
  const isNew = searchParams.get("new") === "true";
  const [feedback, setFeedback] = useState<FeedbackData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const delay = isNew ? 2200 : 500;
    const timer = setTimeout(() => {
      let stored = null;

if (typeof window !== "undefined" && window.localStorage) {
  stored = window.localStorage.getItem("lastInterview");
}
      const interviewData = stored ? JSON.parse(stored) : null;
      const built = buildFeedback(interviewData);
      setFeedback(built);
      setIsLoading(false);

      // Update session stats with real scores
      let storedStats = null;

if (typeof window !== "undefined" && window.localStorage) {
  storedStats = window.localStorage.getItem("interviewStats");
}
      const s = storedStats
        ? JSON.parse(storedStats)
        : { completed: 0, hours: 0, avgScore: 0, bestScore: 0 };
      if (s.avgScore === 0) {
        s.avgScore = built.overallScore;
      } else {
        s.avgScore = Math.round((s.avgScore + built.overallScore) / 2);
      }
      if (built.overallScore > s.bestScore) s.bestScore = built.overallScore;
      localStorage.setItem("interviewStats", JSON.stringify(s));
    }, delay);

    return () => clearTimeout(timer);
  }, [isNew]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins === 0) return `${secs}s`;
    return `${mins}m ${secs}s`;
  };

  const interviewTypeLabels: Record<string, string> = {
    hr: "HR Interview",
    technical: "Technical Interview",
    "data-analyst": "Data Analyst Interview",
  };

  if (isLoading) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <main className="pt-24 pb-12 px-4">
          <div className="mx-auto max-w-4xl">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-20 gap-6"
            >
              <div className="relative">
                <div className="h-16 w-16 rounded-full border-4 border-primary/30" />
                <div className="absolute inset-0 h-16 w-16 rounded-full border-4 border-primary border-t-transparent animate-spin" />
              </div>
              <div className="text-center">
                <h2 className="text-xl font-semibold mb-2">Analyzing Your Interview</h2>
                <p className="text-muted-foreground max-w-sm text-sm">
                  Evaluating communication, confidence, filler words, and technical depth…
                </p>
              </div>
              <div className="flex gap-2 text-xs text-muted-foreground">
                {["Transcript review", "Filler word detection", "Score calculation"].map((step, i) => (
                  <motion.span
                    key={step}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 * i }}
                    className="px-2 py-1 rounded-full bg-card border border-border/50"
                  >
                    {step}
                  </motion.span>
                ))}
              </div>
            </motion.div>
          </div>
        </main>
      </div>
    );
  }

  if (!feedback) return null;

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="pt-24 pb-12 px-4">
        <div className="mx-auto max-w-5xl">
          {/* Page header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between mb-8 flex-wrap gap-4"
          >
            <div>
              <Link
                href="/dashboard"
                className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-2"
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back to Dashboard
              </Link>
              <h1 className="text-3xl font-bold">Interview Feedback</h1>
              <p className="text-muted-foreground">
                {interviewTypeLabels[feedback.interviewType] || feedback.interviewType} •{" "}
                {formatDuration(feedback.duration)}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="gap-2">
                <Download className="h-4 w-4" />
                Export
              </Button>
              <Button variant="outline" size="sm" className="gap-2">
                <Share2 className="h-4 w-4" />
                Share
              </Button>
            </div>
          </motion.div>

          {/* Overall score card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-8 p-6 rounded-2xl border border-border/50 bg-gradient-to-br from-card to-surface"
          >
            <div className="flex flex-col md:flex-row items-center gap-6">
              {/* Circular score */}
              <div className="relative shrink-0">
                <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 128 128">
                  <circle cx="64" cy="64" r="56" stroke="currentColor" strokeWidth="8" fill="none" className="text-surface-elevated" />
                  <motion.circle
                    cx="64" cy="64" r="56"
                    stroke="url(#grad)"
                    strokeWidth="8" fill="none"
                    strokeLinecap="round"
                    initial={{ strokeDasharray: "0 352" }}
                    animate={{ strokeDasharray: `${(feedback.overallScore / 100) * 352} 352` }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                  />
                  <defs>
                    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#00d4ff" />
                      <stop offset="100%" stopColor="#7c3aed" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <span className="text-3xl font-bold">{feedback.overallScore}</span>
                    <span className="text-muted-foreground text-sm block">/ 100</span>
                  </div>
                </div>
              </div>

              <div className="flex-1 text-center md:text-left">
                <h2 className="text-2xl font-bold mb-2">
                  {feedback.overallScore >= 80
                    ? "Excellent Performance!"
                    : feedback.overallScore >= 60
                    ? "Good Job!"
                    : "Keep Practicing!"}
                </h2>
                <p className="text-muted-foreground mb-4 text-sm">
                  You answered {feedback.questionsAnswered} of {feedback.totalQuestions} questions.{" "}
                  {feedback.overallScore >= 70
                    ? "Your responses demonstrated solid communication skills."
                    : "Focus on structuring your answers more clearly."}
                </p>
                <div className="flex flex-wrap gap-4 justify-center md:justify-start text-sm">
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4 text-primary" />
                    <span>{feedback.questionsAnswered}/{feedback.totalQuestions} Questions</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary" />
                    <span>{formatDuration(feedback.duration)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-primary" />
                    <span>{interviewTypeLabels[feedback.interviewType] || feedback.interviewType}</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Score breakdown */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
          >
            <FeedbackCard
              title="Communication"
              score={feedback.communicationScore}
              description="How clearly you expressed your thoughts"
              trend={feedback.communicationScore >= 75 ? "up" : "neutral"}
              color="#00d4ff"
            />
            <FeedbackCard
              title="Confidence"
              score={feedback.confidenceScore}
              description="Composure, pacing, and filler word usage"
              trend={feedback.confidenceScore >= 70 ? "up" : "down"}
              color="#7c3aed"
            />
            <FeedbackCard
              title="Technical"
              score={feedback.technicalScore}
              description="Accuracy and depth of knowledge shown"
              trend={feedback.technicalScore >= 70 ? "up" : "neutral"}
              color="#10b981"
            />
            <FeedbackCard
              title="Clarity"
              score={feedback.clarityScore}
              description="Structure and organization of answers"
              trend={feedback.clarityScore >= 75 ? "up" : "neutral"}
              color="#f59e0b"
            />
          </motion.div>

          {/* Filler word analysis */}
          {feedback.fillerWordStats && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="mb-8 p-5 rounded-xl border border-border/50 bg-card"
            >
              <div className="flex items-center gap-2 mb-4">
                <div className="h-8 w-8 rounded-lg bg-orange-500/10 flex items-center justify-center">
                  <Volume2 className="h-4 w-4 text-orange-400" />
                </div>
                <h3 className="font-semibold">Speech Analysis</h3>
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="text-center p-3 rounded-lg bg-surface">
                  <p className="text-2xl font-bold text-orange-400">{feedback.fillerWordStats.total}</p>
                  <p className="text-xs text-muted-foreground mt-1">Total filler words</p>
                </div>
                <div className="text-center p-3 rounded-lg bg-surface">
                  <p className="text-2xl font-bold text-orange-400">{feedback.fillerWordStats.ratio}%</p>
                  <p className="text-xs text-muted-foreground mt-1">Of total speech</p>
                </div>
                <div className="text-center p-3 rounded-lg bg-surface">
                  <p className="text-sm font-medium text-orange-400 truncate">
                    {feedback.fillerWordStats.unique.length > 0
                      ? feedback.fillerWordStats.unique.slice(0, 4).join(", ")
                      : "None detected"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">Words detected</p>
                </div>
              </div>
              {feedback.fillerWordStats.total === 0 && (
                <p className="text-xs text-green-400 mt-3 text-center">
                  Excellent — no filler words detected in your responses!
                </p>
              )}
            </motion.div>
          )}

          {/* Dimensional breakdown */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28 }}
            className="mb-8 p-5 rounded-xl border border-border/50 bg-card"
          >
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Brain className="h-4 w-4 text-primary" />
              Dimensional Breakdown
            </h3>
            <div className="space-y-3">
              {[
                { label: "Communication Clarity", score: feedback.communicationScore, icon: MessageSquare, color: "#00d4ff" },
                { label: "Confidence (Voice + Filler Words)", score: feedback.confidenceScore, icon: Mic, color: "#7c3aed" },
                { label: "Technical Correctness", score: feedback.technicalScore, icon: Brain, color: "#10b981" },
                { label: "Eye Contact & Presence", score: feedback.clarityScore, icon: Eye, color: "#f59e0b" },
              ].map((dim) => (
                <div key={dim.label} className="flex items-center gap-3">
                  <dim.icon className="h-4 w-4 shrink-0" style={{ color: dim.color }} />
                  <span className="text-sm w-52 shrink-0">{dim.label}</span>
                  <div className="flex-1 h-2 bg-surface-elevated rounded-full overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ backgroundColor: dim.color }}
                      initial={{ width: 0 }}
                      animate={{ width: `${dim.score}%` }}
                      transition={{ duration: 1, ease: "easeOut" }}
                    />
                  </div>
                  <ScoreBadge score={dim.score} />
                </div>
              ))}
            </div>
          </motion.div>

          {/* Strengths / Weaknesses / Suggestions */}
          <div className="grid md:grid-cols-3 gap-6 mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="rounded-xl border border-border/50 bg-card p-5"
            >
              <div className="flex items-center gap-2 mb-4">
                <div className="h-8 w-8 rounded-lg bg-green-500/10 flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                </div>
                <h3 className="font-semibold">Strengths</h3>
              </div>
              <ul className="space-y-3">
                {feedback.strengths.length > 0 ? feedback.strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <div className="h-1.5 w-1.5 rounded-full bg-green-500 mt-2 shrink-0" />
                    <span className="text-muted-foreground">{s}</span>
                  </li>
                )) : (
                  <li className="text-sm text-muted-foreground">Complete an interview to see your strengths.</li>
                )}
              </ul>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="rounded-xl border border-border/50 bg-card p-5"
            >
              <div className="flex items-center gap-2 mb-4">
                <div className="h-8 w-8 rounded-lg bg-red-500/10 flex items-center justify-center">
                  <AlertCircle className="h-4 w-4 text-red-500" />
                </div>
                <h3 className="font-semibold">Areas to Improve</h3>
              </div>
              <ul className="space-y-3">
                {feedback.weaknesses.length > 0 ? feedback.weaknesses.map((w, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <div className="h-1.5 w-1.5 rounded-full bg-red-500 mt-2 shrink-0" />
                    <span className="text-muted-foreground">{w}</span>
                  </li>
                )) : (
                  <li className="text-sm text-muted-foreground">No critical areas identified.</li>
                )}
              </ul>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="rounded-xl border border-border/50 bg-card p-5"
            >
              <div className="flex items-center gap-2 mb-4">
                <div className="h-8 w-8 rounded-lg bg-yellow-500/10 flex items-center justify-center">
                  <Lightbulb className="h-4 w-4 text-yellow-500" />
                </div>
                <h3 className="font-semibold">Suggestions</h3>
              </div>
              <ul className="space-y-3">
                {feedback.suggestions.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <div className="h-1.5 w-1.5 rounded-full bg-yellow-500 mt-2 shrink-0" />
                    <span className="text-muted-foreground">{s}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>

          {/* Transcript preview */}
          {feedback.transcript && feedback.transcript.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55 }}
              className="mb-8 rounded-xl border border-border/50 bg-card p-5"
            >
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-primary" />
                Interview Transcript
              </h3>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {feedback.transcript.map((entry, i) => (
                  <div
                    key={i}
                    className={`p-3 rounded-lg text-sm ${
                      entry.role === "interviewer"
                        ? "bg-primary/10 border-l-2 border-primary"
                        : "bg-surface-elevated border-l-2 border-accent"
                    }`}
                  >
                    <p className="text-xs text-muted-foreground mb-1 font-medium capitalize">
                      {entry.role === "interviewer" ? "AI Interviewer" : "You"}
                    </p>
                    <p className="leading-relaxed">{entry.text}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* CTA buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link href="/dashboard">
              <Button variant="outline" size="lg" className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back to Dashboard
              </Button>
            </Link>
            <Link href={`/interview?type=${feedback.interviewType}`}>
              <Button
                size="lg"
                className="bg-primary text-primary-foreground hover:bg-primary/90 glow-cyber gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Practice Again
              </Button>
            </Link>
          </motion.div>
        </div>
      </main>
    </div>
  );
}

export default function FeedbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <FeedbackContent />
    </Suspense>
  );
}
