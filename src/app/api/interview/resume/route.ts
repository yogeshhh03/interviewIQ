import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getAuthUserId } from "@/lib/auth";
import { askAi, parseAiJson } from "@/lib/openRouter";

export const runtime = "nodejs";
export const maxDuration = 60;

// Stay safely beneath Vercel's 4.5MB serverless request body limit.
const MAX_RESUME_BYTES = 4 * 1024 * 1024;
const MAX_RESUME_CHARS = 15000;

interface ParsedResumeResponse {
  role: string;
  experience: string | number;
  projects: string[];
  skills: string[];
}

function formatYearsLabel(years: number, suffix = ""): string {
  const clean = Number(Math.max(0, years).toFixed(1));
  if (clean === 0) {
    return "0 years (Fresher)";
  }
  const unit = clean === 1 && !suffix ? "year" : "years";
  return `${clean}${suffix} ${unit}`;
}

function normalizeExperienceToYears(raw: unknown): string {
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

function ensurePdfServerGlobals() {
  // pdfjs-dist reads DOMMatrix at module evaluation time when @napi-rs/canvas is not bundled.
  if (typeof globalThis.DOMMatrix === "undefined") {
    class ServerDOMMatrix {
      a = 1;
      b = 0;
      c = 0;
      d = 1;
      e = 0;
      f = 0;

      constructor(init?: number[]) {
        if (Array.isArray(init) && init.length >= 6) {
          [this.a, this.b, this.c, this.d, this.e, this.f] = init;
        }
      }

      translate() {
        return this;
      }
      scale() {
        return this;
      }
      multiplySelf() {
        return this;
      }
      preMultiplySelf() {
        return this;
      }
      invertSelf() {
        return this;
      }
    }

    globalThis.DOMMatrix = ServerDOMMatrix as unknown as typeof DOMMatrix;
  }

  if (typeof globalThis.ImageData === "undefined") {
    globalThis.ImageData = class ServerImageData {} as unknown as typeof ImageData;
  }

  if (typeof globalThis.Path2D === "undefined") {
    globalThis.Path2D = class ServerPath2D {
      addPath() {}
    } as unknown as typeof Path2D;
  }
}

async function extractPdfText(uint8Array: Uint8Array): Promise<string> {
  ensurePdfServerGlobals();

  if (!globalThis.pdfjsWorker) {
    globalThis.pdfjsWorker = await import(
      "pdfjs-dist/legacy/build/pdf.worker.mjs"
    );
  }

  const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const fontsDir = path.join(
    process.cwd(),
    "node_modules",
    "pdfjs-dist",
    "standard_fonts"
  );
  const standardFontDataUrl = fs.existsSync(fontsDir)
    ? `${fontsDir.replace(/\\/g, "/")}/`
    : undefined;

  const pdf = await pdfjsLib.getDocument({
    data: uint8Array,
    standardFontDataUrl,
    disableFontFace: true,
    useSystemFonts: false,
    verbosity: 0,
  }).promise;

  try {
    let resumeText = "";
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");
      resumeText += `${pageText}\n`;
    }
    return resumeText.replace(/\s+/g, " ").trim();
  } finally {
    await pdf.destroy();
  }
}

export async function POST(req: NextRequest) {
  try {
    const userId = await getAuthUserId();
    if (!userId) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("resume");

    if (!(file instanceof File)) {
      return NextResponse.json({ message: "Resume required" }, { status: 400 });
    }

    if (file.size > MAX_RESUME_BYTES) {
      return NextResponse.json(
        { message: "Resume must be 4MB or smaller" },
        { status: 400 }
      );
    }

    const uint8Array = new Uint8Array(await file.arrayBuffer());
    const resumeText = await extractPdfText(uint8Array);

    if (!resumeText || resumeText.length < 20) {
      return NextResponse.json(
        {
          message:
            "Could not extract text from this PDF. Please upload a text-based PDF (not a scanned image) or enter details manually.",
        },
        { status: 400 }
      );
    }

    const currentMonth = new Date().toISOString().slice(0, 7);
    const aiResponse = await askAi([
      {
        role: "system",
        content: `
Extract structured data from the resume text.
Current date (YYYY-MM) for "Present" or "Current" roles: ${currentMonth}.

Rules:
- "role": Short target job title only (2-5 words, e.g. "MERN Stack Developer").
- "experience": Total numeric duration strictly in YEARS by summing full-time roles and internships (avoid double-counting overlapping dates).
  - Do NOT put company names, descriptions, or sentences in "experience".
  - Output format must be numeric years only, e.g. "0 years (Fresher)", "0.5 years", "1 year", "1.5 years", "2 years".
  - Convert months into decimal years (e.g. 6 months -> "0.5 years", 9 months -> "0.8 years").
  - If no work or internship dates are present, output "0 years (Fresher)".
- "projects": Short list of project titles.
- "skills": Concise technical skills list.

Return strictly valid JSON only (no extra explanation):

{
  "role": "string",
  "experience": "0.5 years",
  "projects": ["project1", "project2"],
  "skills": ["skill1", "skill2"]
}
`,
      },
      {
        role: "user",
        content: resumeText.slice(0, MAX_RESUME_CHARS),
      },
    ]);

    const parsed = parseAiJson<Partial<ParsedResumeResponse>>(aiResponse);

    return NextResponse.json({
      role: typeof parsed.role === "string" ? parsed.role.trim() : "",
      experience: normalizeExperienceToYears(parsed.experience),
      projects: Array.isArray(parsed.projects)
        ? parsed.projects.filter((p): p is string => typeof p === "string")
        : [],
      skills: Array.isArray(parsed.skills)
        ? parsed.skills.filter((s): s is string => typeof s === "string")
        : [],
      resumeText,
    });
  } catch (error) {
    console.error("Resume analysis error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to analyze resume. Please try again.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
