import { NextRequest, NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import { askAi } from "@/lib/openRouter";
import Interview from "@/models/Interview";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const userId = await getAuthUserId();
    if (!userId) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { interviewId, questionIndex } = (await req.json()) as {
      interviewId?: string;
      questionIndex?: number;
    };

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

    const resumeContext =
      interview.resumeText && interview.resumeText !== "None"
        ? interview.resumeText.slice(0, 1200)
        : "";

    const hint = await askAi(
      [
        {
          role: "system",
          content: `
You are a supportive senior interviewer giving a brief hint during a ${interview.mode} (${interview.domain || "General"}) interview for a ${interview.role} candidate.
Give a 1 to 2 sentence structured nudge (key concept, trade-off, or STAR structure tip) WITHOUT giving away the complete answer.
Plain text only, max 35 words.
`,
        },
        {
          role: "user",
          content: [
            resumeContext ? `Candidate Background:\n${resumeContext}` : "",
            `Question (${question.resumeAnchor || "Topic"}): ${question.question}`,
          ]
            .filter(Boolean)
            .join("\n\n"),
        },
      ],
      { task: "fast", temperature: 0.3 }
    );

    return NextResponse.json({ hint: hint.trim() }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { message: `Failed to generate hint: ${error}` },
      { status: 500 }
    );
  }
}
