const FILLER_PATTERNS: { label: string; regex: RegExp }[] = [
  { label: "um", regex: /\bum+\b/gi },
  { label: "uh", regex: /\buh+\b/gi },
  { label: "like", regex: /\blike\b/gi },
  { label: "basically", regex: /\bbasically\b/gi },
  { label: "actually", regex: /\bactually\b/gi },
  { label: "literally", regex: /\bliterally\b/gi },
  { label: "you know", regex: /\byou know\b/gi },
  { label: "kind of", regex: /\bkind of\b/gi },
  { label: "sort of", regex: /\bsort of\b/gi },
];

export interface SpeechDeliveryMetrics {
  wordCount: number;
  wpm: number;
  paceLabel: string;
  fillerCount: number;
  detectedFillers: string[];
}

export function analyzeSpeechDelivery(
  text: string,
  timeTakenSeconds: number
): SpeechDeliveryMetrics {
  const clean = text.trim();
  const words = clean ? clean.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  const safeSeconds = Math.max(5, timeTakenSeconds || 5);
  const wpm = wordCount > 0 ? Math.round((wordCount / safeSeconds) * 60) : 0;

  let paceLabel = "Balanced Pace";
  if (wordCount === 0) {
    paceLabel = "No Speech";
  } else if (wpm < 75) {
    paceLabel = "Slow / Deliberate";
  } else if (wpm > 170) {
    paceLabel = "Fast Pace";
  }

  let fillerCount = 0;
  const detectedFillers: string[] = [];

  for (const item of FILLER_PATTERNS) {
    const matches = clean.match(item.regex);
    if (matches && matches.length > 0) {
      fillerCount += matches.length;
      detectedFillers.push(`${item.label} (${matches.length})`);
    }
  }

  return {
    wordCount,
    wpm,
    paceLabel,
    fillerCount,
    detectedFillers,
  };
}
