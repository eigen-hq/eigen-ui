// What counts as a problem of the accessibility tests: what was found, held
// against a list of known ones where an interface keeps one.

export type Serious = "critical" | "serious" | "moderate" | "minor";
export const SERIOUS: Serious[] = ["critical", "serious", "moderate", "minor"];

/** One place that has a problem. */
export type Finding = { page: string; rule: string; problem: string; serious: Serious; element: string; example: string; fix: string };
/** A problem of a page, with every place it has. */
export type Problem = Omit<Finding, "element" | "example"> & { elements: string[]; example: string };
/** A line of the list of known problems. */
export type Known = { page: string; rule: string; problem: string; elements: string[] };

/** What lies around every page: the sidebar, the bar, the agent in the corner. */
export const FRAME = "Every page";

const by = (a: { page: string; rule: string }, b: { page: string; rule: string }) => a.page.localeCompare(b.page, "en") || a.rule.localeCompare(b.rule, "en");
const key = (x: { page: string; rule: string }) => `${x.page}\n${x.rule}`;

/** The same problem of one page is one line, however many places and screens have it. */
export function gather(found: Finding[]): Problem[] {
  const out = new Map<string, Problem>();
  for (const { element, ...f } of found) {
    const p = out.get(key(f)) ?? { ...f, elements: [] };
    if (!p.elements.includes(element)) p.elements.push(element);
    if (SERIOUS.indexOf(f.serious) < SERIOUS.indexOf(p.serious)) p.serious = f.serious;
    out.set(key(f), p);
  }
  return [...out.values()].map((p) => ({ ...p, elements: p.elements.sort() })).sort((a, b) => SERIOUS.indexOf(a.serious) - SERIOUS.indexOf(b.serious) || by(a, b));
}

/** New are the places no line of the list names; gone are those of the list that were not found any more. */
export function judge(problems: Problem[], known: Known[]) {
  const without = <T extends Known>(all: T[], others: Known[]) => {
    const there = new Map(others.map((o) => [key(o), o.elements]));
    return all.map((x) => ({ ...x, elements: x.elements.filter((e) => !there.get(key(x))?.includes(e)) })).filter((x) => x.elements.length);
  };
  return { fresh: without(problems, known), gone: without(known, problems) };
}

/** The list as it is today. */
export const list = (problems: Problem[]): Known[] => problems.map(({ page, rule, problem, elements }) => ({ page, rule, problem, elements })).sort(by);

/** A finding as one reads it in a failed test. */
export const words = (p: Problem) => `${p.page}: ${p.problem} (${p.rule}, ${p.serious})\n  at ${p.elements.slice(0, 6).join("\n  at ")}${p.elements.length > 6 ? `\n  and ${p.elements.length - 6} more` : ""}\n  such as ${p.example}\n  fix: ${p.fix}`;
