"use client";

import { FormSection, useFormInstance } from "@peppermint/admin";
import { SimpleGrid, Stack, Switch, Textarea, TextInput } from "@peppermint/ui";

import { MediaSlot } from "@/components";

import {
  FOOTER_SECTION_NOTE,
  MAP_URL_HINT,
  MEDIA_SECTION_NOTE,
  MEDIA_SLOTS,
  WHATSAPP_HINT,
} from "../../company.constants";
import type { ProfileFormValues } from "../../company.types";
import type { ProfileFieldsProps } from "./profile-fields.types";

/**
 * The profile form's six sections, in risk order.
 *
 * Identity first — the fields the operator came here to change. The footer
 * registration block (PAN + VAT) last, because it is printed on every page of
 * the storefront and is the one a wrong value is most visible in.
 *
 * `pan_number` carries **no pattern**. `company` documents no format validation
 * for it (≤ 20 ASCII only), and a guess — nine digits, a prefix, a checksum —
 * would reject a valid PAN with no way around it on this screen.
 *
 * **The images are not form values.** Each is its own `PATCH` (core refuses
 * two files in one request), so a slot saves when a file is chosen and the
 * section note says so.
 *
 * The descriptions on `latitude`/`longitude` and `traffic_note` say how the
 * value is actually obtained rather than restating the label: nobody types a
 * six-decimal coordinate from memory, and "traffic note" says nothing at all
 * until you have seen an example.
 */
export function ProfileFields({
  media,
  onUpload,
  onRemove,
  pendingField,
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
              disabled={
                disabled ||
                (pendingField !== null && pendingField !== slot.field)
              }
              error={mediaErrors[slot.field]}
              fit="contain"
              ground={slot.preview}
              key={slot.field}
              label={slot.label}
              maxBytes={slot.maxBytes}
              onRemove={() => onRemove(slot.field)}
              onUpload={(file) => onUpload(slot.field, file)}
              pending={pendingField === slot.field}
              previewHeight={100}
              previewWidth="100%"
              url={media[slot.field]}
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

        <TextInput
          description={WHATSAPP_HINT}
          inputMode="tel"
          label="WhatsApp number"
          placeholder="+9779801234567"
          w={{ base: "100%", sm: 280 }}
          {...form.getInputProps("whatsapp_number")}
        />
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
          description={MAP_URL_HINT}
          label="Map link"
          placeholder="https://maps.app.goo.gl/…"
          type="url"
          {...form.getInputProps("map_url")}
        />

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

      <FormSection description={FOOTER_SECTION_NOTE} title="Registration">
        <TextInput
          label="PAN number"
          placeholder="301234567"
          w={180}
          {...form.getInputProps("pan_number")}
        />
        <Switch
          description="Prints “VAT registered” beside the PAN."
          label="VAT registered"
          {...form.getInputProps("vat_registered", { type: "checkbox" })}
        />
      </FormSection>
    </Stack>
  );
}
