import { z } from "zod";

import type { NotificationTemplate } from "./notification-compose.types";

/**
 * Validation for the compose form.
 *
 * ## Why this is a function, not a `z.object`
 *
 * Every other form in this app (see `registry.schema.ts`) has a fixed field
 * set, so a plain `z.object({...})` is enough. This one cannot be: "Values this
 * wording needs" is **generated from the selected template's own `variables`
 * array**, so which keys of `values.variables` are required changes with
 * `values.purpose`. Zod has no way to express "this object's required keys
 * depend on a sibling field" inside a static shape.
 *
 * `FormWrapper`'s `validation` array is also captured once, at mount
 * (`usage-doc/admin/FormWrapper.md` → Gotchas) — so the schema cannot be
 * rebuilt on every purpose change either. The fix is to keep `variables` typed
 * loosely (`Record<string, string>`, see `.types.ts`) and do the per-key
 * required-ness check in a `superRefine` that closes over the **template list**
 * (loaded once, before the form mounts) rather than over a single template.
 * The refine looks up the active template for whichever `purpose` is selected
 * *at validation time*, so it stays correct as the operator changes purpose
 * without the schema itself ever changing shape.
 */
export function buildComposeSchema(templates: NotificationTemplate[]) {
  return z
    .object({
      purpose: z.string().min(1, "Choose what this notification is for."),
      occurrenceId: z
        .string()
        .min(1, "Name the specific event this is about — not the complaint."),
      recipients: z
        .array(
          z.object({
            id: z.string(),
            address: z
              .string()
              .refine(
                (value) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value),
                "Enter a valid email address.",
              ),
            kind: z.enum(["to", "cc"]),
          }),
        )
        .min(1, "Add at least one recipient."),
      variables: z.record(z.string(), z.string()),
    })
    .superRefine((values, ctx) => {
      if (!values.recipients.some((r) => r.kind === "to")) {
        ctx.addIssue({
          code: "custom",
          path: ["recipients"],
          message: "At least one recipient must be a “to” address.",
        });
      }

      const template = templates.find(
        (t) =>
          t.purpose === values.purpose && t.channel === "email" && t.isActive,
      );
      if (!template) {
        // Caught earlier by the page's own "no active template" state, but
        // guarded here too so a stale purpose can never slip a submit through.
        ctx.addIssue({
          code: "custom",
          path: ["purpose"],
          message: "There is no active template for this purpose.",
        });
        return;
      }

      for (const key of template.variables) {
        if (!values.variables[key]?.trim()) {
          ctx.addIssue({
            code: "custom",
            path: ["variables", key],
            message: "This value is required by the wording.",
          });
        }
      }
    });
}

export type ComposeSchema = ReturnType<typeof buildComposeSchema>;
