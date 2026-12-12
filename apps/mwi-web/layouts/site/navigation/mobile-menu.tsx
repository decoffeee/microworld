"use client";

import Link from "next/link";
import {
  Accordion,
  Divider,
  Drawer,
  NavLink,
  Stack,
  Text,
} from "@peppermint/ui";

import { NAV_PAGES } from "@/config/navigation";

import type { MobileMenuProps } from "./navigation.types";

/**
 * The nav below `lg`, where the bar has no room for its links: the pages, then
 * each department's menu as an accordion. Every link closes the drawer, so the
 * next page never opens under it.
 */
export function MobileMenu({
  opened,
  onClose,
  categories,
  phones,
}: MobileMenuProps) {
  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="right"
      size="sm"
      title="Menu"
    >
      <Stack component="nav" aria-label="Site" gap="lg">
        <Stack gap={0}>
          {NAV_PAGES.map((page) => (
            <NavLink
              key={page.href}
              component={Link}
              href={page.href}
              label={page.label}
              onClick={onClose}
            />
          ))}
        </Stack>

        <Divider label="Shop by department" labelPosition="left" />

        <Accordion chevronPosition="right">
          {categories.map((category) => (
            <Accordion.Item key={category.id} value={category.id}>
              <Accordion.Control>{category.label}</Accordion.Control>
              <Accordion.Panel>
                <Stack gap="sm">
                  {category.columns.map((column) => (
                    <Stack key={column.title} gap={0}>
                      <Text size="xs" fw={600} c="dimmed" px="sm" pb={4}>
                        {column.title}
                      </Text>
                      {column.links.map((link) => (
                        <NavLink
                          key={`${link.label}-${link.href}`}
                          component={Link}
                          href={link.href}
                          label={link.label}
                          onClick={onClose}
                        />
                      ))}
                    </Stack>
                  ))}
                </Stack>
              </Accordion.Panel>
            </Accordion.Item>
          ))}
        </Accordion>

        <Text size="xs" c="dimmed">
          {phones}
        </Text>
      </Stack>
    </Drawer>
  );
}
