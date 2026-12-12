// Flesch reading ease, our own small implementation (docs/decisions.md).
//
//   206.835 - 1.015 × (words / sentences) - 84.6 × (syllables / words)
//
// 60 to 70 is plain English; higher is easier. Syllables are estimated with
// the usual English rules, which is close enough to compare wording.

/** Markdown to plain sentences: headings and list items count as sentences. */
export function plainText(markdown: string): string {
  return markdown
    .split(/\n/)
    .map((line) => line.replace(/^\s*(#+|[-*]|\d+\.)\s+/, "").trim())
    .filter(Boolean)
    .map((line) => (/[.!?:]$/.test(line) ? line : `${line}.`))
    .join(" ");
}

export function words(text: string): string[] {
  return text
    .replace(/[£$]\s?\d[\d,.]*/g, "money")
    .split(/[\s/]+/)
    .map((w) => w.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, ""))
    .filter((w) => /[A-Za-z0-9]/.test(w));
}

export function sentences(text: string): number {
  const n = text.split(/[.!?]+(?=\s|$)|:\s/).filter((s) => /[A-Za-z0-9]/.test(s)).length;
  return Math.max(1, n);
}

export function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 1; // numbers, phone numbers and references read as one unit
  if (w.length <= 3) return 1;
  const trimmed = w.replace(/(?:[^laeiouy]es|[^laeiouy]ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const groups = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

export function fleschReadingEase(text: string): number {
  const ws = words(text);
  if (!ws.length) return 100;
  const syl = ws.reduce((n, w) => n + syllables(w), 0);
  return 206.835 - 1.015 * (ws.length / sentences(text)) - 84.6 * (syl / ws.length);
}
