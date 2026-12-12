// The template syntax: {{placeholder}}, {{> content-id}} and {# must: id #}.
// Shared by the checks now and by render() in milestone 2.

export const PLACEHOLDER = /\{\{\s*([a-z][a-z0-9_]*)\s*\}\}/g;
export const INCLUDE = /\{\{>\s*([a-z0-9-]+)\s*\}\}/g;
export const MARKER = /\{#\s*must:\s*([a-z0-9_]+)\s*#\}/g;

/** Placeholder names used in a piece of text, once each, in order. */
export function placeholdersIn(text: string): string[] {
  return [...new Set([...text.matchAll(PLACEHOLDER)].map((m) => m[1]!))];
}

/** Content ids included by a piece of text, once each. */
export function includesIn(text: string): string[] {
  return [...new Set([...text.matchAll(INCLUDE)].map((m) => m[1]!))];
}

/** must_include ids marked in a piece of text. */
export function markersIn(text: string): string[] {
  return [...new Set([...text.matchAll(MARKER)].map((m) => m[1]!))];
}

/** Replaces {{> id}} with shared content, including content inside content. Unknown ids are left as they are. */
export function expandIncludes(text: string, content: (id: string) => string | null, depth = 0): string {
  if (depth > 5) throw new Error("Shared content includes itself");
  return text.replace(INCLUDE, (whole, id: string) => {
    const found = content(id);
    return found === null ? whole : expandIncludes(found, content, depth + 1);
  });
}

/** Removes {# must: id #} markers. */
export const stripMarkers = (text: string): string => text.replace(MARKER, "");

/** Fills placeholders with values. Missing values are left as {{name}} and listed. */
export function fill(text: string, values: Record<string, string>): { text: string; missing: string[] } {
  const missing = new Set<string>();
  const out = text.replace(PLACEHOLDER, (whole, name: string) => {
    const v = values[name];
    if (v === undefined) {
      missing.add(name);
      return whole;
    }
    return v;
  });
  return { text: out, missing: [...missing] };
}
