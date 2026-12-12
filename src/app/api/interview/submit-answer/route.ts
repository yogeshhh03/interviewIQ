import { NextRequest, NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import { askAi, parseAiJson } from "@/lib/openRouter";
import { analyzeSpeechDelivery } from "@/lib/speechAnalytics";
import Interview from "@/models/Interview";

export const runtime = "nodejs";
export const maxDuration = 60;

interface SubmitAnswerBody {
  interviewId?: string;
  questionIndex?: number;
  answer?: string;
  codeSnippet?: string;
  codeLanguage?: string;
  timeTaken?: number;
}

interface AnswerEvaluation {
  confidence: number;
  communication: number;
  correctness: number;
  finalScore: number;
  feedback: string;
  idealAnswer?: string;
  followUpQuestion?: string;
  followUpTopic?: string;
}

export async function POST(req: NextRequest) {
  try {
    const userId = await getAuthUserId();
    if (!userId) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const {
      interviewId,
      questionIndex,
      answer = "",
      codeSnippet = "",
      codeLanguage = "",
      timeTaken = 0,
    } = (await req.json()) as SubmitAnswerBody;

    if (!interviewId || typeof questionIndex !== "number") {
      return NextResponse.json(
        { message: "interviewId and questionIndex are required" },
        { status: 400 }
      );
    }

    await connectDb();
    const interview = await Interview.findById(interviewId);
    if (!interview || interview.userId.toString() !== userId) {
      return NextResponse.json(
        { message: "Interview not found" },
        { status: 404 }
      );
    }

    const question = interview.questions[questionIndex];
    if (!question) {
      return NextResponse.json(
        { message: "Question not found" },
        { status: 404 }
      );
    }

    const safeAnswer = answer.trim();
    const safeCode = codeSnippet.trim();
    const hasContent = Boolean(safeAnswer || safeCode);
    const timedOut =
      typeof timeTaken === "number" && timeTaken > question.timeLimit;
    const delivery = analyzeSpeechDelivery(safeAnswer, timeTaken);

    if (!hasContent) {
      question.score = 0;
      question.feedback = "You did not submit an answer.";
      question.answer = "";
      question.idealAnswer = "";
      question.timeTaken = timeTaken;
      question.wpm = 0;
      question.fillerCount = 0;
      await interview.save();

      return NextResponse.json({
        feedback: question.feedback,
        idealAnswer: "",
        delivery,
      });
    }

    if (timedOut) {
      question.score = 0;
      question.feedback = "Time limit exceeded. Answer not evaluated.";
      question.answer = safeAnswer;
      question.codeSnippet = safeCode || undefined;
      question.codeLanguage = safeCode ? codeLanguage || "javascript" : undefined;
      question.idealAnswer = "";
      question.timeTaken = timeTaken;
      question.wpm = delivery.wpm;
      question.fillerCount = delivery.fillerCount;
      await interview.save();

      return NextResponse.json({
        feedback: question.feedback,
        idealAnswer: "",
        delivery,
      });
    }

    const priorQuestions = interview.questions.slice(0, questionIndex);
    const sessionHistorySummary = priorQuestions
      .map((prev, idx) => {
        const prevAns = prev.answer?.trim()
          ? prev.answer.trim().slice(0, 160)
          : "(skipped/code)";
        return `Q${idx + 1} (${prev.topicTag || "General"} - ${prev.score}/10): "${prev.question}" -> Candidate: "${prevAns}"`;
      })
      .join("\n");

    const coveredTopics = interview.questions
      .map((q) => q.topicTag)
      .filter((t): t is string => Boolean(t))
      .join(", ");

    const nextQuestion = interview.questions[questionIndex + 1];
    const shouldAdaptNext =
      interview.adaptiveFollowUp !== false &&
      Boolean(nextQuestion) &&
      !nextQuestion.feedback &&
      questionIndex % 2 === 0 &&
      (safeAnswer.length >= 20 || safeCode.length >= 20);

    const followUpPrompt = shouldAdaptNext
      ? `
Follow-Up Cross-Question Rules:
- Generate "followUpQuestion": one sharp, natural 16-28 word cross-question probing deeper into a specific claim, architecture decision, edge case, or gap in the candidate's current answer/code above.
- Also provide "followUpTopic": a 2-4 word topic tag.
- Do NOT repeat any topic already covered (${coveredTopics || "none"}).`
      : "";

    const followUpJsonField = shouldAdaptNext
      ? `,
  "followUpQuestion": "natural adaptive cross-question",
  "followUpTopic": "2-4 word topic"`
      : "";

    const codeSection = safeCode
      ? `\n\nCandidate Code (${codeLanguage || "javascript"}):\n${safeCode.slice(0, 4000)}`
      : "";

    const resumeContext =
      interview.resumeText && interview.resumeText !== "None"
        ? interview.resumeText.slice(0, 2200)
        : "";

    const aiResponse = await askAi(
      [
        {
          role: "system",
          content: `
You are an expert interviewer evaluating a candidate's answer for a ${interview.role} (${interview.domain || "General"} domain, ${interview.mode}, ${interview.difficulty || "Intermediate"}, ${interview.companyTrack || "General"}) interview.

Score the answer in these areas (0 to 10):
1. Confidence - clarity, ownership, consistency with prior answers & resume
2. Communication - structure, simplicity, conciseness
3. Correctness - technical/behavioral depth, complexity/code quality (if code provided), accuracy

Calculate:
finalScore = average of confidence, communication, and correctness (rounded to nearest whole number).

Feedback Rules:
- Write natural, specific human feedback in 14 to 24 words.
- Reference concrete points from what they said (or missed), and if code is present, comment briefly on correctness & time/space complexity.

Ideal Answer Rules:
- Provide a concise 2 to 4 sentence model 10/10 answer demonstrating strong structure, concrete metrics/trade-offs, and clarity.
${followUpPrompt}

Return ONLY valid JSON:
{
  "confidence": number,
  "communication": number,
  "correctness": number,
  "finalScore": number,
  "feedback": "specific human feedback",
  "idealAnswer": "concise model answer"${followUpJsonField}
}
`,
        },
        {
          role: "user",
          content: [
            resumeContext ? `Candidate Resume Context:\n${resumeContext}` : "",
            sessionHistorySummary
              ? `Earlier Session Q&A Memory:\n${sessionHistorySummary}`
              : "",
            `Current Question (${question.resumeAnchor || "Interview Question"}): ${question.question}`,
            `Spoken/Written Answer: ${safeAnswer || "(See attached code)"}${codeSection}`,
          ]
            .filter(Boolean)
            .join("\n\n"),
        },
      ],
      { task: "reasoning", jsonMode: true, temperature: 0.35 }
    );

    const parsed = parseAiJson<AnswerEvaluation>(aiResponse);

    question.answer = safeAnswer;
    question.codeSnippet = safeCode || undefined;
    question.codeLanguage = safeCode ? codeLanguage || "javascript" : undefined;
    question.timeTaken = timeTaken;
    question.wpm = delivery.wpm;
    question.fillerCount = delivery.fillerCount;
    question.confidence = Number(parsed.confidence) || 0;
    question.communication = Number(parsed.communication) || 0;
    question.correctness = Number(parsed.correctness) || 0;
    question.score = Number(parsed.finalScore) || 0;
    question.feedback = parsed.feedback || "Good attempt.";
    question.idealAnswer =
      typeof parsed.idealAnswer === "string" ? parsed.idealAnswer.trim() : "";

    let updatedNextQuestion:
      | {
          index: number;
          question: string;
          resumeAnchor: string;
          topicTag: string;
        }
      | undefined;

    if (
      shouldAdaptNext &&
      nextQuestion &&
      typeof parsed.followUpQuestion === "string" &&
      parsed.followUpQuestion.trim().length > 15
    ) {
      const followAnchor = `Follow-Up on Q${questionIndex + 1}`;
      const followTopic =
        typeof parsed.followUpTopic === "string" && parsed.followUpTopic.trim()
          ? parsed.followUpTopic.trim()
          : nextQuestion.topicTag || "Deep Dive";

      nextQuestion.question = parsed.followUpQuestion
        .replace(/^\d+[.)]\s*/, "")
        .trim();
      nextQuestion.isFollowUp = true;
      nextQuestion.resumeAnchor = followAnchor;
      nextQuestion.topicTag = followTopic;

      updatedNextQuestion = {
        index: questionIndex + 1,
        question: nextQuestion.question,
        resumeAnchor: followAnchor,
        topicTag: followTopic,
      };
    }

    await interview.save();

    return NextResponse.json(
      {
        feedback: question.feedback,
        idealAnswer: question.idealAnswer,
        delivery,
        updatedNextQuestion,
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      { message: `Failed to submit answer: ${error}` },
      { status: 500 }
    );
  }
}
