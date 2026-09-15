"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { Box, Container, SimpleGrid, Stack, Text } from "@peppermint/ui";
import type { NavCategory } from "@/config/navigation";
import { LAYOUT, MOTION, TYPE } from "@/config/theme/tokens";

interface MegaMenuProps {
  /** The open category, or null when every menu is closed. */
  category: NavCategory | null;
  /** Called after a quick option is chosen, so the bar can close itself. */
  onNavigate: () => void;
}

/**
 * Full-width panel under the nav listing a category's quick options.
 *
 * It is always the solid page surface, never the hero's translucent bar — the
 * nav switches to its solid state whenever a menu is open so the two read as
 * one sheet.
 */
export function MegaMenu({ category, onNavigate }: MegaMenuProps) {
  const reducedMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {category && (
        <motion.div
          key={category.id}
          initial={reducedMotion ? false : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: MOTION.ease }}
          style={{
            position: "absolute",
            top: LAYOUT.navHeight,
            left: 0,
            right: 0,
            background: "var(--bg-main)",
            borderBottom:
              "var(--border-width) solid var(--mantine-color-gray-3)",
          }}
        >
          <Container py={{ base: "lg", lg: 48 }}>
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="xl">
              {category.columns.map((column) => (
                <Stack key={column.title} gap={column.lead ? "xs" : 8}>
                  <Text size="xs" opacity={TYPE.mutedOpacity} mb={4}>
                    {column.title}
                  </Text>

                  {column.links.map((link) => (
                    <Box
                      key={link.href}
                      component={Link}
                      href={link.href}
                      onClick={onNavigate}
                      style={{ color: "inherit", textDecoration: "none" }}
                    >
                      <Text
                        fz={column.lead ? { base: "md", lg: "1.5rem" } : "sm"}
                        lh={1.3}
                        className="mwi-nav-link"
                      >
                        {link.label}
                      </Text>
                    </Box>
                  ))}
                </Stack>
              ))}
            </SimpleGrid>
          </Container>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
