"use client";

import { Navbar } from "@/components/Navbar";
import { AvatarPanel } from "@/components/AvatarPanel";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mic,
  MicOff,
  PhoneOff,
  MessageSquare,
  Clock,
  ChevronRight,
  AlertCircle,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

// Session ID generated once per page load
function generateSessionId() {
  return `session_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

// Minimal types for Web Speech API (not in all TS libs)
interface ISpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: ((event: ISpeechRecognitionEvent) => void) | null;
  onerror: ((event: ISpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}
interface ISpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}
interface ISpeechRecognitionErrorEvent {
  error: string;
}
declare global {
  interface Window {
    SpeechRecognition?: new () => ISpeechRecognition;
    webkitSpeechRecognition?: new () => ISpeechRecognition;
  }
}

interface TranscriptEntry {
  role: "interviewer" | "candidate";
  text: string;
  timestamp: number;
}

interface FillerStats {
  count: number;
  words: string[];
}

interface AnalysisResult {
  wordCount: number;
  fillerWords: FillerStats;
  length: "too_short" | "good" | "too_long";
}

function InterviewContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const interviewType = searchParams.get("type") || "hr";

  // Interview state
  const [status, setStatus] = useState<"idle" | "listening" | "speaking" | "processing">("idle");
  const [isInterviewStarted, setIsInterviewStarted] = useState(false);
  const [isInterviewEnded, setIsInterviewEnded] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState("");
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(7);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [elapsedTime, setElapsedTime] = useState(0);

  // Voice input state
  const [isMicOn, setIsMicOn] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [lastAnalysis, setLastAnalysis] = useState<AnalysisResult | null>(null);
  const [speechSupported, setSpeechSupported] = useState(true);

  // Camera state
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraAnalysis, setCameraAnalysis] = useState<{
    facePresent: boolean;
    eyeContact: boolean;
    expression: string;
  } | null>(null);

  const sessionIdRef = useRef<string>(generateSessionId());
  const recognitionRef = useRef<ISpeechRecognition | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLVideoElement>(null);

  const interviewTypeLabels: Record<string, string> = {
    hr: "HR Interview",
    technical: "Technical Interview",
    "data-analyst": "Data Analyst Interview",
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Auto-scroll transcript
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcript, liveTranscript]);

  // Timer
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isInterviewStarted && !isInterviewEnded) {
      interval = setInterval(() => setElapsedTime((t) => t + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isInterviewStarted, isInterviewEnded]);

  // Init webcam
  useEffect(() => {
    let stream: MediaStream | null = null;

    async function initCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        setCameraStream(stream);
        if (cameraRef.current) {
          cameraRef.current.srcObject = stream;
        }
      } catch {
        // Camera permission denied — non-blocking
      }
    }

    initCamera();

    return () => {
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Attach stream to video element when both are ready
  useEffect(() => {
    if (cameraRef.current && cameraStream) {
      cameraRef.current.srcObject = cameraStream;
    }
  }, [cameraStream]);

  // Lightweight camera analysis every 3 seconds while interview is active
  useEffect(() => {
    if (!isInterviewStarted || isInterviewEnded || !cameraStream) return;

    const interval = setInterval(() => {
      // Use MediaStreamTrack enabled state as a face presence heuristic
      const videoTrack = cameraStream.getVideoTracks()[0];
      const facePresent = videoTrack?.enabled && videoTrack?.readyState === "live";

      setCameraAnalysis({
        facePresent: !!facePresent,
        eyeContact: !!facePresent, // Approximate — real analysis would use face-api.js
        expression: facePresent ? "neutral" : "absent",
      });
    }, 3000);

    return () => clearInterval(interval);
  }, [isInterviewStarted, isInterviewEnded, cameraStream]);

  // Check speech recognition support
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) setSpeechSupported(false);
    }
  }, []);

  // Start the interview via API
  const startInterview = useCallback(async () => {
    try {
      setStatus("processing");
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start",
          sessionId: sessionIdRef.current,
          interviewType,
        }),
      });
      const data = await res.json();

      setCurrentQuestion(data.question);
      setCurrentQuestionIndex(0);
      setTotalQuestions(data.totalQuestions);
      setTranscript([{ role: "interviewer", text: data.question, timestamp: Date.now() }]);
      setIsInterviewStarted(true);
      setStatus("speaking");

      setTimeout(() => {
        setStatus("idle");
        toast.info("Click the microphone to answer");
      }, 2500);
    } catch {
      setStatus("idle");
      toast.error("Failed to start interview. Please try again.");
    }
  }, [interviewType]);

  // Submit answer and get next question
  const submitAnswer = useCallback(
    async (answerText: string) => {
      if (!answerText.trim()) {
        toast.warning("No answer detected. Please try again.");
        setStatus("idle");
        return;
      }

      setStatus("processing");

      // Append candidate answer to transcript
      setTranscript((prev) => [
        ...prev,
        { role: "candidate", text: answerText, timestamp: Date.now() },
      ]);

      try {
        const res = await fetch("/api/interview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "answer",
            sessionId: sessionIdRef.current,
            interviewType,
            userAnswer: answerText,
            questionIndex: currentQuestionIndex,
          }),
        });
        const data = await res.json();

        if (data.analysis) setLastAnalysis(data.analysis);

        if (data.isLastQuestion) {
          // Show final question then end
          setCurrentQuestion(data.question);
          setCurrentQuestionIndex(data.questionIndex);
          setStatus("speaking");
          setTranscript((prev) => [
            ...prev,
            { role: "interviewer", text: data.question, timestamp: Date.now() },
          ]);
          setTimeout(() => endInterview(), 5000);
        } else {
          setCurrentQuestion(data.question);
          setCurrentQuestionIndex(data.questionIndex);
          setStatus("speaking");
          setTranscript((prev) => [
            ...prev,
            { role: "interviewer", text: data.question, timestamp: Date.now() },
          ]);
          setTimeout(() => setStatus("idle"), 2500);
        }
      } catch {
        setStatus("idle");
        toast.error("Failed to process answer. Please try again.");
      }
    },
    [currentQuestionIndex, interviewType]
  );

  // End interview — fetch feedback from API and store in localStorage
  const endInterview = useCallback(async () => {
    if (isInterviewEnded) return;
    setIsInterviewEnded(true);
    setStatus("idle");
    setIsMicOn(false);
    stopRecognition();

    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "end",
          sessionId: sessionIdRef.current,
          interviewType,
        }),
      });
      const data = await res.json();

      const interviewData = {
        type: interviewType,
        duration: elapsedTime,
        transcript: data.feedback?.transcript || transcript,
        questionsAnswered: data.feedback?.questionsAnswered || currentQuestionIndex + 1,
        totalQuestions,
        feedback: data.feedback,
        timestamp: new Date().toISOString(),
      };

      localStorage.setItem("lastInterview", JSON.stringify(interviewData));

      const storedStats = localStorage.getItem("interviewStats");
      const stats = storedStats
        ? JSON.parse(storedStats)
        : { completed: 0, hours: 0, avgScore: 0, bestScore: 0 };
      stats.completed += 1;
      stats.hours = Math.round(((stats.hours * 3600 + elapsedTime) / 3600) * 10) / 10;
      const newScore = data.feedback?.overallScore || 0;
      stats.avgScore = stats.avgScore === 0 ? newScore : Math.round((stats.avgScore + newScore) / 2);
      if (newScore > stats.bestScore) stats.bestScore = newScore;
      localStorage.setItem("interviewStats", JSON.stringify(stats));
    } catch {
      // Save minimal data even if API fails
      localStorage.setItem(
        "lastInterview",
        JSON.stringify({
          type: interviewType,
          duration: elapsedTime,
          transcript,
          questionsAnswered: currentQuestionIndex + 1,
          totalQuestions,
          timestamp: new Date().toISOString(),
        })
      );
    }

    toast.success("Interview completed! Generating your feedback...");
    setTimeout(() => router.push("/feedback?new=true"), 2000);
  }, [isInterviewEnded, interviewType, elapsedTime, transcript, currentQuestionIndex, totalQuestions, router]);

  // --- Speech Recognition helpers ---
  function stopRecognition() {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch { /* ignore */ }
      recognitionRef.current = null;
    }
  }

  const toggleMic = useCallback(() => {
    if (!isInterviewStarted) {
      startInterview();
      return;
    }

    if (isMicOn) {
      // Stop recording and submit
      setIsMicOn(false);
      const capturedText = liveTranscript;
      setLiveTranscript("");
      stopRecognition();
      submitAnswer(capturedText);
    } else {
      // Start recording
      if (!speechSupported) {
        toast.error("Speech recognition not supported in this browser. Try Chrome or Edge.");
        return;
      }

      setIsMicOn(true);
      setStatus("listening");
      setLiveTranscript("");

      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return;

      const recognition = new SR();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      recognition.onresult = (event: ISpeechRecognitionEvent) => {
        let interim = "";
        let final = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const t = event.results[i][0].transcript;
          if (event.results[i].isFinal) final += t + " ";
          else interim += t;
        }
        setLiveTranscript((prev) => {
          const base = prev.replace(/\s*\[.*?\]$/, "");
          return (base + final + (interim ? ` [${interim}]` : "")).trimStart();
        });
      };

      recognition.onerror = (event: ISpeechRecognitionErrorEvent) => {
        if (event.error !== "aborted") {
          toast.error("Microphone error: " + event.error);
          setIsMicOn(false);
          setStatus("idle");
        }
      };

      recognition.onend = () => {
        // Auto-restart if still in listening mode
        if (recognitionRef.current === recognition && isMicOn) {
          try { recognition.start(); } catch { /* already started */ }
        }
      };

      recognitionRef.current = recognition;
      try { recognition.start(); } catch { /* already started */ }
    }
  }, [isInterviewStarted, isMicOn, liveTranscript, speechSupported, startInterview, submitAnswer]);

  // Clean up display text (remove interim brackets)
  const cleanLiveTranscript = liveTranscript.replace(/\s*\[.*?\]$/, "").trim();
  const interimText = liveTranscript.match(/\[(.*?)\]$/)?.[1] || "";

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="pt-20 pb-8 px-4 h-screen flex flex-col">
        <div className="mx-auto max-w-7xl w-full flex-1 flex flex-col">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between mb-4"
          >
            <div>
              <h1 className="text-2xl font-bold">{interviewTypeLabels[interviewType]}</h1>
              <p className="text-sm text-muted-foreground">
                {isInterviewStarted
                  ? `Question ${currentQuestionIndex + 1} of ${totalQuestions}`
                  : "Ready to begin"}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {/* Camera analysis badge */}
              {cameraAnalysis && isInterviewStarted && (
                <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card border border-border/50 text-xs">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${cameraAnalysis.facePresent ? "bg-green-500" : "bg-red-500"}`}
                  />
                  {cameraAnalysis.facePresent ? "Face detected" : "No face"}
                </div>
              )}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-card border border-border/50">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-mono">{formatTime(elapsedTime)}</span>
              </div>
            </div>
          </motion.div>

          {/* Main grid */}
          <div className="flex-1 grid lg:grid-cols-2 gap-6 min-h-0">
            {/* Left: Avatar + webcam */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="h-full"
            >
              <AvatarPanel
                status={status}
                cameraStream={cameraStream}
                cameraRef={cameraRef}
              />
            </motion.div>

            {/* Right: Question + transcript + controls */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex flex-col h-full"
            >
              <div className="flex-1 rounded-2xl border border-border/50 bg-card p-5 flex flex-col min-h-0">
                <div className="flex items-center gap-2 mb-3">
                  <MessageSquare className="h-5 w-5 text-primary" />
                  <h2 className="font-semibold">
                    {isInterviewStarted ? "Current Question" : "Ready to Start"}
                  </h2>
                </div>

                {/* Question bubble */}
                <div className="p-4 rounded-xl bg-surface border border-primary/20 mb-3 shrink-0">
                  {isInterviewStarted ? (
                    <p className="text-base leading-relaxed">{currentQuestion}</p>
                  ) : (
                    <p className="text-muted-foreground text-sm">
                      Click <strong>Start Interview</strong> to begin. The AI interviewer will ask questions — answer by clicking the microphone button.
                    </p>
                  )}
                </div>

                {/* Transcript scroll area */}
                <div
                  ref={scrollRef}
                  className="flex-1 overflow-y-auto space-y-2 mb-3 pr-1"
                >
                  <AnimatePresence initial={false}>
                    {transcript.slice(-8).map((entry, i) => (
                      <motion.div
                        key={entry.timestamp + i}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`p-3 rounded-lg text-sm ${
                          entry.role === "interviewer"
                            ? "bg-primary/10 border-l-2 border-primary"
                            : "bg-surface-elevated border-l-2 border-accent"
                        }`}
                      >
                        <p className="text-xs text-muted-foreground mb-1 capitalize font-medium">
                          {entry.role === "interviewer" ? "AI Interviewer" : "You"}
                        </p>
                        <p className="leading-relaxed">{entry.text}</p>
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  {/* Live voice transcript */}
                  {isMicOn && (cleanLiveTranscript || interimText) && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="p-3 rounded-lg text-sm bg-surface-elevated border-l-2 border-accent border-dashed"
                    >
                      <p className="text-xs text-muted-foreground mb-1 font-medium">You (speaking…)</p>
                      <p className="leading-relaxed">
                        {cleanLiveTranscript}
                        {interimText && (
                          <span className="text-muted-foreground ml-1 italic">{interimText}</span>
                        )}
                      </p>
                    </motion.div>
                  )}
                </div>

                {/* Filler word hint */}
                {lastAnalysis && lastAnalysis.fillerWords.count > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="flex items-start gap-2 p-2 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-xs text-yellow-400 mb-3"
                  >
                    <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                    <span>
                      Tip: {lastAnalysis.fillerWords.count} filler word
                      {lastAnalysis.fillerWords.count > 1 ? "s" : ""} detected (
                      {lastAnalysis.fillerWords.words.join(", ")}). Try pausing instead.
                    </span>
                  </motion.div>
                )}

                {/* Action controls */}
                <div className="flex items-center gap-3 pt-3 border-t border-border/50 shrink-0">
                  {!isInterviewStarted ? (
                    <Button
                      onClick={startInterview}
                      className="flex-1 h-12 bg-primary text-primary-foreground hover:bg-primary/90 glow-cyber"
                      disabled={status === "processing"}
                    >
                      {status === "processing" ? (
                        <span className="flex items-center gap-2">
                          <span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          Connecting…
                        </span>
                      ) : (
                        <>
                          Start Interview
                          <ChevronRight className="ml-2 h-5 w-5" />
                        </>
                      )}
                    </Button>
                  ) : (
                    <>
                      <Button
                        onClick={toggleMic}
                        variant={isMicOn ? "destructive" : "default"}
                        size="lg"
                        className={`flex-1 h-12 transition-all ${
                          isMicOn
                            ? "bg-red-500 hover:bg-red-600 animate-pulse"
                            : "bg-primary text-primary-foreground hover:bg-primary/90"
                        }`}
                        disabled={
                          status === "processing" ||
                          status === "speaking" ||
                          isInterviewEnded
                        }
                      >
                        {isMicOn ? (
                          <>
                            <MicOff className="mr-2 h-5 w-5" />
                            Stop Recording
                          </>
                        ) : (
                          <>
                            <Mic className="mr-2 h-5 w-5" />
                            {status === "processing" ? "Processing…" : "Start Answering"}
                          </>
                        )}
                      </Button>
                      <Button
                        onClick={endInterview}
                        variant="outline"
                        size="lg"
                        className="h-12 px-5 border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                        disabled={isInterviewEnded}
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

          {/* Progress dots */}
          {isInterviewStarted && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="mt-4 flex items-center justify-center gap-2"
            >
              {Array.from({ length: totalQuestions }).map((_, index) => (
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
          )}
        </div>
      </main>
    </div>
  );
}

export default function InterviewPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <InterviewContent />
    </Suspense>
  );
}
