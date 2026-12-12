import type { IInterviewDocument, IQuestionSubdoc } from "@/models/Interview";
import type {
  CompanyTrack,
  DifficultyLevel,
  IInterviewReport,
  InterviewMode,
  SessionQuestionCount,
} from "@/types/interview";

export const INTERVIEW_MODES: {
  value: InterviewMode;
  label: string;
  summary: string;
}[] = [
  {
    value: "Technical",
    label: "Technical Interview",
    summary: "Core concepts, architecture, and practical stack questions",
  },
  {
    value: "System Design",
    label: "System Design",
    summary: "Scalability, databases, caching, and API design trade-offs",
  },
  {
    value: "DSA",
    label: "DSA & Coding",
    summary: "Algorithms, data structures, code editor & complexity analysis",
  },
  {
    value: "Behavioral",
    label: "Behavioral (STAR)",
    summary: "Situation-Task-Action-Result leadership & ownership scenarios",
  },
  {
    value: "HR",
    label: "HR Interview",
    summary: "Culture fit, strengths, career goals, and communication",
  },
];

export const DIFFICULTY_LEVELS: DifficultyLevel[] = [
  "Beginner",
  "Intermediate",
  "Senior",
];

export const COMPANY_TRACKS: { value: CompanyTrack; summary: string }[] = [
  { value: "General", summary: "Balanced industry questions" },
  { value: "FAANG / Big Tech", summary: "Scale, edge cases & deep principles" },
  { value: "Startup", summary: "Product shipping, ownership & speed" },
  { value: "Service MNC", summary: "Core CS fundamentals & clarity" },
];

export const SESSION_LENGTH_OPTIONS: {
  count: SessionQuestionCount;
  credits: number;
  label: string;
}[] = [
  { count: 3, credits: 30, label: "Quick (3 Qs)" },
  { count: 5, credits: 50, label: "Standard (5 Qs)" },
  { count: 7, credits: 70, label: "Deep Dive (7 Qs)" },
];

export function sanitizeInterviewMode(raw?: string): InterviewMode {
  const match = INTERVIEW_MODES.find((m) => m.value === raw);
  return match ? match.value : "Technical";
}

export function sanitizeDifficultyLevel(raw?: string): DifficultyLevel {
  if (raw === "Beginner" || raw === "Senior") return raw;
  return "Intermediate";
}

export function sanitizeCompanyTrack(raw?: string): CompanyTrack {
  const match = COMPANY_TRACKS.find((t) => t.value === raw);
  return match ? match.value : "General";
}

export function sanitizeQuestionCount(raw?: number): SessionQuestionCount {
  if (raw === 3 || raw === 7) return raw;
  return 5;
}

export function getSessionCost(questionCount: SessionQuestionCount): number {
  return questionCount * 10;
}

/**
 * Build per-question difficulty tags and time limits scaled to interview level.
 */
export function buildQuestionSchedule(
  count: SessionQuestionCount,
  level: DifficultyLevel
): { difficulty: "easy" | "medium" | "hard"; timeLimit: number }[] {
  const tagsByCount: Record<
    SessionQuestionCount,
    ("easy" | "medium" | "hard")[]
  > = {
    3: ["easy", "medium", "hard"],
    5: ["easy", "easy", "medium", "medium", "hard"],
    7: ["easy", "easy", "medium", "medium", "medium", "hard", "hard"],
  };

  const baseTimes: Record<"easy" | "medium" | "hard", number> =
    level === "Beginner"
      ? { easy: 60, medium: 75, hard: 90 }
      : level === "Senior"
        ? { easy: 75, medium: 105, hard: 150 }
        : { easy: 60, medium: 90, hard: 120 };

  return tagsByCount[count].map((tag) => ({
    difficulty: tag,
    timeLimit: baseTimes[tag],
  }));
}

export interface InterviewAverages {
  finalScore: number;
  confidence: number;
  communication: number;
  correctness: number;
  avgWpm: number;
  totalFillers: number;
}

export function calculateInterviewAverages(
  questions: IQuestionSubdoc[]
): InterviewAverages {
  const totalQuestions = questions.length;
  if (!totalQuestions) {
    return {
      finalScore: 0,
      confidence: 0,
      communication: 0,
      correctness: 0,
      avgWpm: 0,
      totalFillers: 0,
    };
  }

  let totalScore = 0;
  let totalConfidence = 0;
  let totalCommunication = 0;
  let totalCorrectness = 0;
  let wpmSum = 0;
  let wpmCount = 0;
  let totalFillers = 0;

  for (const q of questions) {
    totalScore += q.score || 0;
    totalConfidence += q.confidence || 0;
    totalCommunication += q.communication || 0;
    totalCorrectness += q.correctness || 0;
    totalFillers += q.fillerCount || 0;
    if (typeof q.wpm === "number" && q.wpm > 0) {
      wpmSum += q.wpm;
      wpmCount += 1;
    }
  }

  return {
    finalScore: Number((totalScore / totalQuestions).toFixed(1)),
    confidence: Number((totalConfidence / totalQuestions).toFixed(1)),
    communication: Number((totalCommunication / totalQuestions).toFixed(1)),
    correctness: Number((totalCorrectness / totalQuestions).toFixed(1)),
    avgWpm: wpmCount > 0 ? Math.round(wpmSum / wpmCount) : 0,
    totalFillers,
  };
}

export function formatReportResponse(
  interview: IInterviewDocument,
  options: { includeShareMeta?: boolean } = {}
): IInterviewReport {
  const averages = calculateInterviewAverages(interview.questions);
  const storedScore =
    typeof interview.finalScore === "number" && interview.finalScore > 0
      ? Number(interview.finalScore.toFixed(1))
      : averages.finalScore;

  return {
    ...(options.includeShareMeta !== false
      ? {
          interviewId: interview._id.toString(),
          shareToken: interview.shareToken || undefined,
          isPublic: Boolean(interview.isPublic),
        }
      : {}),
    role: interview.role,
    experience: interview.experience,
    mode: interview.mode,
    difficulty: interview.difficulty || "Intermediate",
    companyTrack: interview.companyTrack || "General",
    domain: interview.domain || undefined,
    finalScore: storedScore,
    confidence: averages.confidence,
    communication: averages.communication,
    correctness: averages.correctness,
    avgWpm: averages.avgWpm,
    totalFillers: averages.totalFillers,
    questionWiseScore: interview.questions.map((q) => ({
      question: q.question,
      difficulty: q.difficulty,
      topicTag: q.topicTag || "",
      resumeAnchor: q.resumeAnchor || "",
      timeLimit: q.timeLimit,
      isFollowUp: Boolean(q.isFollowUp),
      answer: q.answer || "",
      codeSnippet: q.codeSnippet || "",
      codeLanguage: q.codeLanguage || "",
      feedback: q.feedback || "",
      idealAnswer: q.idealAnswer || "",
      timeTaken: q.timeTaken || 0,
      wpm: q.wpm || 0,
      fillerCount: q.fillerCount || 0,
      score: q.score || 0,
      confidence: q.confidence || 0,
      communication: q.communication || 0,
      correctness: q.correctness || 0,
    })),
  };
}
