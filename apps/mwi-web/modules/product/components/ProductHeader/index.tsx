"use client";

import {
  Anchor,
  Breadcrumbs,
  Button,
  Container,
  Grid,
  Group,
  Image,
} from "@peppermint/ui";
import { ArrowLeftIcon } from "@peppermint/ui/icons";

import { useRouter } from "next/navigation";

import type { ProductHeaderProps } from "./ProductHeader.types";

export function ProductHeader({ product }: ProductHeaderProps) {
  const router = useRouter();

  return (
    <Container p={0}>
      <Grid gap={0}>
        <Grid.Col h={40} span={{ base: 6, lg: 11 }}>
          <Group>
            <Button
              size="xs"
              leftSection={<ArrowLeftIcon />}
              h={40}
              variant="light"
              onClick={() => router.back()}
            >
              Back to Explore
            </Button>
            <Breadcrumbs visibleFrom="lg">
              {(product.breadcrumbs ?? []).map((crumb, i) => (
                <Anchor
                  key={i}
                  href={crumb.href}
                  size="xs"
                  opacity={i < (product.breadcrumbs ?? []).length - 1 ? 0.6 : 1}
                >
                  {crumb.label}
                </Anchor>
              ))}
            </Breadcrumbs>
          </Group>
        </Grid.Col>
        <Grid.Col h={40} span={{ base: 6, lg: 1 }}>
          <Group justify="flex-end">
            <Image
              h={40}
              fit="contain"
              py={14}
              src={product.brandLogo}
              alt={product.brand}
            />
          </Group>
        </Grid.Col>
      </Grid>
    </Container>
  );
}
