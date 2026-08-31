"use client";

import { useFormInstance } from "@peppermint/admin";
import {
  Divider,
  Paper,
  Select,
  Stack,
  Textarea,
  TextInput,
} from "@peppermint/ui";
import {
  PRIORITY_OPTIONS,
  SENSITIVITY_OPTIONS,
} from "../../classification.constants";
import type { ClassificationFormValues } from "../../classification.types";
import { childrenOf, vocabularySelectData } from "../../classification.utils";
import { SettingRow } from "../setting-row";
import type { ClassificationFormFieldsProps } from "./classification-form-fields.types";

/**
 * The eleven fields a classification names — as a settings list, not a form.
 *
 * **The question:** what does this record say, and which one line is wrong?
 *
 * Nobody fills a classification in once, top to bottom, from a blank page. It
 * is a set of decisions about a record that mostly already has values,
 * revisited one at a time — usually because exactly one of them needs
 * correcting. A stacked form makes every visit a pass over eleven labelled
 * boxes. Name on the left, value on the right, one per divided row: the eye
 * runs down the left column, stops at the line that is wrong, and changes only
 * that.
 *
 * Every control therefore carries an `aria-label` and **no `label` prop** — the
 * name in the row is the only one drawn, so it must be the one a screen reader
 * hears. See `SettingRow`.
 *
 * **The asymmetry is the point.** Category, subcategory, province, district and
 * service type are `Select`s over a curated vocabulary — bilingual, because that
 * vocabulary is the one place in this app where a Nepali label belongs beside
 * the English one. Municipality and ward are plain `TextInput`s, because Nepal's
 * 753 local units are not curated anywhere in this system. Each of those two
 * rows says so in its own description; a banner repeating it was one more thing
 * to read past on every visit, and the rows are where the question is actually
 * asked.
 *
 * Category → subcategory and province → district each cascade: the child
 * `Select` is genuinely empty and disabled until its parent has a value
 * (`childrenOf`), and choosing a new parent clears whatever the child held — a
 * stale subcategory surviving a category change would silently misfile the
 * complaint under a subcategory its own category no longer offers.
 *
 * **Incident location is the one long control.** Everything else on this screen
 * is a choice from a list or a short string; that field is a sentence someone
 * writes, and a single-line box would tell them to write less than they should.
 */
