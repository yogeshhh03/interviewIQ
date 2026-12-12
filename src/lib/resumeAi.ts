import { askAi, parseAiJson } from "@/lib/openRouter";
import type { IJdMatchResult, IProjectDetail } from "@/types/interview";

const MAX_RESUME_CHARS = 15000;
const MAX_JD_CHARS = 5000;

interface ParsedResumeResponse {
  role: string;
  experience: string | number;
  domain: string;
  projects: string[];
  projectDetails: Partial<IProjectDetail>[];
  workHighlights: string[];
  claims: string[];
  skills: string[];
  jdMatchScore?: number;
  matchedSkills?: string[];
  missingSkills?: string[];
}

export function formatYearsLabel(years: number, suffix = ""): string {
  const clean = Number(Math.max(0, years).toFixed(1));
  if (clean === 0) {
    return "0 years (Fresher)";
  }
  const unit = clean === 1 && !suffix ? "year" : "years";
  return `${clean}${suffix} ${unit}`;
}

export function normalizeExperienceToYears(raw: unknown): string {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return formatYearsLabel(raw);
  }
  if (typeof raw !== "string") {
    return "0 years (Fresher)";
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return "0 years (Fresher)";
  }

  const yearMatch = trimmed.match(/(\d+(?:\.\d+)?)\s*(\+)?\s*(?:years?|yrs?)\b/i);
  if (yearMatch) {
    return formatYearsLabel(Number(yearMatch[1]), yearMatch[2] || "");
  }

  const monthMatch = trimmed.match(/(\d+(?:\.\d+)?)\s*(?:months?|mos?)\b/i);
  if (monthMatch) {
    const months = Number(monthMatch[1]);
    if (months <= 0) return "0 years (Fresher)";
    const years = Math.max(0.1, Math.round((months / 12) * 10) / 10);
    return formatYearsLabel(years);
  }

  if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
    return formatYearsLabel(Number(trimmed));
  }

  if (/\b(fresher|none|no\s+experience|entry[\s-]level|student)\b/i.test(trimmed)) {
    return "0 years (Fresher)";
  }

  return trimmed;
}

function normalizeStringArray(items: unknown, limit = 15): string[] {
  if (!Array.isArray(items)) return [];
  return items
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, limit);
}

function normalizeProjectDetails(items: unknown): IProjectDetail[] {
  if (!Array.isArray(items)) return [];
  return items
    .map((entry): IProjectDetail | null => {
      if (!entry || typeof entry !== "object") return null;
      const obj = entry as Partial<IProjectDetail>;
      const name = typeof obj.name === "string" ? obj.name.trim() : "";
      if (!name) return null;
      return {
        name,
        techStack: normalizeStringArray(obj.techStack, 8),
        highlight:
          typeof obj.highlight === "string" ? obj.highlight.trim() : "",
      };
    })
    .filter((p): p is IProjectDetail => p !== null)
    .slice(0, 5);
}

