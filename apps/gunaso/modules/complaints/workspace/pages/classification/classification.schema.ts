import { z } from "zod";

import { getNepalTodayAd } from "./classification.utils";

/**
 * Validation for the assign/revise form.
 *
 * The vocabulary ids (category, subcategory, province, district, service
 * type) are required — an empty classification would defeat the whole point
 * of the tab. Municipality and ward are free text and only required to be
 * non-empty, never matched against a list, because no such list exists (see
 * `classification.types.ts`'s doc comment on `ClassificationContent`).
 */
export const classificationFormSchema = z
  .object({
    categoryId: z.string().min(1, "Choose a category."),
    subcategoryId: z.string().min(1, "Choose a subcategory."),
    provinceId: z.string().min(1, "Choose a province."),
    districtId: z.string().min(1, "Choose a district."),
    municipality: z
      .string()
      .trim()
      .min(1, "Type the local unit — it is not in the system's vocabulary."),
    ward: z.string().trim().min(1, "Type the ward."),
    serviceTypeId: z.string().min(1, "Choose a service type."),
    incidentDateBs: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD, e.g. 2083-04-10."),
    incidentDateAd: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD, e.g. 2026-07-25."),
    priority: z.enum(["low", "medium", "high"]),
    sensitivity: z.enum(["normal", "sensitive"]),
    incidentLocation: z.string().trim(),
  })
  // Only the Gregorian half is checked against "today" — see
  // `classification.utils.ts` for why there is no BS equivalent of this
  // check: without a conversion table, "is this BS date in the future" is
  // not a question the client can answer.
  .refine((values) => values.incidentDateAd <= getNepalTodayAd(), {
    message: "The incident date cannot be in the future.",
    path: ["incidentDateAd"],
  });

export type ClassificationFormSchema = z.infer<typeof classificationFormSchema>;
