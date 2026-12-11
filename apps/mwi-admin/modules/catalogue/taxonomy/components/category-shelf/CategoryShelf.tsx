"use client";

import { useEffect, useState } from "react";

import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Group,
  Stack,
  Text,
  Title,
} from "@peppermint/ui";
import { Carousel } from "@peppermint/ui/carousel";
import {
  CaretLeftIcon,
  CaretRightIcon,
  PlusIcon,
  SquaresFourIcon,
  WarningIcon,
} from "@peppermint/ui/icons";

import { CategoryBranch } from "../category-branch";
import { CategoryCard } from "../category-card";
import type {
  CategoryShelfProps,
  ShelfHeaderProps,
} from "./CategoryShelf.types";

type EmblaApi = Parameters<
  NonNullable<React.ComponentProps<typeof Carousel>["getEmblaApi"]>
>[0];

/**
 * One department: a bordered card holding a carousel of its top-level
 * categories, with the open category's branch underneath.
 *
 * ## Why the department is the card
 *
 * A category's department is inherited down its branch and cannot differ from
 * its parent's. That makes the department a property of a whole group of
 * categories, so the group is what gets the edge.
 *
 * ## The controls are in the header, not over the slides
 *
 * Mantine's built-in controls float over the first and last visible card,
 * covering the controls on those cards. Ours sit beside the department's name.
 * They are disabled while there is nowhere to scroll, including when every
 * card already fits.
 */
export function CategoryShelf({
  department,
  roots,
  productTypes,
  handlers,
  openId,
  onToggleOpen,
  onAddRoot,
}: CategoryShelfProps) {
  const [embla, setEmbla] = useState<EmblaApi | null>(null);
  const { canPrev, canNext } = useScrollState(embla);
  const openRoot = roots.find((root) => root.id === openId) ?? null;

  return (
    <Card component="section" p="md" radius="sm" withBorder>
      <Stack gap="md">
        <ShelfHeader
          canNext={canNext}
          canPrev={canPrev}
          count={roots.length}
          department={department}
          onAddRoot={onAddRoot}
          onNext={() => embla?.scrollNext()}
          onPrev={() => embla?.scrollPrev()}
        />

        {roots.length === 0 ? (
          <Text c="dimmed" size="sm">
            No categories in this department yet.
          </Text>
        ) : (
          <Carousel
            emblaOptions={{ align: "start", containScroll: "trimSnaps" }}
            getEmblaApi={setEmbla}
            slideGap="md"
            slideSize={{ base: "100%", xs: "50%", lg: "33.3333%", xl: "25%" }}
            withControls={false}
          >
            {roots.map((root) => (
              <Carousel.Slide key={root.id}>
                <CategoryCard
                  handlers={handlers}
                  node={root}
                  onToggleOpen={onToggleOpen}
                  open={root.id === openId}
                  productTypes={productTypes}
                  siblings={roots}
                />
              </Carousel.Slide>
            ))}
          </Carousel>
        )}

        {openRoot ? (
          <CategoryBranch
            handlers={handlers}
            onClose={() => onToggleOpen(openRoot)}
            productTypes={productTypes}
            root={openRoot}
          />
        ) : null}
      </Stack>
    </Card>
  );
}

/**
 * Whether the carousel can scroll either way. Subscribes to Embla's own
 * events: a resize can change this without any slide changing.
 */
function useScrollState(embla: EmblaApi | null) {
  const [state, setState] = useState({ canPrev: false, canNext: false });

  useEffect(() => {
    if (!embla) return;
    const update = () =>
      setState({
        canPrev: embla.canScrollPrev(),
        canNext: embla.canScrollNext(),
      });
    update();
    embla.on("select", update).on("reInit", update).on("resize", update);
    return () => {
      embla.off("select", update).off("reInit", update).off("resize", update);
    };
  }, [embla]);

  return state;
}

function ShelfHeader({
  department,
  count,
  canPrev,
  canNext,
  onPrev,
  onNext,
  onAddRoot,
}: ShelfHeaderProps) {
  const name = department?.name ?? "Department missing";

  return (
    <Group justify="space-between" wrap="nowrap">
      <Group gap="xs" style={{ minWidth: 0 }} wrap="nowrap">
        <Text c={department ? "dimmed" : "red"} lh={0}>
          {department ? (
            <SquaresFourIcon aria-hidden size={16} />
          ) : (
            <WarningIcon aria-hidden size={16} />
          )}
        </Text>
        <Title order={2} size="h5" style={{ minWidth: 0 }}>
          {name}
        </Title>
        <Badge color="gray" size="sm" tt="none" variant="light">
          {count} {count === 1 ? "category" : "categories"}
        </Badge>
        {department && !department.is_active ? (
          <Badge color="gray" size="sm" tt="none" variant="outline">
            hidden
          </Badge>
        ) : null}
      </Group>

      <Group gap="xs" wrap="nowrap">
        <ActionIcon.Group>
          <ActionIcon
            aria-label={`Previous categories in ${name}`}
            disabled={!canPrev}
            onClick={onPrev}
            size="input-xs"
            variant="default"
          >
            <CaretLeftIcon aria-hidden size={14} />
          </ActionIcon>
          <ActionIcon
            aria-label={`Next categories in ${name}`}
            disabled={!canNext}
            onClick={onNext}
            size="input-xs"
            variant="default"
          >
            <CaretRightIcon aria-hidden size={14} />
          </ActionIcon>
        </ActionIcon.Group>
        {department ? (
          <Button
            leftSection={<PlusIcon aria-hidden size={14} />}
            onClick={() => onAddRoot(department.id)}
            size="xs"
            variant="default"
          >
            Add category
          </Button>
        ) : null}
      </Group>
    </Group>
  );
}
