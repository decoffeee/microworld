"use client";

import Link from "next/link";

import {
  booleanColumn,
  FormWrapper,
  ModalTableShell,
  useFormControls,
  useFormInstance,
  type DataTableShellColumn,
  type ModalFormComponentProps,
} from "@peppermint/admin";
import {
  Box,
  Button,
  FileInput,
  Group,
  Stack,
  Switch,
  Text,
  Textarea,
  TextInput,
} from "@peppermint/ui";
import {
  CheckCircleIcon,
  HashIcon,
  ImageIcon,
  PackageIcon,
  SealCheckIcon,
  UploadSimpleIcon,
} from "@peppermint/ui/icons";
import { z } from "zod";

import { AuthedImage, SlugField } from "@/components";
import { SLUG_HINT, SLUG_PATTERN } from "@/lib/slug";
import { useCanUse } from "@/lib/superadmin";

import {
  createBrand,
  listBrands,
  removeBrand,
  updateBrand,
} from "../../taxonomy.api";
import {
  IN_USE_BLOCKERS,
  taxonomyErrorCode,
  taxonomyRefusalFor,
} from "../../taxonomy.constants";
import { brandKeys } from "../../taxonomy.keys";
import type { Brand, BrandFormValues } from "../../taxonomy.types";
import type { BrandFieldsProps } from "./brands-tab.types";
import { openDeleteBlockedDialog } from "../delete-blocked-dialog";
import { SeoFields } from "../seo-fields";

import "@peppermint/ui/styles/datatable.css";

/** A logo is **≤ 2 MB** — the *logo* limit. A product image is 5 MB. */
const LOGO_MAX_BYTES = 2 * 1024 * 1024;
const LOGO_ACCEPT = "image/jpeg,image/png,image/webp";
const LOGO_PREVIEW = 28;

/**
 * Brands — the manufacturers, and their logos.
 *
 * The same `ModalTableShell` shape as departments, with one thing departments
 * does not have: a file.
 *
 * ## The logo is never read from the row's own field
 *
 * `Brand.logo` is a **storage path, not a URL** (§4) — `"brands/asus.png"` — and
 * putting it in an `<img src>` produces a broken image. The bytes come from
 * `/inventory/brands/<id>/logo/`, which is a separate media route.
 *
 * ## An inactive brand's logo 404s
 *
 * §7: *"deactivating a brand also 404s its public logo endpoint."* So the cell
 * must not request it for an inactive row — otherwise every hidden brand shows
 * a broken image, and the operator learns to distrust the column. The preview is
 * rendered only when the brand is active **and** has a logo; otherwise the cell
 * says which of the two is missing.
 *
 * ## `logo: null` means unchanged, not cleared
 *
 * There is no way to clear a logo through this API, so the file input's empty
 * state cannot mean "remove it". The form says so, and `taxonomy.api.ts` only
 * sends multipart when a `File` is actually present.
 *
 * ### Output contract
 *
 * Loading, empty, no-results and request-failed are `DataTableShell`'s.
 * Pending-mutation is the modal's submit. Permission-denied is the absent delete
 * button. A rejected file is a `VALIDATION_ERROR` on the field, from the server
 * — and caught client-side first, because a 2 MB ceiling is checkable here.
 */
export function BrandsTab() {
  const canDelete = useCanUse("inventory.brand.delete");

  return (
    <ModalTableShell<Brand, BrandFormValues>
      columns={COLUMNS}
      createFormComponent={BrandForm}
      createModalTitle="New brand"
      dataKey="data"
      editFormComponent={BrandForm}
      editModalTitle="Edit brand"
      getErrorMessage={taxonomyRefusalFor}
      linkComponent={Link}
      moduleInfo={{
        name: "brand",
        label: "Brands",
        description: "Who makes the things the shop sells.",
      }}
      queryGetFn={async () => ({ data: await listBrands() })}
      queryKey={brandKeys.lists()}
      onCreateApi={(values) => createBrand(values)}
      onEditApi={(values, record) => updateBrand(record.id, values)}
      {...(canDelete
        ? { onDeleteApi: (id: string | number) => deleteOne(String(id)) }
        : {})}
    />
  );
}

async function deleteOne(id: string): Promise<void> {
  try {
    await removeBrand(id);
  } catch (error) {
    if (taxonomyErrorCode(error) === "INVENTORY_BRAND_IN_USE") {
      openDeleteBlockedDialog({
        resource: "Brand",
        name: "This brand",
        blocker: IN_USE_BLOCKERS.INVENTORY_BRAND_IN_USE ?? "it is in use",
      });
    }
    throw error;
  }
}

