import { NextRequest, NextResponse } from "next/server";

// In-memory conversation store keyed by sessionId
const conversationStore: Map<string, Array<{ role: string; text: string }>> = new Map();

const FILLER_WORDS = ["um", "uh", "like", "you know", "basically", "literally", "actually", "so", "right", "okay"];

// Structured question banks per interview type
const questionBanks: Record<string, string[]> = {
  hr: [
    "Tell me about yourself and your background.",
    "Why are you interested in this role?",
    "Describe a challenging situation you faced and how you resolved it.",
    "What are your greatest strengths and how do they apply here?",
    "Where do you see yourself professionally in three to five years?",
    "Tell me about a time you worked in a difficult team dynamic.",
    "How do you handle pressure and tight deadlines?",
  ],
  technical: [
    "Walk me through your most technically challenging project.",
    "Explain the difference between stack and heap memory.",
    "How would you design a scalable URL shortening service?",
    "What is the time and space complexity of a binary search algorithm?",
    "Explain REST versus GraphQL and when you would choose each.",
    "How do you approach debugging a production issue you cannot reproduce locally?",
    "Describe your experience with CI/CD pipelines and deployment strategies.",
  ],
  "data-analyst": [
    "Walk me through how you approach a new data analysis project.",
    "Explain the difference between correlation and causation with an example.",
    "How would you handle missing or inconsistent data in a large dataset?",
    "Describe a time when your analysis directly influenced a business decision.",
    "What is the difference between supervised and unsupervised learning?",
    "How do you communicate complex data insights to a non-technical audience?",
    "What metrics would you track for an e-commerce checkout funnel?",
  ],
};

function detectFillerWords(text: string): { count: number; words: string[] } {
  const lower = text.toLowerCase();
  const detected: string[] = [];
  let count = 0;
  for (const word of FILLER_WORDS) {
    const regex = new RegExp(`\\b${word}\\b`, "gi");
    const matches = lower.match(regex);
    if (matches) {
      count += matches.length;
      if (!detected.includes(word)) detected.push(word);
    }
  }
  return { count, words: detected };
}

function scoreResponse(text: string): {
  length: "too_short" | "good" | "too_long";
  fillerWords: { count: number; words: string[] };
  wordCount: number;
} {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const length = wordCount < 20 ? "too_short" : wordCount > 250 ? "too_long" : "good";
  return { length, fillerWords: detectFillerWords(text), wordCount };
}

