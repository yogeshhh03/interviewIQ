import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import Interview from "@/models/Interview";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const userId = await getAuthUserId();
    if (!userId) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { interviewId, enable } = (await req.json()) as {
      interviewId?: string;
      enable?: boolean;
    };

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
        { message: "Interview not found" },
        { status: 404 }
      );
    }

    const shouldEnable = typeof enable === "boolean" ? enable : true;
    if (shouldEnable && !interview.shareToken) {
      interview.shareToken = crypto.randomBytes(12).toString("hex");
    }
    interview.isPublic = shouldEnable;
    await interview.save();

    return NextResponse.json(
      {
        isPublic: Boolean(interview.isPublic),
        shareToken: interview.shareToken || "",
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      { message: `Failed to update share settings: ${error}` },
      { status: 500 }
    );
  }
}
