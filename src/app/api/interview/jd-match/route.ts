import { NextRequest, NextResponse } from "next/server";
import { getAuthUserId } from "@/lib/auth";
import { computeJdMatchWithAi } from "@/lib/resumeAi";

export const runtime = "nodejs";
export const maxDuration = 30;

interface JdMatchBody {
  role?: string;
  skills?: string[];
  resumeText?: string;
  jobDescription?: string;
}

export async function POST(req: NextRequest) {
  try {
    const userId = await getAuthUserId();
    if (!userId) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as JdMatchBody;
    const jobDescription = body.jobDescription?.trim() || "";
    const skills = Array.isArray(body.skills) ? body.skills : [];
    const resumeText = body.resumeText?.trim() || "";
    const role = body.role?.trim() || "";

    if (jobDescription.length < 20) {
      return NextResponse.json(
        { message: "Please paste at least a short job description (20+ chars)." },
        { status: 400 }
      );
    }

    if (!resumeText && skills.length === 0 && !role) {
      return NextResponse.json(
        {
          message:
            "Upload a resume or enter your role/skills first to check JD match.",
        },
        { status: 400 }
      );
    }

    const result = await computeJdMatchWithAi({
      role,
      skills,
      resumeText,
      jobDescription,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("JD match error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to compare resume with job description.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
