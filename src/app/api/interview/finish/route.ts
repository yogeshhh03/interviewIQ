import { NextRequest, NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import { calculateInterviewAverages } from "@/lib/interviewHelpers";
import Interview from "@/models/Interview";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const userId = await getAuthUserId();
    if (!userId) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { interviewId } = (await req.json()) as { interviewId?: string };
    if (!interviewId) {
      return NextResponse.json(
        { message: "interviewId is required" },
        { status: 400 }
      );
    }

    await connectDb();
    const interview = await Interview.findById(interviewId);
    if (!interview || interview.userId.toString() !== userId) {
      return NextResponse.json(
        { message: "Failed to find Interview" },
        { status: 404 }
      );
    }

    const averages = calculateInterviewAverages(interview.questions);
    interview.finalScore = averages.finalScore;
    interview.status = "completed";
    await interview.save();

    return NextResponse.json(
      {
        finalScore: Number(averages.finalScore.toFixed(1)),
        confidence: averages.confidence,
        communication: averages.communication,
        correctness: averages.correctness,
        questionWiseScore: interview.questions.map((q) => ({
          question: q.question,
          score: q.score || 0,
          feedback: q.feedback || "",
          confidence: q.confidence || 0,
          communication: q.communication || 0,
          correctness: q.correctness || 0,
        })),
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      { message: `Failed to finish Interview: ${error}` },
      { status: 500 }
    );
  }
}
