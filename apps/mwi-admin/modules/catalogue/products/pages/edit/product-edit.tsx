"use client";

import { useState } from "react";

import { useParams, useRouter } from "next/navigation";

import { ModuleErrorBoundary, StatusBadge } from "@peppermint/admin";
import {
  Anchor,
  Button,
  Group,
  Stack,
  Tabs,
  Text,
  Title,
  VisuallyHidden,
  modals,
} from "@peppermint/ui";
import "@peppermint/ui/styles/dropzone.css";
import {
  BookmarkSimpleIcon,
  ImageIcon,
  LinkSimpleIcon,
  PulseIcon,
  RowsIcon,
  SlidersHorizontalIcon,
} from "@peppermint/ui/icons";

import { useCanUse } from "@/lib/superadmin";

import { AttributesTab } from "../../components/attributes-tab";
import { BasicsTab } from "../../components/basics-tab";
import { openBlockedDialog } from "../../components/blocked-dialog";
import {
  ProductEditFailure,
  ProductEditLoading,
  ProductEditNotFound,
} from "../../components/product-edit-states";
import { PublishReadinessStrip } from "../../components/publish-readiness-strip";
import { RelatedTab } from "../../components/related-tab";
import { SpecificationsTab } from "../../components/specifications-tab";
import { VariantsTab } from "../../components/variants-tab";
import { ImagesTab } from "../../components/images-tab";
import {
  PRODUCT_STATUS_TONES,
  PUBLISH_CONSEQUENCE,
  PRODUCT_DELETE_CONSEQUENCE,
  PUBLISH_REQUIREMENT_IMAGE,
  PUBLISH_REQUIREMENT_VARIANT,
  productsErrorCode,
} from "../../products.constants";
import {
  useArchiveProduct,
  useDeleteProduct,
  usePublishProduct,
  useProduct,
} from "../../products.hooks";
import { publishBlockers } from "../../products.utils";

type TabKey =
  | "basics"
  | "variants"
  | "specifications"
  | "attributes"
  | "images"
  | "related";

const ICON = 14;

/**
 * `/catalogue/products/[id]` — the six-tab workbench.
 *
 * **No `FormShell`.** `forms.md` §0: six tabs write to six endpoints and no
 * call saves a product whole, so a single submit footer would promise
 * something the API cannot honour. The page is a header + readiness strip +
 * `Tabs`, and each panel owns its own write — a `FormWrapper` per form tab
 * (Basics, Specifications, Attributes), a table-plus-modal per collection tab
 * (Variants, Images, Related).
 */
