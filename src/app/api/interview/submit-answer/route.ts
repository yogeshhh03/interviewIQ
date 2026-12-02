import { NextRequest, NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import { askAi, parseAiJson } from "@/lib/openRouter";
import Interview from "@/models/Interview";

export const runtime = "nodejs";

interface SubmitAnswerBody {
  interviewId?: string;
  questionIndex?: number;
  answer?: string;
  timeTaken?: number;
}

interface AnswerEvaluation {
  confidence: number;
  communication: number;
  correctness: number;
  finalScore: number;
  feedback: string;
}

export async function POST(req: NextRequest) {
  try {
    const userId = await getAuthUserId();
    if (!userId) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { interviewId, questionIndex, answer, timeTaken } =
      (await req.json()) as SubmitAnswerBody;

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

    if (!answer || !answer.trim()) {
      question.score = 0;
      question.feedback = "You did not submit an answer.";
      question.answer = "";
      await interview.save();

      return NextResponse.json({ feedback: question.feedback });
    }

    if (typeof timeTaken === "number" && timeTaken > question.timeLimit) {
      question.score = 0;
      question.feedback = "Time limit exceeded. Answer not evaluated.";
      question.answer = answer;
      await interview.save();

      return NextResponse.json({ feedback: question.feedback });
    }

    const aiResponse = await askAi([
      {
        role: "system",
        content: `
You are a professional human interviewer evaluating a candidate's answer in a real interview.

Evaluate naturally and fairly, like a real person would.

Score the answer in these areas (0 to 10):

1. Confidence - Does the answer sound clear, confident, and well-presented?
2. Communication - Is the language simple, clear, and easy to understand?
3. Correctness - Is the answer accurate, relevant, and complete?

Rules:
- Be realistic and unbiased.
- Do not give random high scores.
- If the answer is weak, score low.
- If the answer is strong and detailed, score high.
- Consider clarity, structure, and relevance.

Calculate:
finalScore = average of confidence, communication, and correctness (rounded to nearest whole number).

Feedback Rules:
- Write natural human feedback.
- 10 to 15 words only.
- Sound like real interview feedback.
- Can suggest improvement if needed.
- Do NOT repeat the question.
- Do NOT explain scoring.
- Keep tone professional and honest.

Return ONLY valid JSON in this format:

{
  "confidence": number,
  "communication": number,
  "correctness": number,
  "finalScore": number,
  "feedback": "short human feedback"
}
`,
      },
      {
        role: "user",
        content: `
Question: ${question.question}
Answer: ${answer}
`,
      },
    ]);

    const parsed = parseAiJson<AnswerEvaluation>(aiResponse);

    question.answer = answer;
    question.confidence = parsed.confidence;
    question.communication = parsed.communication;
    question.correctness = parsed.correctness;
    question.score = parsed.finalScore;
    question.feedback = parsed.feedback;
    await interview.save();

    return NextResponse.json({ feedback: parsed.feedback }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { message: `Failed to submit answer: ${error}` },
      { status: 500 }
    );
  }
}
