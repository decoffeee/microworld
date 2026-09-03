import { z } from "zod";

/**
 * Validation for the watch form.
 *
 * Two things are checked here and nowhere else, because both are cheap at the
 * keyboard and expensive after a round trip:
 *
 * 1. **A watch that would collect nothing.** No channel, or no term, and the
 *    collector runs every hour against nothing. It is a silent failure — no
 *    error, no items, and a brief that reads as "a quiet week".
 * 2. **A boolean expression that cannot parse.** An unclosed bracket is the most
 *    common way to write a query that matches far more than intended, and the
 *    server would only say "invalid".
 *
 * Everything else is the server's to refuse. Validation runs on blur, never on
 * change — see `usage-doc/admin/FormWrapper.md`.
 */

const NAME_MIN = 2;
const NAME_MAX = 80;

export const watchFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(NAME_MIN, "Give the watch a name — it is what the brief calls it.")
      .max(NAME_MAX, `Keep the name under ${NAME_MAX} characters.`),
    kind: z.enum(["subject", "event"]),
    windowFrom: z.string().nullable(),
    windowTo: z.string().nullable(),
    entityIds: z.array(z.string()),
    queryMode: z.enum(["keyword", "boolean"]),
    all: z.array(z.string()),
    any: z.array(z.string()),
    none: z.array(z.string()),
    boolean: z.string(),
    caseMode: z.enum(["off", "match", "hybrid"]),
    channels: z
      .array(z.string())
      .min(
        1,
        "Pick at least one channel — a watch with none collects nothing.",
      ),
    languages: z.array(z.string()),
    countries: z.array(z.string()),
  })
  .superRefine((values, ctx) => {
    if (values.kind === "event") {
      if (!values.windowFrom) {
        ctx.addIssue({
          code: "custom",
          path: ["windowFrom"],
          message: "An event window needs a start date.",
        });
      } else if (values.windowTo && values.windowTo < values.windowFrom) {
        ctx.addIssue({
          code: "custom",
          path: ["windowTo"],
          message: "The window cannot end before it starts.",
        });
      }
    }

    if (values.queryMode === "keyword") {
      // The `all` list is where the message goes: it is the first of the three
      // and the one an operator should usually be filling.
      if (values.all.length === 0 && values.any.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["all"],
          message: "Add at least one term the collector can match.",
        });
      }
      return;
    }

    const expression = values.boolean.trim();
    if (expression.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["boolean"],
        message: "Write the expression, or switch back to keyword terms.",
      });
      return;
    }

    const problem = firstSyntaxProblem(expression);
    if (problem) {
      ctx.addIssue({ code: "custom", path: ["boolean"], message: problem });
    }
  });

/**
 * The one syntax check worth doing in the browser.
 *
 * An unclosed bracket or quote is how a boolean query quietly matches far more
 * than it was meant to, and it is the failure a server response cannot explain
 * as well as the field can. Anything subtler — a misplaced `NEAR/n`, an operator
 * the engine does not know — is the server's to refuse.
 */
export function firstSyntaxProblem(expression: string): string | null {
  let depth = 0;
  let quoted = false;

  for (const character of expression) {
    if (character === '"') {
      quoted = !quoted;
      continue;
    }
    if (quoted) continue;
    if (character === "(") depth += 1;
    if (character === ")") {
      depth -= 1;
      if (depth < 0) return "There is a closing bracket with nothing to close.";
    }
  }

  if (quoted) return "There is an unclosed quotation mark.";
  if (depth > 0) {
    return depth === 1
      ? "There is an unclosed bracket."
      : `There are ${depth} unclosed brackets.`;
  }
  return null;
}