export function ModuleProductEdit() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("basics");

  const { data: product, isLoading, isError, refetch } = useProduct(id);
  const canDeleteProduct = useCanUse("inventory.product.delete");

  const publish = usePublishProduct(id);
  const archive = useArchiveProduct(id);
  const deleteProduct = useDeleteProduct();

  if (isLoading) return <ProductEditLoading />;
  if (isError) return <ProductEditFailure onRetry={() => refetch()} />;
  if (!product) return <ProductEditNotFound />;

  const blockers = publishBlockers(product);

  const handlePublish = async () => {
    try {
      await publish.mutateAsync();
    } catch (error) {
      if (productsErrorCode(error) === "INVENTORY_PRODUCT_PUBLISH_BLOCKED") {
        openBlockedDialog({
          title: "Not ready to publish",
          // Each blocker deep-links to the tab that owns it (`decisions.md`
          // §7), so the dialog is the fix, not just the news.
          message: (
            <Stack gap={4}>
              <Text size="sm">This product still needs:</Text>
              {blockers.map((blocker) => (
                <Anchor
                  component="button"
                  key={blocker}
                  onClick={() => {
                    setTab(
                      blocker === PUBLISH_REQUIREMENT_VARIANT
                        ? "variants"
                        : "images",
                    );
                    modals.closeAll();
                  }}
                  size="sm"
                  type="button"
                >
                  {blocker === PUBLISH_REQUIREMENT_VARIANT
                    ? `${PUBLISH_REQUIREMENT_VARIANT} — go to Variants`
                    : `${PUBLISH_REQUIREMENT_IMAGE} — go to Images`}
                </Anchor>
              ))}
            </Stack>
          ),
          note: PUBLISH_CONSEQUENCE,
        });
      }
    }
  };

  const handleDelete = () => {
    modals.openConfirmModal({
      title: "Delete this product?",
      children: <Text size="sm">{PRODUCT_DELETE_CONSEQUENCE}</Text>,
      labels: { confirm: "Delete", cancel: "Cancel" },
      confirmProps: { color: "red" },
      styles: { inner: { padding: 16 } },
      onConfirm: async () => {
        try {
          await deleteProduct.mutateAsync(id);
          router.push("/catalogue/products");
        } catch (error) {
          if (productsErrorCode(error) === "INVENTORY_PRODUCT_DELETE_BLOCKED") {
            openBlockedDialog({
              title: "Can't delete this product",
              message:
                "It isn't a never-published draft, or it has stock movements on a variant.",
            });
          }
        }
      },
    });
  };

  return (
    <ModuleErrorBoundary moduleName="Product" resetKeys={[id, tab]}>
      <VisuallyHidden component="h1">{product.name}</VisuallyHidden>
      <Stack gap="md" p="lg">
        <Group justify="space-between" wrap="wrap">
          <Group gap="sm">
            <Title order={2} size="h3">
              {product.name}
            </Title>
            <StatusBadge tones={PRODUCT_STATUS_TONES} value={product.status} />
          </Group>
          <Group gap="xs">
            {product.status !== "published" ? (
              <Button
                loading={publish.isPending}
                onClick={handlePublish}
                size="xs"
              >
                Publish
              </Button>
            ) : null}
            {product.status === "published" ? (
              <Button
                loading={archive.isPending}
                onClick={() => archive.mutate()}
                size="xs"
                variant="light"
              >
                Archive
              </Button>
            ) : null}
            {canDeleteProduct ? (
              <Button
                color="red"
                onClick={handleDelete}
                size="xs"
                variant="subtle"
              >
                Delete…
              </Button>
            ) : null}
          </Group>
        </Group>

        <PublishReadinessStrip blockers={blockers} status={product.status} />

        <Tabs
          onChange={(value) => setTab((value as TabKey) ?? "basics")}
          value={tab}
        >
          <Tabs.List>
            <Tabs.Tab leftSection={<PulseIcon size={ICON} />} value="basics">
              Basics
            </Tabs.Tab>
            <Tabs.Tab
              leftSection={<SlidersHorizontalIcon size={ICON} />}
              value="variants"
            >
              Variants
            </Tabs.Tab>
            <Tabs.Tab
              leftSection={<RowsIcon size={ICON} />}
              value="specifications"
            >
              Specifications
            </Tabs.Tab>
            <Tabs.Tab
              leftSection={<BookmarkSimpleIcon size={ICON} />}
              value="attributes"
            >
              Attributes
            </Tabs.Tab>
            <Tabs.Tab leftSection={<ImageIcon size={ICON} />} value="images">
              Images
            </Tabs.Tab>
            <Tabs.Tab
              leftSection={<LinkSimpleIcon size={ICON} />}
              value="related"
            >
              Related
            </Tabs.Tab>
          </Tabs.List>

          {/* `keepMounted={false}` — same reasoning as taxonomy's tab host:
              six panels each own a query and, for three of them, a form; all
              six mounted at once would fire every tab's fetch on first paint. */}
          <Tabs.Panel keepMounted={false} pt="md" value="basics">
            <BasicsTab key={product.id} product={product} />
          </Tabs.Panel>
          <Tabs.Panel keepMounted={false} pt="md" value="variants">
            <VariantsTab product={product} />
          </Tabs.Panel>
          <Tabs.Panel keepMounted={false} pt="md" value="specifications">
            <SpecificationsTab key={product.id} product={product} />
          </Tabs.Panel>
          <Tabs.Panel keepMounted={false} pt="md" value="attributes">
            <AttributesTab key={product.id} product={product} />
          </Tabs.Panel>
          <Tabs.Panel keepMounted={false} pt="md" value="images">
            <ImagesTab product={product} />
          </Tabs.Panel>
          <Tabs.Panel keepMounted={false} pt="md" value="related">
            <RelatedTab product={product} />
          </Tabs.Panel>
        </Tabs>
      </Stack>
    </ModuleErrorBoundary>
  );
}

export default ModuleProductEdit;