function clampMatchScore(score: unknown): number {
  const num = typeof score === "number" ? score : Number(score);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export async function analyzeResumeWithAi(
  resumeText: string,
  jobDescription?: string
) {
  const currentMonth = new Date().toISOString().slice(0, 7);
  const cleanJd = jobDescription?.trim().slice(0, MAX_JD_CHARS) || "";

  const jdInstruction = cleanJd
    ? `
Also compare the resume against the Target Job Description and include:
- "jdMatchScore": integer 0 to 100 representing skill & experience fit
- "matchedSkills": up to 8 key skills/requirements found in both resume and JD
- "missingSkills": up to 8 key skills/requirements requested in JD that are missing or weak in the resume
`
    : "";

  const jdSchema = cleanJd
    ? `,
  "jdMatchScore": 75,
  "matchedSkills": ["skill1"],
  "missingSkills": ["skill2"]`
    : "";

  const userContent = cleanJd
    ? `RESUME:\n${resumeText.slice(0, MAX_RESUME_CHARS)}\n\nTARGET JOB DESCRIPTION:\n${cleanJd}`
    : resumeText.slice(0, MAX_RESUME_CHARS);

  const aiResponse = await askAi(
    [
      {
        role: "system",
        content: `
Extract deep structured candidate context from the resume text so an interviewer can ask highly specific, non-generic questions.
Current date (YYYY-MM) for "Present" or "Current" roles: ${currentMonth}.

Rules:
- "role": Short target job title only (2-5 words, e.g. "MERN Stack Developer").
- "domain": Primary engineering/career domain (e.g. "Full-Stack Web", "Frontend", "Backend", "AI / ML", "Data Analytics", "DevOps / Cloud", "Mobile", "QA / Testing", "General").
- "experience": Total numeric duration strictly in YEARS by summing full-time roles and internships (avoid double-counting overlapping dates).
  - Do NOT put company names, descriptions, or sentences in "experience".
  - Output format must be numeric years only, e.g. "0 years (Fresher)", "0.5 years", "1 year", "1.5 years", "2 years".
  - Convert months into decimal years (e.g. 6 months -> "0.5 years", 9 months -> "0.8 years").
  - If no work or internship dates are present, output "0 years (Fresher)".
- "projects": Short list of project titles.
- "projectDetails": Up to 5 objects detailing key projects from the resume: { "name": "title", "techStack": ["tool1", "tool2"], "highlight": "1 short line describing architecture or outcome" }.
- "workHighlights": Up to 6 concise bullets summarizing actual internship or job responsibilities/companies mentioned in the resume.
- "claims": Up to 6 specific technical claims, metrics, or tools worth probing in an interview (e.g. "Built JWT auth & REST APIs at VibeSoft", "Used Redis caching").
- "skills": Concise technical skills list.
${jdInstruction}
Return strictly valid JSON only (no extra explanation):

{
  "role": "string",
  "domain": "Full-Stack Web",
  "experience": "0.5 years",
  "projects": ["project1"],
  "projectDetails": [{ "name": "project1", "techStack": ["React", "Node.js"], "highlight": "what was built" }],
  "workHighlights": ["Interned at Company X working on Y"],
  "claims": ["Specific technical claim or metric"],
  "skills": ["skill1", "skill2"]${jdSchema}
}
`,
      },
      {
        role: "user",
        content: userContent,
      },
    ],
    { task: "fast", jsonMode: true, temperature: 0.15 }
  );

  const parsed = parseAiJson<Partial<ParsedResumeResponse>>(aiResponse);
  const projectDetails = normalizeProjectDetails(parsed.projectDetails);
  const simpleProjects = normalizeStringArray(parsed.projects);
  const mergedProjects =
    simpleProjects.length > 0
      ? simpleProjects
      : projectDetails.map((p) => p.name);

  return {
    role: typeof parsed.role === "string" ? parsed.role.trim() : "",
    domain:
      typeof parsed.domain === "string" && parsed.domain.trim()
        ? parsed.domain.trim()
        : "General",
    experience: normalizeExperienceToYears(parsed.experience),
    projects: mergedProjects,
    projectDetails,
    workHighlights: normalizeStringArray(parsed.workHighlights, 6),
    claims: normalizeStringArray(parsed.claims, 6),
    skills: normalizeStringArray(parsed.skills, 20),
    ...(cleanJd
      ? {
          jdMatchScore: clampMatchScore(parsed.jdMatchScore),
          matchedSkills: normalizeStringArray(parsed.matchedSkills, 10),
          missingSkills: normalizeStringArray(parsed.missingSkills, 10),
        }
      : {}),
  };
}

export async function computeJdMatchWithAi(params: {
  role?: string;
  skills: string[];
  resumeText?: string;
  jobDescription: string;
}): Promise<IJdMatchResult> {
  const cleanJd = params.jobDescription.trim().slice(0, MAX_JD_CHARS);
  const candidateProfile = [
    params.role ? `Target Role: ${params.role}` : "",
    params.skills.length ? `Candidate Skills: ${params.skills.join(", ")}` : "",
    params.resumeText
      ? `Resume Summary:\n${params.resumeText.slice(0, 8000)}`
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const aiResponse = await askAi(
    [
      {
        role: "system",
        content: `
Compare the candidate profile/resume against the Target Job Description.

Return strictly valid JSON only:
{
  "jdMatchScore": number (0-100),
  "matchedSkills": ["skill1", "skill2"],
  "missingSkills": ["missing1", "missing2"]
}
`,
      },
      {
        role: "user",
        content: `CANDIDATE:\n${candidateProfile}\n\nJOB DESCRIPTION:\n${cleanJd}`,
      },
    ],
    { task: "fast", jsonMode: true, temperature: 0.15 }
  );

  const parsed = parseAiJson<Partial<IJdMatchResult>>(aiResponse);

  return {
    jdMatchScore: clampMatchScore(parsed.jdMatchScore),
    matchedSkills: normalizeStringArray(parsed.matchedSkills, 10),
    missingSkills: normalizeStringArray(parsed.missingSkills, 10),
  };
}
