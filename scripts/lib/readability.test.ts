import { describe, expect, it } from "vitest";
import { fleschReadingEase, plainText, sentences, syllables, words } from "./readability.js";

describe("readability", () => {
  it("counts syllables in common words", () => {
    expect(syllables("we")).toBe(1);
    expect(syllables("home")).toBe(1);
    expect(syllables("repair")).toBe(2);
    expect(syllables("investigation")).toBe(5);
    expect(syllables("damp")).toBe(1);
    expect(syllables("0300")).toBe(1);
  });

  it("counts words and sentences", () => {
    expect(words("Call us on 0300 123 4567.")).toHaveLength(6);
    expect(sentences("We got it. We'll fix it! When?")).toBe(3);
  });

  it("turns headings and list items into sentences", () => {
    expect(plainText("## What we found\n\n- Open a window\n- Wipe it")).toBe("What we found. Open a window. Wipe it.");
  });

  it("scores plain English higher than formal English", () => {
    const plain = "We will fix the leak on Monday. Call us if it gets worse.";
    const formal = "Remediation of the identified water ingress will be undertaken subsequently, notwithstanding operational considerations.";
    expect(fleschReadingEase(plain)).toBeGreaterThan(80);
    expect(fleschReadingEase(formal)).toBeLessThan(20);
  });
});
