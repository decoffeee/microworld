"use client";

import { useRouter } from "next/navigation";

import { FormShell, FormWrapper, ModuleErrorBoundary } from "@peppermint/admin";
import { Box, VisuallyHidden, notifications } from "@peppermint/ui";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { getApiErrorMessage } from "@/lib/api";
import { SLUG_PATTERN } from "@/lib/slug";

import { ProductIdentityFields } from "../../components/product-identity-fields";
import * as api from "../../products.api";
import { productKeys } from "../../products.keys";
import type { ProductNewFormValues } from "../../products.types";

/**
 * `/catalogue/products/new` — four fields, `POST /products/` creates a
 * **draft**. Everything else is a separate call against the new id
 * (`forms.md` §1) — "new product" is honestly a 30-second act, and the
 * operator comes back tomorrow when the photos arrive.
 */
const schema = z.object({
  name: z.string().trim().min(1, "Give the product a name."),
  slug: z
    .string()
    .trim()
    .min(1, "Give the product a slug.")
    .regex(SLUG_PATTERN, "Lowercase letters, numbers and hyphens only."),
  brand: z.string().min(1, "Choose a brand."),
  category: z.string().min(1, "Choose a category."),
});

const EMPTY_VALUES: ProductNewFormValues = {
  name: "",
  slug: "",
  brand: "",
  category: "",
};

export function ModuleProductNew() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return (
    <ModuleErrorBoundary moduleName="New product">
      <VisuallyHidden component="h1">New product</VisuallyHidden>
      {/* FormShell's fixed header / scrolling body / fixed footer needs a
          bounded flex column (`FormShell.md`). */}
      <Box
        style={{
          display: "flex",
          flex: 1,
          flexDirection: "column",
          minHeight: 0,
        }}
      >
        <FormWrapper<ProductNewFormValues>
          hasDirtCheck
          finalSubmitFn={async (values) => {
            try {
              const created = await api.createProduct(values);
              await queryClient.invalidateQueries({
                queryKey: productKeys.lists(),
              });
              notifications.show({
                color: "ink",
                title: "Draft created",
                message: `${created.name} is saved as a draft.`,
              });
              router.push(`/catalogue/products/${created.id}`);
              return { ok: true };
            } catch (error) {
              return { ok: false, message: getApiErrorMessage(error) };
            }
          }}
          initial={EMPTY_VALUES}
          validation={[schema]}
        >
          <FormShell
            description="All four are needed to create the draft. Everything else comes after."
            submitLabel="Create draft"
            title="New product"
            onBack={() => router.push("/catalogue/products")}
            onCancel={() => router.push("/catalogue/products")}
          >
            <ProductIdentityFields />
          </FormShell>
        </FormWrapper>
      </Box>
    </ModuleErrorBoundary>
  );
}

export default ModuleProductNew;
