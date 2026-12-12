import { NextRequest, NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import Interview from "@/models/Interview";
import User from "@/models/User";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getAuthUserId();
    if (!userId) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    await connectDb();

    const [interview, user] = await Promise.all([
      Interview.findById(id),
      User.findById(userId).select("name credits"),
    ]);

    if (!interview || interview.userId.toString() !== userId) {
      return NextResponse.json(
        { message: "Interview not found" },
        { status: 404 }
      );
    }

    const firstUnansweredIndex = interview.questions.findIndex(
      (q) => !q.feedback || q.feedback.trim() === ""
    );

    const currentQuestionIndex =
      firstUnansweredIndex === -1
        ? Math.max(0, interview.questions.length - 1)
        : firstUnansweredIndex;

    return NextResponse.json({
      interviewId: interview._id.toString(),
      creditsLeft: user?.credits ?? 0,
      userName: user?.name || "Candidate",
      mode: interview.mode,
      difficulty: interview.difficulty || "Intermediate",
      companyTrack: interview.companyTrack || "General",
      domain: interview.domain || "General",
      adaptiveFollowUp: interview.adaptiveFollowUp !== false,
      pastWeakAreasUsed: interview.pastWeakAreasUsed || 0,
      currentQuestionIndex,
      questions: interview.questions,
    });
  } catch (error) {
    return NextResponse.json(
      { message: `Failed to load interview session: ${error}` },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getAuthUserId();
    if (!userId) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    await connectDb();

    const deleted = await Interview.findOneAndDelete({ _id: id, userId });
    if (!deleted) {
      return NextResponse.json(
        { message: "Interview not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { message: `Failed to delete interview: ${error}` },
      { status: 500 }
    );
  }
}
