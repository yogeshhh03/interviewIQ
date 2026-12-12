import { NextRequest, NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import {
  calculateInterviewAverages,
  formatReportResponse,
} from "@/lib/interviewHelpers";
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

    return NextResponse.json(formatReportResponse(interview), { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { message: `Failed to finish Interview: ${error}` },
      { status: 500 }
    );
  }
}
