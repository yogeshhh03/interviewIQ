import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import Interview from "@/models/Interview";

export const runtime = "nodejs";

export async function GET() {
  try {
    const userId = await getAuthUserId();
    if (!userId) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await connectDb();
    const interviews = await Interview.find({ userId })
      .sort({ createdAt: -1 })
      .select(
        "role experience mode difficulty companyTrack finalScore status questions createdAt"
      );

    const payload = interviews.map((item) => {
      const total = item.questions?.length ?? 0;
      const answered = (item.questions ?? []).filter(
        (q) => Boolean(q.feedback && q.feedback.trim().length > 0)
      ).length;

      return {
        _id: item._id.toString(),
        role: item.role,
        experience: item.experience,
        mode: item.mode,
        difficulty: item.difficulty || "Intermediate",
        companyTrack: item.companyTrack || "General",
        finalScore: item.finalScore || 0,
        status: item.status,
        questionCount: total,
        answeredCount: answered,
        createdAt: item.createdAt,
      };
    });

    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { message: `Failed to find user interviews: ${error}` },
      { status: 500 }
    );
  }
}
