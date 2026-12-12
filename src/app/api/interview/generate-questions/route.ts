import { NextRequest, NextResponse } from "next/server";
import { connectDb } from "@/lib/db";
import { getAuthUserId } from "@/lib/auth";
import {
  buildQuestionSchedule,
  getSessionCost,
  sanitizeCompanyTrack,
  sanitizeDifficultyLevel,
  sanitizeInterviewMode,
  sanitizeQuestionCount,
} from "@/lib/interviewHelpers";
import { askAi, parseAiJson } from "@/lib/openRouter";
import User from "@/models/User";
import Interview from "@/models/Interview";
import type {
  CompanyTrack,
  DifficultyLevel,
  InterviewMode,
  IProjectDetail,
} from "@/types/interview";

export const runtime = "nodejs";
export const maxDuration = 60;

interface GenerateQuestionsBody {
  role?: string;
  experience?: string;
  domain?: string;
  mode?: InterviewMode | string;
  difficulty?: DifficultyLevel | string;
  companyTrack?: CompanyTrack | string;
  adaptiveFollowUp?: boolean;
  questionCount?: number;
  jobDescription?: string;
  resumeMatchScore?: number;
  resumeText?: string;
  projects?: string[];
  projectDetails?: IProjectDetail[];
  workHighlights?: string[];
  claims?: string[];
  skills?: string[];
}

interface GeneratedBlueprintItem {
  question?: string;
  topicTag?: string;
  resumeAnchor?: string;
}

interface GeneratedBlueprintResponse {
  questions?: GeneratedBlueprintItem[];
}

const MODE_FOCUS: Record<InterviewMode, string> = {
  Technical:
    "Ask practical, architecture and debugging questions anchored directly in the candidate's projects, internships, and tools.",
  "System Design":
    "Ask scalable system design, API modeling, database trade-offs, caching, and bottleneck questions suited to the candidate's domain & level.",
  DSA: "Ask data structures, algorithms, complexity analysis, and problem-solving coding questions suited for coding or verbal walkthrough.",
  Behavioral:
    "Ask STAR-method behavioral scenarios tied to their internships, team projects, deadlines, and production bugs.",
  HR: "Ask communication, culture fit, motivation, project ownership reflections, and career goal questions.",
};

const TRACK_STYLE: Record<CompanyTrack, string> = {
  General: "Keep a balanced real-world industry standard style.",
  "FAANG / Big Tech":
    "Adopt a rigorous Big-Tech bar emphasizing scale, edge cases, complexity trade-offs, and deep engineering reasoning.",
  Startup:
    "Focus on pragmatic product engineering, shipping fast under constraints, full-stack debugging, and end-to-end ownership.",
  "Service MNC":
    "Emphasize solid CS fundamentals, structured explanations, testing practices, and reliable enterprise delivery.",
};