function generateFollowUp(
  interviewType: string,
  lastAnswer: string,
  questionIndex: number,
  questions: string[]
): { question: string; isFollowUp: boolean } {
  const analysis = scoreResponse(lastAnswer);
  const lower = lastAnswer.toLowerCase();

  // Generate contextual follow-up if answer is short or vague
  if (analysis.length === "too_short" && lastAnswer.trim().length > 0) {
    return {
      question: "That's a good start. Could you expand on that with a specific example from your experience?",
      isFollowUp: true,
    };
  }

  // Keyword-based follow-ups
  if (lower.includes("team") && !lower.includes("conflict")) {
    return {
      question: "You mentioned working with a team. How do you handle disagreements or differing opinions within the team?",
      isFollowUp: true,
    };
  }
  if (lower.includes("challenge") || lower.includes("difficult")) {
    return {
      question: "Interesting. What was the most important lesson you took away from that experience?",
      isFollowUp: true,
    };
  }
  if (lower.includes("project") || lower.includes("built") || lower.includes("developed")) {
    return {
      question: "That sounds like meaningful work. What would you do differently if you were starting that project again today?",
      isFollowUp: true,
    };
  }

  // Move to next question
  const nextIndex = questionIndex + 1;
  if (nextIndex < questions.length) {
    return { question: questions[nextIndex], isFollowUp: false };
  }

  return {
    question: "We've covered a lot of ground. Is there anything else about your background or skills you'd like to highlight?",
    isFollowUp: false,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, sessionId, interviewType, userAnswer, questionIndex } = body;

    if (!sessionId) {
      return NextResponse.json({ error: "sessionId is required" }, { status: 400 });
    }

    // Start interview — return the first question
    if (action === "start") {
      const type = interviewType || "hr";
      const questions = questionBanks[type] || questionBanks.hr;
      const firstQuestion = questions[0];

      conversationStore.set(sessionId, [
        { role: "interviewer", text: firstQuestion },
      ]);

      return NextResponse.json({
        question: firstQuestion,
        questionIndex: 0,
        totalQuestions: questions.length,
        isFollowUp: false,
      });
    }

    // Process user answer — return next question or follow-up
    if (action === "answer") {
      const type = interviewType || "hr";
      const questions = questionBanks[type] || questionBanks.hr;
      const transcript = conversationStore.get(sessionId) || [];
      const answer = userAnswer || "";
      const currentIndex = typeof questionIndex === "number" ? questionIndex : 0;

      // Append candidate response to transcript
      transcript.push({ role: "candidate", text: answer });

      const analysis = scoreResponse(answer);
      const { question: nextQuestion, isFollowUp } = generateFollowUp(
        type,
        answer,
        currentIndex,
        questions
      );

      // Determine new question index
      const newIndex = isFollowUp ? currentIndex : Math.min(currentIndex + 1, questions.length - 1);
      const isLastQuestion = !isFollowUp && newIndex >= questions.length - 1 && currentIndex >= questions.length - 2;

      // Append interviewer question
      transcript.push({ role: "interviewer", text: nextQuestion });
      conversationStore.set(sessionId, transcript);

      return NextResponse.json({
        question: nextQuestion,
        questionIndex: newIndex,
        totalQuestions: questions.length,
        isFollowUp,
        isLastQuestion,
        analysis: {
          wordCount: analysis.wordCount,
          fillerWords: analysis.fillerWords,
          length: analysis.length,
        },
      });
    }

    // End interview — analyze full transcript and produce structured feedback
    if (action === "end") {
      const transcript = conversationStore.get(sessionId) || [];
      const type = interviewType || "hr";

      // Aggregate filler word stats from all candidate answers
      const candidateAnswers = transcript.filter((t) => t.role === "candidate");
      let totalFillerCount = 0;
      const allFillerWords: Set<string> = new Set();
      let totalWords = 0;

      for (const entry of candidateAnswers) {
        const analysis = scoreResponse(entry.text);
        totalFillerCount += analysis.fillerWords.count;
        analysis.fillerWords.words.forEach((w) => allFillerWords.add(w));
        totalWords += analysis.wordCount;
      }

      const avgWordsPerAnswer = candidateAnswers.length > 0 ? Math.round(totalWords / candidateAnswers.length) : 0;
      const fillerRatio = totalWords > 0 ? totalFillerCount / totalWords : 0;

      // Score heuristics — all deterministic, no random
      const communicationScore = Math.min(100, Math.max(40,
        avgWordsPerAnswer >= 40 && avgWordsPerAnswer <= 150 ? 82 :
        avgWordsPerAnswer < 20 ? 50 : 68
      ));
      const confidenceScore = Math.min(100, Math.max(40,
        fillerRatio < 0.02 ? 85 : fillerRatio < 0.05 ? 70 : 52
      ));
      const technicalScore = Math.min(100, Math.max(40,
        type === "technical" ? (avgWordsPerAnswer > 60 ? 78 : 62) : 75
      ));
      const clarityScore = Math.min(100, Math.max(40,
        candidateAnswers.length >= 5 ? 80 : candidateAnswers.length >= 3 ? 68 : 55
      ));
      const overallScore = Math.round(
        (communicationScore + confidenceScore + technicalScore + clarityScore) / 4
      );

      // Build strengths / weaknesses / suggestions
      const strengths: string[] = [];
      const weaknesses: string[] = [];
      const suggestions: string[] = [];

      if (avgWordsPerAnswer >= 40) strengths.push("Gave well-developed, detailed answers");
      if (fillerRatio < 0.03) strengths.push("Minimal use of filler words — clear and confident speech");
      if (candidateAnswers.length >= 5) strengths.push("Actively engaged throughout the full interview");
      if (communicationScore >= 75) strengths.push("Strong communication clarity and structure");
      if (type === "technical" && technicalScore >= 75) strengths.push("Solid grasp of technical concepts");

      if (avgWordsPerAnswer < 30) weaknesses.push("Answers were too brief — aim for 50–100 words per response");
      if (fillerRatio > 0.04) {
        weaknesses.push(`Frequent filler words detected: "${[...allFillerWords].join('", "')}" — practice pausing instead`);
      }
      if (candidateAnswers.length < 4) weaknesses.push("Limited question coverage — more practice sessions recommended");
      if (avgWordsPerAnswer > 180) weaknesses.push("Some answers were overly long — practice being concise");

      suggestions.push("Use the STAR method (Situation, Task, Action, Result) for behavioral questions");
      suggestions.push("Record yourself answering questions to catch speech habits like filler words");
      if (fillerRatio > 0.03) suggestions.push("Replace filler words with a brief pause — it signals confidence");
      if (type === "technical") suggestions.push("Practice whiteboarding system design problems aloud");
      if (type === "data-analyst") suggestions.push("Prepare 2–3 quantified impact stories from past projects");
      suggestions.push("Research the company culture and recent news before a real interview");

      // Clean up store
      conversationStore.delete(sessionId);

      return NextResponse.json({
        feedback: {
          overallScore,
          communicationScore,
          confidenceScore,
          technicalScore,
          clarityScore,
          strengths: strengths.slice(0, 4),
          weaknesses: weaknesses.slice(0, 3),
          suggestions: suggestions.slice(0, 5),
          fillerWordStats: {
            total: totalFillerCount,
            unique: [...allFillerWords],
            ratio: Math.round(fillerRatio * 100),
          },
          transcript,
          questionsAnswered: candidateAnswers.length,
        },
      });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
}
