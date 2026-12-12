import { NextRequest, NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { formatReportResponse } from "@/lib/interviewHelpers";
import Interview from "@/models/Interview";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    if (!token || token.length < 8) {
      return NextResponse.json(
        { message: "Invalid share link." },
        { status: 400 }
      );
    }

    await connectDb();
    const interview = await Interview.findOne({
      shareToken: token,
      isPublic: true,
    });

    if (!interview) {
      return NextResponse.json(
        { message: "Shared report not found or no longer public." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      formatReportResponse(interview, { includeShareMeta: false }),
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      { message: `Failed to load shared report: ${error}` },
      { status: 500 }
    );
  }
}
