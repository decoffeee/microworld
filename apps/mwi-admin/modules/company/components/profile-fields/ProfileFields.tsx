"use client";

import { FormSection, useFormInstance } from "@peppermint/admin";
import { SimpleGrid, Stack, Text, Textarea, TextInput } from "@peppermint/ui";

import { MEDIA_SECTION_NOTE, MEDIA_SLOTS } from "../../company.constants";
import type { ProfileFormValues } from "../../company.types";
import { MediaSlot } from "../media-slot";
import type { ProfileFieldsProps } from "./profile-fields.types";

/**
 * The profile form's six sections, in risk order.
 *
 * Identity first — the fields the operator came here to change. Registration
 * **last and alone**, because `pan_number` is the one genuinely sensitive value
 * on the screen and highest-risk-last is the rule (`DESIGN.md` Layer 2).
 *
 * `pan_number` carries **no pattern**. `company` documents no format validation
 * for it (open question 20), and a guess — nine digits, a prefix, a checksum —
 * would reject a valid PAN with no way around it on this screen.
 *
 * The descriptions on `latitude`/`longitude` and `traffic_note` say how the
 * value is actually obtained rather than restating the label: nobody types a
 * six-decimal coordinate from memory, and "traffic note" says nothing at all
 * until you have seen an example.
 */
export function ProfileFields({
  media,
  updatedAt,
  pendingFiles,
  onPick,
  mediaErrors,
  disabled,
}: ProfileFieldsProps) {
  const { form } = useFormInstance<ProfileFormValues>();

  return (
    <Stack gap="xl">
      <FormSection title="Identity">
        <TextInput
          label="Store name"
          placeholder="Microworld"
          required
          {...form.getInputProps("name")}
        />
        <TextInput
          label="Tagline"
          placeholder="काठमाडौंको भरपर्दो टेक पसल"
          {...form.getInputProps("tagline")}
        />
        <Textarea
          autosize
          label="About the store"
          minRows={4}
          {...form.getInputProps("description")}
        />
      </FormSection>

      <FormSection description={MEDIA_SECTION_NOTE} title="Logos and hero">
        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="lg">
          {MEDIA_SLOTS.map((slot) => (
            <MediaSlot
              description={slot.description}
              disabled={disabled}
              error={mediaErrors[slot.field]}
              field={slot.field}
              key={slot.field}
              label={slot.label}
              maxBytes={slot.maxBytes}
              onPick={onPick}
              path={media[slot.field]}
              pending={pendingFiles[slot.field]}
              preview={slot.preview}
              updatedAt={updatedAt}
            />
          ))}
        </SimpleGrid>
      </FormSection>

      <FormSection title="Contact">
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          <TextInput
            autoComplete="email"
            label="Contact email"
            placeholder="hello@microworld.com.np"
            type="email"
            {...form.getInputProps("contact_email")}
          />
          <TextInput
            label="Support email"
            placeholder="support@microworld.com.np"
            type="email"
            {...form.getInputProps("support_email")}
          />
        </SimpleGrid>

        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          <TextInput
            inputMode="tel"
            label="Main phone"
            placeholder="9801234567"
            {...form.getInputProps("phone_primary")}
          />
          <TextInput
            inputMode="tel"
            label="Second phone"
            placeholder="01-5432100"
            {...form.getInputProps("phone_secondary")}
          />
        </SimpleGrid>
      </FormSection>

      <FormSection title="Finding the shop">
        <Textarea
          autosize
          label="Address"
          minRows={2}
          placeholder="Kumaripati, Lalitpur — first floor, above the pharmacy"
          {...form.getInputProps("address")}
        />

        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          <TextInput
            description="From Google Maps: right-click the shop, then copy the pair."
            inputMode="decimal"
            label="Latitude"
            placeholder="27.704300"
            {...form.getInputProps("latitude")}
          />
          <TextInput
            inputMode="decimal"
            label="Longitude"
            placeholder="85.316400"
            {...form.getInputProps("longitude")}
          />
        </SimpleGrid>

        <TextInput
          description="Parking, which lane to use, which side of the building."
          label="Getting here"
          {...form.getInputProps("traffic_note")}
        />
      </FormSection>

      <FormSection title="Social">
        <TextInput
          label="Facebook"
          placeholder="https://facebook.com/microworldnp"
          type="url"
          {...form.getInputProps("facebook_url")}
        />
        <TextInput
          label="Instagram"
          placeholder="https://instagram.com/microworldnp"
          type="url"
          {...form.getInputProps("instagram_url")}
        />
        <TextInput
          label="TikTok"
          placeholder="https://tiktok.com/@microworldnp"
          type="url"
          {...form.getInputProps("tiktok_url")}
        />
      </FormSection>

      <FormSection description="Never shown publicly." title="Registration">
        <TextInput
          label="PAN number"
          placeholder="301234567"
          w={180}
          {...form.getInputProps("pan_number")}
        />
        <Text c="dimmed" size="xs">
          Stored for invoicing. It is not on the storefront and not in any
          public response.
        </Text>
      </FormSection>
    </Stack>
  );
}
