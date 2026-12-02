import { NextRequest, NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import { askAi } from "@/lib/openRouter";
import User from "@/models/User";
import Interview from "@/models/Interview";
import type { InterviewMode } from "@/types/interview";

export const runtime = "nodejs";

interface GenerateQuestionsBody {
  role?: string;
  experience?: string;
  mode?: InterviewMode;
  resumeText?: string;
  projects?: string[];
  skills?: string[];
}

export async function POST(req: NextRequest) {
  try {
    const userId = await getAuthUserId();
    if (!userId) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as GenerateQuestionsBody;
    const role = body.role?.trim();
    const experience = body.experience?.trim();
    const mode = body.mode?.trim() as InterviewMode | undefined;

    if (!role || !experience || !mode) {
      return NextResponse.json(
        { message: "Role, Experience and Mode are required." },
        { status: 400 }
      );
    }

    await connectDb();
    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json({ message: "User not found." }, { status: 404 });
    }

    if (user.credits < 50) {
      return NextResponse.json(
        { message: "Not enough credits. Minimum 50 required." },
        { status: 400 }
      );
    }

    const projectText =
      Array.isArray(body.projects) && body.projects.length
        ? body.projects.join(", ")
        : "None";

    const skillsText =
      Array.isArray(body.skills) && body.skills.length
        ? body.skills.join(", ")
        : "None";

    const safeResume = body.resumeText?.trim() || "None";

    const userPrompt = `
    Role:${role}
    Experience:${experience}
    InterviewMode:${mode}
    Projects:${projectText}
    Skills:${skillsText},
    Resume:${safeResume}
    `;

    const aiResponse = await askAi([
      {
        role: "system",
        content: `
You are a real human interviewer conducting a professional interview.

Speak in simple, natural English as if you are directly talking to the candidate.

Generate exactly 5 interview questions.

Strict Rules:
- Each question must contain between 15 and 25 words.
- Each question must be a single complete sentence.
- Do NOT number them.
- Do NOT add explanations.
- Do NOT add extra text before or after.
- One question per line only.
- Keep language simple and conversational.
- Questions must feel practical and realistic.

Difficulty progression:
Question 1 -> easy
Question 2 -> easy
Question 3 -> medium
Question 4 -> medium
Question 5 -> hard

Make questions based on the candidate's role, experience, interviewMode, projects, skills, and resume details.
`,
      },
      {
        role: "user",
        content: userPrompt,
      },
    ]);

    const questionsArray = aiResponse
      .split("\n")
      .map((q) => q.trim())
      .filter((q) => q.length > 0)
      .slice(0, 5);

    if (questionsArray.length === 0) {
      return NextResponse.json(
        { message: "AI failed to generate questions." },
        { status: 500 }
      );
    }

    user.credits -= 50;
    await user.save();

    const difficulties = ["easy", "easy", "medium", "medium", "hard"];
    const timeLimits = [60, 60, 90, 90, 120];

    const interview = await Interview.create({
      userId: user._id,
      role,
      experience,
      mode,
      resumeText: safeResume,
      questions: questionsArray.map((q, index) => ({
        question: q,
        difficulty: difficulties[index] ?? "medium",
        timeLimit: timeLimits[index] ?? 90,
      })),
    });

    return NextResponse.json({
      interviewId: interview._id,
      creditsLeft: user.credits,
      userName: user.name,
      questions: interview.questions,
    });
  } catch (error) {
    return NextResponse.json(
      { message: `Failed to create interview: ${error}` },
      { status: 500 }
    );
  }
}
