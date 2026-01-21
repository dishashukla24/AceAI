import { NextRequest, NextResponse } from "next/server";

interface FeedbackData {
  id: string;
  sessionId: string;
  userId: string;
  overallScore: number;
  communicationScore: number;
  confidenceScore: number;
  technicalScore: number;
  clarityScore: number;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  transcript: Array<{ role: string; text: string; timestamp: string }>;
  createdAt: string;
}

const feedbackStore: Map<string, FeedbackData> = new Map();

export async function GET(request: NextRequest) {
  const userId = request.nextUrl.searchParams.get("userId");
  const sessionId = request.nextUrl.searchParams.get("sessionId");

  if (sessionId) {
    const feedback = Array.from(feedbackStore.values()).find(
      (f) => f.sessionId === sessionId
    );
    if (!feedback) {
      return NextResponse.json(
        { error: "Feedback not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ feedback });
  }

  if (userId) {
    const userFeedback = Array.from(feedbackStore.values())
      .filter((f) => f.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return NextResponse.json({ feedback: userFeedback });
  }

  return NextResponse.json(
    { error: "User ID or Session ID is required" },
    { status: 400 }
  );
}

export async function POST(request: NextRequest) {
  try {
    const { sessionId, userId, transcript, interviewType } = await request.json();

    if (!sessionId || !userId) {
      return NextResponse.json(
        { error: "Session ID and User ID are required" },
        { status: 400 }
      );
    }

    const baseScore = 65 + Math.floor(Math.random() * 25);

    const feedback: FeedbackData = {
      id: `feedback_${Date.now()}`,
      sessionId,
      userId,
      overallScore: baseScore,
      communicationScore: Math.min(100, Math.max(0, baseScore + Math.floor(Math.random() * 10) - 5)),
      confidenceScore: Math.min(100, Math.max(0, baseScore + Math.floor(Math.random() * 15) - 7)),
      technicalScore: Math.min(100, Math.max(0, baseScore + Math.floor(Math.random() * 12) - 6)),
      clarityScore: Math.min(100, Math.max(0, baseScore + Math.floor(Math.random() * 10) - 3)),
      strengths: generateStrengths(interviewType),
      weaknesses: generateWeaknesses(interviewType),
      suggestions: generateSuggestions(interviewType),
      transcript: transcript || [],
      createdAt: new Date().toISOString(),
    };

    feedbackStore.set(feedback.id, feedback);

    return NextResponse.json({ feedback });
  } catch {
    return NextResponse.json(
      { error: "Invalid request" },
      { status: 400 }
    );
  }
}

function generateStrengths(type: string): string[] {
  const commonStrengths = [
    "Clear and articulate communication",
    "Good eye contact and body language",
    "Well-structured responses",
    "Demonstrated enthusiasm for the role",
    "Provided relevant examples from experience",
  ];

  const typeStrengths: Record<string, string[]> = {
    hr: [
      "Strong interpersonal skills",
      "Good understanding of team dynamics",
      "Positive attitude throughout",
    ],
    technical: [
      "Solid understanding of core concepts",
      "Logical problem-solving approach",
      "Good knowledge of best practices",
    ],
    "data-analyst": [
      "Strong analytical thinking",
      "Good grasp of data concepts",
      "Clear explanation of methodology",
    ],
  };

  const specificStrengths = typeStrengths[type] || typeStrengths.hr;
  const combined = [...commonStrengths, ...specificStrengths];

  return combined.sort(() => Math.random() - 0.5).slice(0, 3);
}

function generateWeaknesses(type: string): string[] {
  const commonWeaknesses = [
    "Could provide more specific examples",
    "Some responses were brief",
    "Room for improvement in time management",
  ];

  const typeWeaknesses: Record<string, string[]> = {
    hr: [
      "Could elaborate more on conflict resolution strategies",
      "Consider discussing leadership experiences in more detail",
    ],
    technical: [
      "Could dive deeper into implementation details",
      "Consider edge cases more thoroughly",
    ],
    "data-analyst": [
      "Could provide more quantitative examples",
      "Consider discussing data quality considerations",
    ],
  };

  const specificWeaknesses = typeWeaknesses[type] || typeWeaknesses.hr;
  const combined = [...commonWeaknesses, ...specificWeaknesses];

  return combined.sort(() => Math.random() - 0.5).slice(0, 2);
}

function generateSuggestions(type: string): string[] {
  const commonSuggestions = [
    "Practice the STAR method for behavioral questions",
    "Prepare 2-3 thoughtful questions for the interviewer",
    "Research the company's recent news and initiatives",
    "Practice maintaining consistent eye contact",
    "Take a brief pause before answering complex questions",
  ];

  const typeSuggestions: Record<string, string[]> = {
    hr: [
      "Prepare examples of teamwork and leadership",
      "Practice discussing your career goals clearly",
    ],
    technical: [
      "Review system design fundamentals",
      "Practice explaining technical concepts simply",
    ],
    "data-analyst": [
      "Prepare case studies from your experience",
      "Practice explaining statistical concepts to non-technical audiences",
    ],
  };

  const specificSuggestions = typeSuggestions[type] || typeSuggestions.hr;
  const combined = [...commonSuggestions, ...specificSuggestions];

  return combined.sort(() => Math.random() - 0.5).slice(0, 4);
}