export async function POST(req: NextRequest) {
  try {
    const userId = await getAuthUserId();
    if (!userId) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as GenerateQuestionsBody;
    const role = body.role?.trim();
    const experience = body.experience?.trim();
    const domain = body.domain?.trim() || "General";
    const mode = sanitizeInterviewMode(body.mode);
    const difficulty = sanitizeDifficultyLevel(body.difficulty);
    const companyTrack = sanitizeCompanyTrack(body.companyTrack);
    const adaptiveFollowUp = body.adaptiveFollowUp !== false;
    const count = sanitizeQuestionCount(body.questionCount);
    const sessionCost = getSessionCost(count);

    if (!role || !experience) {
      return NextResponse.json(
        { message: "Role and Experience are required." },
        { status: 400 }
      );
    }

    await connectDb();
    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json({ message: "User not found." }, { status: 404 });
    }

    if (user.credits < sessionCost) {
      return NextResponse.json(
        {
          message: `Not enough credits. ${sessionCost} credits required for ${count} questions.`,
        },
        { status: 400 }
      );
    }

    // Load recent completed sessions so the AI can revisit weak topics from history.
    const pastInterviews = await Interview.find({
      userId,
      status: "completed",
    })
      .sort({ createdAt: -1 })
      .limit(3)
      .select("role questions");

    const weakAreas: string[] = [];
    for (const prev of pastInterviews) {
      for (const q of prev.questions || []) {
        if (
          typeof q.score === "number" &&
          q.score > 0 &&
          q.score <= 6 &&
          weakAreas.length < 5
        ) {
          const label = q.topicTag || q.question.slice(0, 70);
          weakAreas.push(
            `${label} (scored ${q.score}/10${q.feedback ? `: ${q.feedback}` : ""})`
          );
        }
      }
    }

    const projectDetailsText =
      Array.isArray(body.projectDetails) && body.projectDetails.length
        ? body.projectDetails
            .map(
              (p) =>
                `- ${p.name} [${p.techStack.join(", ")}]${p.highlight ? `: ${p.highlight}` : ""}`
            )
            .join("\n")
        : "";

    const projectText =
      Array.isArray(body.projects) && body.projects.length
        ? body.projects.join(", ")
        : "None";

    const skillsText =
      Array.isArray(body.skills) && body.skills.length
        ? body.skills.join(", ")
        : "None";

    const workText =
      Array.isArray(body.workHighlights) && body.workHighlights.length
        ? body.workHighlights.map((w) => `- ${w}`).join("\n")
        : "";

    const claimsText =
      Array.isArray(body.claims) && body.claims.length
        ? body.claims.map((c) => `- ${c}`).join("\n")
        : "";

    const safeResume = body.resumeText?.trim().slice(0, 6000) || "";
    const safeJd = body.jobDescription?.trim().slice(0, 3000) || "";

    const hasRichResume = Boolean(
      safeResume.length > 40 ||
        projectDetailsText ||
        workText ||
        claimsText ||
        (Array.isArray(body.projects) && body.projects.length > 0)
    );

    const schedule = buildQuestionSchedule(count, difficulty);
    const scheduleText = schedule
      .map((s, idx) => `Q${idx + 1}: ${s.difficulty}`)
      .join(", ");

    const userPrompt = [
      `Target Role: ${role}`,
      `Detected Domain: ${domain}`,
      `Experience: ${experience}`,
      `Interview Mode: ${mode}`,
      `Difficulty Level: ${difficulty}`,
      `Company Style: ${companyTrack}`,
      `Skills: ${skillsText}`,
      `Projects: ${projectText}`,
      projectDetailsText ? `Detailed Projects:\n${projectDetailsText}` : "",
      workText ? `Work & Internship Highlights:\n${workText}` : "",
      claimsText ? `Specific Resume Claims to Verify:\n${claimsText}` : "",
      safeResume ? `Raw Resume Excerpt:\n${safeResume}` : "",
      safeJd ? `Target Job Description:\n${safeJd}` : "",
      weakAreas.length
        ? `Candidate Past Weak Areas to Re-Test:\n- ${weakAreas.join("\n- ")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    const aiResponse = await askAi(
      [
        {
          role: "system",
          content: `
You are an expert senior interviewer conducting a tailored ${mode} interview.

Generate a Resume-Anchored Blueprint of exactly ${count} interview questions matching this difficulty schedule: ${scheduleText}.

Mode Guidance:
${MODE_FOCUS[mode]}

Company Style:
${TRACK_STYLE[companyTrack]}

CRITICAL QUALITY & ANTI-GENERIC RULES:
1. Tailor strictly to the candidate's domain (${domain}), experience (${experience}), and target difficulty (${difficulty}).
2. ${
            hasRichResume
              ? "At least 60% of the questions MUST explicitly reference real project names, internship/work companies, tools, or technical claims from the candidate's resume."
              : "Focus questions on practical real-world scenarios for their stated role, experience, and skills."
          }
3. BAN generic textbook definition questions (e.g. "What is closure?", "Explain OOP?", "What is REST API?") unless Difficulty is Beginner AND no projects exist. Ask scenario, trade-off, debugging, or implementation-how questions instead.
4. ${safeJd ? "Include at least 1 question targeting a requirement or gap from the Target Job Description." : "Ensure strong coverage of their core skills."}
5. ${weakAreas.length ? "Include at least 1 question revisiting the Candidate Past Weak Areas to check improvement." : "Progress cleanly from warmup to deep scenario."}
6. Each question must be 16 to 30 words, spoken naturally in a single clear sentence (no numbering prefix).
7. For each item include:
   - "question": spoken interview question
   - "topicTag": 2-4 word topic label (e.g. "Redis Caching", "JWT Refresh Flow", "SQL Indexing")
   - "resumeAnchor": short source tag (e.g. "Project: MockInterview AI", "Internship: VibeSoft", "Claim: Query Optimization", "JD Gap: Docker", "Past Weak Area", or "Domain Core")

Return strictly valid JSON only:
{
  "questions": [
    {
      "question": "string",
      "topicTag": "string",
      "resumeAnchor": "string"
    }
  ]
}
`,
        },
        {
          role: "user",
          content: userPrompt,
        },
      ],
      { task: "reasoning", jsonMode: true, temperature: 0.55 }
    );

    const parsed = parseAiJson<GeneratedBlueprintResponse>(aiResponse);
    const blueprint = (Array.isArray(parsed.questions) ? parsed.questions : [])
      .map((item) => ({
        question:
          typeof item.question === "string"
            ? item.question.replace(/^\d+[.)]\s*/, "").trim()
            : "",
        topicTag:
          typeof item.topicTag === "string" ? item.topicTag.trim() : "",
        resumeAnchor:
          typeof item.resumeAnchor === "string"
            ? item.resumeAnchor.trim()
            : "",
      }))
      .filter((item) => item.question.length > 0)
      .slice(0, count);

    if (blueprint.length === 0) {
      return NextResponse.json(
        { message: "AI failed to generate questions." },
        { status: 500 }
      );
    }

    user.credits -= sessionCost;
    await user.save();

    const interview = await Interview.create({
      userId: user._id,
      role,
      experience,
      domain,
      mode,
      difficulty,
      companyTrack,
      adaptiveFollowUp,
      pastWeakAreasUsed: weakAreas.length,
      jobDescription: safeJd || undefined,
      resumeMatchScore:
        typeof body.resumeMatchScore === "number"
          ? body.resumeMatchScore
          : undefined,
      resumeText: safeResume || "None",
      questions: blueprint.map((item, index) => ({
        question: item.question,
        topicTag: item.topicTag || undefined,
        resumeAnchor: item.resumeAnchor || undefined,
        difficulty: schedule[index]?.difficulty ?? "medium",
        timeLimit: schedule[index]?.timeLimit ?? 90,
      })),
    });

    return NextResponse.json({
      interviewId: interview._id.toString(),
      creditsLeft: user.credits,
      userName: user.name,
      mode: interview.mode,
      difficulty: interview.difficulty,
      companyTrack: interview.companyTrack,
      domain: interview.domain,
      adaptiveFollowUp: interview.adaptiveFollowUp,
      pastWeakAreasUsed: interview.pastWeakAreasUsed,
      currentQuestionIndex: 0,
      questions: interview.questions,
    });
  } catch (error) {
    return NextResponse.json(
      { message: `Failed to create interview: ${error}` },
      { status: 500 }
    );
  }
}
