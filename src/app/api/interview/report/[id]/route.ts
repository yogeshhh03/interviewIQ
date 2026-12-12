import { NextRequest, NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import { formatReportResponse } from "@/lib/interviewHelpers";
import Interview from "@/models/Interview";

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

    const interview = await Interview.findById(id);
    if (!interview || interview.userId.toString() !== userId) {
      return NextResponse.json(
        { message: "Interview not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(formatReportResponse(interview));
  } catch (error) {
    return NextResponse.json(
      { message: `Failed to find interview report: ${error}` },
      { status: 500 }
    );
  }
}
