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
      .select("role experience mode finalScore status createdAt");

    return NextResponse.json(interviews, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { message: `Failed to find user interviews: ${error}` },
      { status: 500 }
    );
  }
}