export function ClassificationFormFields({
  categories,
  subcategories,
  provinces,
  districts,
  serviceTypes,
  isLoadingVocabulary,
}: ClassificationFormFieldsProps) {
  const { form } = useFormInstance<ClassificationFormValues>();

  const categoryId = form.values.categoryId;
  const provinceId = form.values.provinceId;

  return (
    <Stack gap="sm">
      <Paper radius="sm" withBorder>
        <Stack gap={0}>
          <SettingRow
            description="What kind of matter this is."
            label="Category"
            required
          >
            <Select
              aria-label="Category"
              data={vocabularySelectData(categories)}
              disabled={isLoadingVocabulary}
              placeholder="Choose a category"
              searchable
              {...form.getInputProps("categoryId")}
              onChange={(value) => {
                form.setFieldValue("categoryId", value ?? "");
                // A subcategory that belonged to the old category cannot belong
                // to the new one — clear it rather than leave a value the
                // dependent list no longer offers.
                form.setFieldValue("subcategoryId", "");
              }}
            />
          </SettingRow>
          <Divider />

          <SettingRow
            description={
              categoryId
                ? "Narrows the category."
                : "Choose a category first — this list depends on it."
            }
            label="Subcategory"
            required
          >
            <Select
              aria-label="Subcategory"
              data={vocabularySelectData(childrenOf(subcategories, categoryId))}
              disabled={isLoadingVocabulary || !categoryId}
              placeholder="Choose a subcategory"
              searchable
              {...form.getInputProps("subcategoryId")}
            />
          </SettingRow>
          <Divider />

          <SettingRow
            description="What service the complaint is about."
            label="Service type"
            required
          >
            <Select
              aria-label="Service type"
              data={vocabularySelectData(serviceTypes)}
              disabled={isLoadingVocabulary}
              placeholder="Choose a service type"
              searchable
              {...form.getInputProps("serviceTypeId")}
            />
          </SettingRow>
        </Stack>
      </Paper>

      <Paper radius="sm" withBorder>
        <Stack gap={0}>
          <SettingRow
            description="Where it happened."
            label="Province"
            required
          >
            <Select
              aria-label="Province"
              data={vocabularySelectData(provinces)}
              disabled={isLoadingVocabulary}
              placeholder="Choose a province"
              searchable
              {...form.getInputProps("provinceId")}
              onChange={(value) => {
                form.setFieldValue("provinceId", value ?? "");
                form.setFieldValue("districtId", "");
              }}
            />
          </SettingRow>
          <Divider />

          <SettingRow
            description={
              provinceId
                ? "Within that province."
                : "Choose a province first — this list depends on it."
            }
            label="District"
            required
          >
            <Select
              aria-label="District"
              data={vocabularySelectData(childrenOf(districts, provinceId))}
              disabled={isLoadingVocabulary || !provinceId}
              placeholder="Choose a district"
              searchable
              {...form.getInputProps("districtId")}
            />
          </SettingRow>
          <Divider />

          <SettingRow
            description="Typed, not chosen — the local unit is not in the vocabulary."
            label="Municipality"
            required
          >
            <TextInput
              aria-label="Municipality"
              placeholder="e.g. Kirtipur Municipality"
              {...form.getInputProps("municipality")}
            />
          </SettingRow>
          <Divider />

          <SettingRow
            description="Also typed, for the same reason."
            label="Ward"
            required
          >
            <TextInput
              aria-label="Ward"
              placeholder="6"
              {...form.getInputProps("ward")}
            />
          </SettingRow>
          <Divider />

          <SettingRow
            align="start"
            description="A landmark or a description, not a formal address. The one field here worth more than a line."
            label="Incident location"
          >
            <Textarea
              aria-label="Incident location"
              autosize
              maxRows={10}
              minRows={5}
              placeholder="Near the community water tank, Ward 6 — the tap by the school gate has run dry since Shrawan."
              {...form.getInputProps("incidentLocation")}
            />
          </SettingRow>
        </Stack>
      </Paper>

      <Paper radius="sm" withBorder>
        <Stack gap={0}>
          <SettingRow
            description="Bikram Sambat, as reported."
            label="Incident date (BS)"
            required
          >
            <TextInput
              aria-label="Incident date in Bikram Sambat"
              placeholder="2083-04-10"
              {...form.getInputProps("incidentDateBs")}
            />
          </SettingRow>
          <Divider />

          <SettingRow
            description="Gregorian. Nothing converts automatically — enter both as reported."
            label="Incident date (AD)"
            required
          >
            <TextInput
              aria-label="Incident date in the Gregorian calendar"
              placeholder="2026-07-25"
              {...form.getInputProps("incidentDateAd")}
            />
          </SettingRow>
        </Stack>
      </Paper>

      <Paper radius="sm" withBorder>
        <Stack gap={0}>
          <SettingRow
            description="How urgently this needs attention. Changing it later takes a recorded reason."
            label="Priority"
            required
          >
            <Select
              aria-label="Priority"
              data={PRIORITY_OPTIONS}
              {...form.getInputProps("priority")}
            />
          </SettingRow>
          <Divider />

          <SettingRow
            description="How carefully the content must be handled. Changing it later takes a recorded reason."
            label="Sensitivity"
            required
          >
            <Select
              aria-label="Sensitivity"
              data={SENSITIVITY_OPTIONS}
              {...form.getInputProps("sensitivity")}
            />
          </SettingRow>
        </Stack>
      </Paper>
    </Stack>
  );
}