const COLUMNS: DataTableShellColumn<Brand>[] = [
  {
    accessor: "logo_url",
    title: "Logo",
    icon: ImageIcon,
    width: 80,
    // `logo_url` is versioned, so a replaced logo is never served stale. An
    // inactive brand's logo endpoint 404s — show the word, not a broken image.
    render: (row) =>
      row.logo_url && row.is_active ? (
        <AuthedImage
          alt={`${row.name} logo`}
          fit="contain"
          height={LOGO_PREVIEW}
          src={row.logo_url}
          width={LOGO_PREVIEW * 2}
        />
      ) : (
        <Text c="dimmed" fz="xs">
          {row.logo_url ? "Hidden" : "—"}
        </Text>
      ),
  },
  { accessor: "name", title: "Brand", icon: SealCheckIcon, sortable: true },
  {
    accessor: "slug",
    title: "Slug",
    icon: HashIcon,
    render: (row) => (
      <Box component="span" ff="var(--font-mono)" fz="xs">
        {row.slug}
      </Box>
    ),
  },
  {
    accessor: "product_count",
    title: "Products",
    icon: PackageIcon,
    sortable: true,
    textAlign: "right",
  },
  {
    ...booleanColumn<Brand>({
      accessor: "is_active",
      title: "On the shop",
      trueLabel: "Showing",
      falseLabel: "Hidden",
      withIcon: true,
    }),
    icon: CheckCircleIcon,
  },
];

const schema = z.object({
  name: z.string().trim().min(1, "Give the brand a name."),
  slug: z
    .string()
    .trim()
    .min(1, "Give the brand a slug.")
    .regex(SLUG_PATTERN, SLUG_HINT),
  description: z.string(),
  meta_title: z.string().max(70, "Keep it to 70 characters."),
  meta_description: z.string().max(160, "Keep it to 160 characters."),
  is_active: z.boolean(),
  remove_logo: z.boolean(),
  // The 2 MB ceiling and the format are both checkable here, so they are —
  // a rejection after an upload is a wasted wait on a shop's connection.
  logo: z
    .union([z.instanceof(File), z.null()])
    .refine((file) => !file || file.size <= LOGO_MAX_BYTES, {
      message: "A logo must be 2 MB or smaller.",
    })
    .refine((file) => !file || LOGO_ACCEPT.includes(file.type), {
      message: "A logo must be a JPEG, PNG or WEBP image.",
    }),
});

function BrandForm({
  initialValues,
  onSubmit,
  isLoading,
}: ModalFormComponentProps<Brand, BrandFormValues>) {
  return (
    <FormWrapper<BrandFormValues>
      initial={{
        name: initialValues?.name ?? "",
        slug: initialValues?.slug ?? "",
        description: initialValues?.description ?? "",
        meta_title: initialValues?.meta_title ?? "",
        meta_description: initialValues?.meta_description ?? "",
        is_active: initialValues?.is_active ?? true,
        // Always null, even on an edit of a brand that has one. A `File` is the
        // only thing this field can hold, and the existing logo is not one —
        // null means "leave it alone", which is the correct default.
        logo: null,
        remove_logo: false,
      }}
      validation={[schema]}
      finalSubmitFn={async (values) => {
        onSubmit(values);
        return { ok: true };
      }}
    >
      <BrandFields
        existingLogoUrl={initialValues?.logo_url ?? null}
        isLoading={isLoading}
      />
    </FormWrapper>
  );
}

function BrandFields({ existingLogoUrl, isLoading }: BrandFieldsProps) {
  const { form } = useFormInstance<BrandFormValues>();
  const { handleSubmit } = useFormControls();
  const hasExistingLogo = Boolean(existingLogoUrl);
  const removing = Boolean(form.values.remove_logo) && !form.values.logo;

  return (
    <Box p="md">
      <Stack gap="sm">
        <TextInput
          autoFocus
          disabled={isLoading}
          label="Name"
          placeholder="Asus"
          {...form.getInputProps("name")}
        />

        <SlugField disabled={isLoading} sourceField="name" />

        {existingLogoUrl ? (
          <Group gap="sm">
            <AuthedImage
              alt="Current logo"
              fit="contain"
              height={40}
              src={existingLogoUrl}
              width={96}
            />
            <Switch
              disabled={isLoading || Boolean(form.values.logo)}
              label="Remove the logo"
              {...form.getInputProps("remove_logo", { type: "checkbox" })}
            />
          </Group>
        ) : null}

        <FileInput
          accept={LOGO_ACCEPT}
          clearable
          description={
            hasExistingLogo
              ? "JPEG, PNG or WEBP, up to 2 MB. Leaving this empty keeps the current logo."
              : "JPEG, PNG or WEBP, up to 2 MB."
          }
          disabled={isLoading || removing}
          label={hasExistingLogo ? "Replace the logo" : "Logo"}
          leftSection={<UploadSimpleIcon aria-hidden size={14} />}
          placeholder={
            hasExistingLogo ? "Keep the current logo" : "Choose a file"
          }
          {...form.getInputProps("logo")}
        />

        <Textarea
          autosize
          disabled={isLoading}
          label="Description"
          minRows={2}
          {...form.getInputProps("description")}
        />

        <SeoFields disabled={isLoading} />

        <Switch
          checked={Boolean(form.values.is_active)}
          description="Hiding a brand also hides its logo from the shop. Its products stay where they are."
          disabled={isLoading}
          label="Show on the shop"
          onChange={(event) =>
            form.setFieldValue("is_active", event.currentTarget.checked)
          }
        />

        <Group justify="flex-end">
          <Button loading={isLoading} onClick={handleSubmit} size="xs">
            Save
          </Button>
        </Group>
      </Stack>
    </Box>
  );
}
