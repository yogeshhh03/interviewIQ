import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getAuthUserId } from "@/lib/auth";
import { analyzeResumeWithAi } from "@/lib/resumeAi";

export const runtime = "nodejs";
export const maxDuration = 60;

// Stay safely beneath Vercel's 4.5MB serverless request body limit.
const MAX_RESUME_BYTES = 4 * 1024 * 1024;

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
    const jobDescriptionRaw = formData.get("jobDescription");
    const jobDescription =
      typeof jobDescriptionRaw === "string" ? jobDescriptionRaw : undefined;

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

    const analysis = await analyzeResumeWithAi(resumeText, jobDescription);

    return NextResponse.json({
      ...analysis,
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
