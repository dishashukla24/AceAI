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
  RefreshCw
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

interface FeedbackData {
  overallScore: number;
  communicationScore: number;
  confidenceScore: number;
  technicalScore: number;
  clarityScore: number;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  interviewType: string;
  duration: number;
  questionsAnswered: number;
  totalQuestions: number;
}

const generateFeedback = (interviewData: Record<string, unknown> | null): FeedbackData => {
  const baseScore = 65 + Math.floor(Math.random() * 25);
  
  return {
    overallScore: baseScore,
    communicationScore: baseScore + Math.floor(Math.random() * 10) - 5,
    confidenceScore: baseScore + Math.floor(Math.random() * 15) - 7,
    technicalScore: baseScore + Math.floor(Math.random() * 12) - 6,
    clarityScore: baseScore + Math.floor(Math.random() * 10) - 3,
    strengths: [
      "Good structure in responses",
      "Maintained professional tone throughout",
      "Provided relevant examples",
      "Showed enthusiasm for the role",
    ].slice(0, 2 + Math.floor(Math.random() * 2)),
    weaknesses: [
      "Could elaborate more on technical details",
      "Some responses were brief",
      "Consider adding more specific metrics",
    ].slice(0, 1 + Math.floor(Math.random() * 2)),
    suggestions: [
      "Practice the STAR method for behavioral questions",
      "Prepare 2-3 questions to ask the interviewer",
      "Research the company culture before interviews",
      "Work on maintaining consistent eye contact",
      "Consider pausing briefly before answering complex questions",
    ].slice(0, 3 + Math.floor(Math.random() * 2)),
    interviewType: (interviewData?.type as string) || "hr",
    duration: (interviewData?.duration as number) || 0,
    questionsAnswered: (interviewData?.questionsAnswered as number) || 0,
    totalQuestions: (interviewData?.totalQuestions as number) || 7,
  };
};

function FeedbackContent() {
  const searchParams = useSearchParams();
  const isNew = searchParams.get("new") === "true";
  const [feedback, setFeedback] = useState<FeedbackData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedInterview = localStorage.getItem("lastInterview");
    const interviewData = storedInterview ? JSON.parse(storedInterview) : null;
    
    setTimeout(() => {
      setFeedback(generateFeedback(interviewData));
      setIsLoading(false);
      
      if (interviewData) {
        const storedStats = localStorage.getItem("interviewStats");
        const stats = storedStats ? JSON.parse(storedStats) : { completed: 0, hours: 0, avgScore: 0, bestScore: 0 };
        const newFeedback = generateFeedback(interviewData);
        
        if (stats.avgScore === 0) {
          stats.avgScore = newFeedback.overallScore;
        } else {
          stats.avgScore = Math.round((stats.avgScore + newFeedback.overallScore) / 2);
        }
        
        if (newFeedback.overallScore > stats.bestScore) {
          stats.bestScore = newFeedback.overallScore;
        }
        
        localStorage.setItem("interviewStats", JSON.stringify(stats));
      }
    }, isNew ? 2000 : 500);
  }, [isNew]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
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
              className="flex flex-col items-center justify-center py-20"
            >
              <div className="relative mb-6">
                <div className="h-16 w-16 rounded-full border-4 border-primary/30" />
                <div className="absolute inset-0 h-16 w-16 rounded-full border-4 border-primary border-t-transparent animate-spin" />
              </div>
              <h2 className="text-xl font-semibold mb-2">Analyzing Your Interview</h2>
              <p className="text-muted-foreground text-center max-w-md">
                Our AI is reviewing your responses and generating personalized feedback...
              </p>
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
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between mb-8"
          >
            <div>
              <Link href="/dashboard" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-2">
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back to Dashboard
              </Link>
              <h1 className="text-3xl font-bold">Interview Feedback</h1>
              <p className="text-muted-foreground">
                {interviewTypeLabels[feedback.interviewType]} • {formatDuration(feedback.duration)}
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

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-8 p-6 rounded-2xl border border-border/50 bg-gradient-to-br from-card to-surface"
          >
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="relative">
                <svg className="w-32 h-32 transform -rotate-90">
                  <circle
                    cx="64"
                    cy="64"
                    r="56"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="none"
                    className="text-surface-elevated"
                  />
                  <motion.circle
                    cx="64"
                    cy="64"
                    r="56"
                    stroke="url(#gradient)"
                    strokeWidth="8"
                    fill="none"
                    strokeLinecap="round"
                    initial={{ strokeDasharray: "0 352" }}
                    animate={{ strokeDasharray: `${(feedback.overallScore / 100) * 352} 352` }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                  />
                  <defs>
                    <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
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
                <p className="text-muted-foreground mb-4">
                  You answered {feedback.questionsAnswered} out of {feedback.totalQuestions} questions.
                  {feedback.overallScore >= 70
                    ? " Your responses showed strong communication skills."
                    : " Focus on structuring your answers better."}
                </p>
                <div className="flex flex-wrap gap-4 justify-center md:justify-start">
                  <div className="flex items-center gap-2 text-sm">
                    <Target className="h-4 w-4 text-primary" />
                    <span>{feedback.questionsAnswered}/{feedback.totalQuestions} Questions</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-primary" />
                    <span>{formatDuration(feedback.duration)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <MessageSquare className="h-4 w-4 text-primary" />
                    <span>{feedback.interviewType.toUpperCase()}</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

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
              description="Your composure and self-assurance"
              trend={feedback.confidenceScore >= 70 ? "up" : "down"}
              color="#7c3aed"
            />
            <FeedbackCard
              title="Technical"
              score={feedback.technicalScore}
              description="Accuracy and depth of knowledge"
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

          <div className="grid md:grid-cols-3 gap-6 mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="rounded-xl border border-border/50 bg-card p-6"
            >
              <div className="flex items-center gap-2 mb-4">
                <div className="h-8 w-8 rounded-lg bg-green-500/10 flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                </div>
                <h3 className="font-semibold">Strengths</h3>
              </div>
              <ul className="space-y-3">
                {feedback.strengths.map((strength, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm">
                    <div className="h-1.5 w-1.5 rounded-full bg-green-500 mt-2" />
                    <span className="text-muted-foreground">{strength}</span>
                  </li>
                ))}
              </ul>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="rounded-xl border border-border/50 bg-card p-6"
            >
              <div className="flex items-center gap-2 mb-4">
                <div className="h-8 w-8 rounded-lg bg-red-500/10 flex items-center justify-center">
                  <AlertCircle className="h-4 w-4 text-red-500" />
                </div>
                <h3 className="font-semibold">Areas to Improve</h3>
              </div>
              <ul className="space-y-3">
                {feedback.weaknesses.map((weakness, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm">
                    <div className="h-1.5 w-1.5 rounded-full bg-red-500 mt-2" />
                    <span className="text-muted-foreground">{weakness}</span>
                  </li>
                ))}
              </ul>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="rounded-xl border border-border/50 bg-card p-6"
            >
              <div className="flex items-center gap-2 mb-4">
                <div className="h-8 w-8 rounded-lg bg-yellow-500/10 flex items-center justify-center">
                  <Lightbulb className="h-4 w-4 text-yellow-500" />
                </div>
                <h3 className="font-semibold">Suggestions</h3>
              </div>
              <ul className="space-y-3">
                {feedback.suggestions.map((suggestion, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm">
                    <div className="h-1.5 w-1.5 rounded-full bg-yellow-500 mt-2" />
                    <span className="text-muted-foreground">{suggestion}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>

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
              <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 glow-cyber gap-2">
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
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <FeedbackContent />
    </Suspense>
  );
}
