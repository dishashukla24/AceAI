"use client";

import { Navbar } from "@/components/Navbar";
import { AvatarPanel } from "@/components/AvatarPanel";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { 
  Mic, 
  MicOff, 
  PhoneOff, 
  MessageSquare,
  Clock,
  ChevronRight
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

const interviewQuestions: Record<string, string[]> = {
  hr: [
    "Tell me about yourself and your background.",
    "Why are you interested in this position?",
    "What are your greatest strengths?",
    "Describe a challenging situation and how you handled it.",
    "Where do you see yourself in 5 years?",
    "Why should we hire you?",
    "Do you have any questions for us?",
  ],
  technical: [
    "Explain the difference between stack and heap memory.",
    "What is the time complexity of binary search?",
    "How would you design a URL shortening service?",
    "Explain REST API principles.",
    "What is the difference between SQL and NoSQL databases?",
    "Describe your experience with version control systems.",
    "How do you approach debugging a complex issue?",
  ],
  "data-analyst": [
    "What tools do you use for data analysis?",
    "Explain the difference between correlation and causation.",
    "How would you handle missing data in a dataset?",
    "Describe a data project you worked on.",
    "What is the difference between supervised and unsupervised learning?",
    "How do you present complex data to non-technical stakeholders?",
    "What metrics would you track for an e-commerce website?",
  ],
};

function InterviewContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const interviewType = searchParams.get("type") || "hr";
  
  const [status, setStatus] = useState<"idle" | "listening" | "speaking" | "processing">("idle");
  const [isMicOn, setIsMicOn] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [transcript, setTranscript] = useState<Array<{ role: string; text: string }>>([]);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isInterviewStarted, setIsInterviewStarted] = useState(false);
  const [isInterviewEnded, setIsInterviewEnded] = useState(false);

  const questions = interviewQuestions[interviewType] || interviewQuestions.hr;
  const currentQuestion = questions[currentQuestionIndex];

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const startInterview = useCallback(() => {
    setIsInterviewStarted(true);
    setStatus("speaking");
    setTranscript([{ role: "interviewer", text: currentQuestion }]);
    
    setTimeout(() => {
      setStatus("idle");
      toast.info("Click the microphone to start answering");
    }, 3000);
  }, [currentQuestion]);

  const toggleMic = () => {
    if (!isInterviewStarted) {
      startInterview();
      return;
    }

    if (isMicOn) {
      setIsMicOn(false);
      setStatus("processing");
      
      const mockResponse = "Thank you for your answer. That was a thoughtful response.";
      
      setTimeout(() => {
        setTranscript(prev => [
          ...prev,
          { role: "candidate", text: "[Your spoken response was recorded]" }
        ]);
        
        if (currentQuestionIndex < questions.length - 1) {
          setCurrentQuestionIndex(prev => prev + 1);
          setStatus("speaking");
          
          setTimeout(() => {
            setTranscript(prev => [
              ...prev,
              { role: "interviewer", text: questions[currentQuestionIndex + 1] }
            ]);
            setStatus("idle");
          }, 2000);
        } else {
          endInterview();
        }
      }, 1500);
    } else {
      setIsMicOn(true);
      setStatus("listening");
    }
  };

  const endInterview = useCallback(() => {
    setIsInterviewEnded(true);
    setStatus("idle");
    setIsMicOn(false);
    
    const interviewData = {
      type: interviewType,
      duration: elapsedTime,
      transcript,
      questionsAnswered: currentQuestionIndex + 1,
      totalQuestions: questions.length,
      timestamp: new Date().toISOString(),
    };
    
    localStorage.setItem("lastInterview", JSON.stringify(interviewData));
    
    const storedStats = localStorage.getItem("interviewStats");
    const stats = storedStats ? JSON.parse(storedStats) : { completed: 0, hours: 0, avgScore: 0, bestScore: 0 };
    stats.completed += 1;
    stats.hours = Math.round((stats.hours * 60 + elapsedTime) / 60 * 10) / 10;
    localStorage.setItem("interviewStats", JSON.stringify(stats));

    toast.success("Interview completed! Generating feedback...");
    
    setTimeout(() => {
      router.push("/feedback?new=true");
    }, 2000);
  }, [interviewType, elapsedTime, transcript, currentQuestionIndex, questions.length, router]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isInterviewStarted && !isInterviewEnded) {
      interval = setInterval(() => {
        setElapsedTime(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isInterviewStarted, isInterviewEnded]);

  const interviewTypeLabels: Record<string, string> = {
    hr: "HR Interview",
    technical: "Technical Interview",
    "data-analyst": "Data Analyst Interview",
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      
      <main className="pt-20 pb-8 px-4 h-screen flex flex-col">
        <div className="mx-auto max-w-7xl w-full flex-1 flex flex-col">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between mb-6"
          >
            <div>
              <h1 className="text-2xl font-bold">{interviewTypeLabels[interviewType]}</h1>
              <p className="text-sm text-muted-foreground">
                Question {currentQuestionIndex + 1} of {questions.length}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-card border border-border/50">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-mono">{formatTime(elapsedTime)}</span>
              </div>
            </div>
          </motion.div>

          <div className="flex-1 grid lg:grid-cols-2 gap-6 min-h-0">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="h-full"
            >
              <AvatarPanel status={status} />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex flex-col h-full"
            >
              <div className="flex-1 rounded-2xl border border-border/50 bg-card p-6 flex flex-col">
                <div className="flex items-center gap-2 mb-4">
                  <MessageSquare className="h-5 w-5 text-primary" />
                  <h2 className="font-semibold">Current Question</h2>
                </div>
                
                <div className="flex-1 overflow-y-auto mb-4">
                  <div className="p-4 rounded-xl bg-surface border border-border/50 mb-4">
                    <p className="text-lg leading-relaxed">{currentQuestion}</p>
                  </div>

                  {transcript.length > 0 && (
                    <div className="space-y-3">
                      <p className="text-sm text-muted-foreground font-medium">Conversation History</p>
                      {transcript.slice(-4).map((entry, index) => (
                        <div
                          key={index}
                          className={`p-3 rounded-lg text-sm ${
                            entry.role === "interviewer"
                              ? "bg-primary/10 border-l-2 border-primary"
                              : "bg-surface-elevated border-l-2 border-accent"
                          }`}
                        >
                          <p className="text-xs text-muted-foreground mb-1 capitalize">
                            {entry.role}
                          </p>
                          <p>{entry.text}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-4 pt-4 border-t border-border/50">
                  {!isInterviewStarted ? (
                    <Button
                      onClick={startInterview}
                      className="flex-1 h-12 bg-primary text-primary-foreground hover:bg-primary/90 glow-cyber"
                    >
                      Start Interview
                      <ChevronRight className="ml-2 h-5 w-5" />
                    </Button>
                  ) : (
                    <>
                      <Button
                        onClick={toggleMic}
                        variant={isMicOn ? "destructive" : "default"}
                        size="lg"
                        className={`flex-1 h-12 ${
                          isMicOn
                            ? "bg-red-500 hover:bg-red-600"
                            : "bg-primary text-primary-foreground hover:bg-primary/90"
                        }`}
                        disabled={status === "processing" || status === "speaking"}
                      >
                        {isMicOn ? (
                          <>
                            <MicOff className="mr-2 h-5 w-5" />
                            Stop Recording
                          </>
                        ) : (
                          <>
                            <Mic className="mr-2 h-5 w-5" />
                            Start Answering
                          </>
                        )}
                      </Button>
                      <Button
                        onClick={endInterview}
                        variant="outline"
                        size="lg"
                        className="h-12 px-6 border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                      >
                        <PhoneOff className="mr-2 h-5 w-5" />
                        End
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mt-4 flex items-center justify-center gap-2"
          >
            {questions.map((_, index) => (
              <div
                key={index}
                className={`h-2 rounded-full transition-all ${
                  index === currentQuestionIndex
                    ? "w-8 bg-primary"
                    : index < currentQuestionIndex
                    ? "w-2 bg-primary/50"
                    : "w-2 bg-muted"
                }`}
              />
            ))}
          </motion.div>
        </div>
      </main>
    </div>
  );
}

export default function InterviewPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <InterviewContent />
    </Suspense>
  );
}
