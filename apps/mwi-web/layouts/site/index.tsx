"use client";

import {
  Box,
  Container,
  Divider,
  Grid,
  Group,
  Stack,
  Text,
} from "@peppermint/ui";
import { ArrowUpRightIcon, StarIcon } from "@peppermint/ui/icons";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Reveal } from "@/components/Reveal";
import { Section } from "@/components/Section";
import { NAV_PAGES } from "@/config/navigation";
import { LAYOUT, SPACING } from "@/config/theme/tokens";
import { useStoreContact } from "@/modules/company";
import { Navigation } from "./navigation";

/** Shown until the store profile has its own (D5: text only, no links). */
const FALLBACK_PHONE = "+977-9812341234";
const FALLBACK_EMAIL = "info@microworld.com.np";

const TERMS_TEXT =
  'Subject to credit approval. The cost of AirPods Pro 3, for purposes of this offer, does not include applicable taxes, fees, or other charges. Offer may be modified at any time and is not available to applicants who have had this card or who have another pending or approved application for the card. New Apple Card account owners who (1) first open a new Apple Card account and (2) then use it to buy AirPods Pro 3 directly from Apple, May 18, 2025, through June 15, 2026 ("Qualifying Period"), will qualify to earn up to $250 total Bonus Daily Cash after meeting the following spend requirements: beginning July 1, 2026, through April 30, 2027 ("Offer Period"), earn $25 Bonus Daily Cash each month when you use your new Apple Card to make a minimum of ten (10) purchases of any dollar amount ("Qualifying Purchases"). AirPods Pro 3 purchases must be made directly from Apple (online or in an Apple Store) using the new Apple Card. Refurbished products, other AirPods models, purchases from third-party retailers, international purchases, and purchases for business purposes such as company bulk orders are excluded. All AirPods Pro 3 payment options from Apple using Apple Card are eligible for this offer including pay in full or financing via Apple Card Monthly Installments, and regardless of whether a trade-in value was applied to reduce the purchase cost. The qualifying AirPods Pro 3 purchase cannot be made entirely with an Apple Gift Card or Apple Account balance. The AirPods Pro 3 purchase does not count toward the ten (10) Qualifying Purchases required in any month during Offer Period. Returning the qualifying AirPods Pro 3 purchase may result in forfeiture of eligibility for this offer.';

export function LayoutSite({ children }: { children: React.ReactNode }) {
  /**
   * The home hero runs full-bleed under the fixed nav. Every other page starts
   * with ordinary content, so it reserves the nav's height instead.
   */
  const pathname = usePathname();
  const isFullBleedTop = pathname === "/";
  const contact = useStoreContact();

  return (
    <>
      <Navigation />

      {!isFullBleedTop && <Box h={LAYOUT.navHeight} />}

      {children}

      <Section variant="page">
        <Divider mb={SPACING.sectionPy} />

        <Stack gap={SPACING.stackGap}>
          <Reveal>
            <Text
              size="xs"
              opacity={0.6}
              ta="justify"
              style={{
                color: "var(--mantine-color-gray-7)",
              }}
            >
              {TERMS_TEXT}
            </Text>
          </Reveal>
        </Stack>
      </Section>

      <footer
        style={{
          backgroundImage:
            "url(https://images.pexels.com/photos/7640905/pexels-photo-7640905.jpeg)",
          backgroundSize: "cover",
          backgroundColor: "var(--mantine-color-dark-9)",
          padding: "var(--mantine-spacing-xl)",
        }}
      >
        <Container py={SPACING.sectionPy}>
          <Grid>
            <Grid.Col span={{ base: 12, lg: 6 }}>
              <Reveal>
                <Stack gap="xs" pt={{ base: 0, lg: 50 }}>
                  <Group px={{ base: 0, lg: "xl" }}>
                    <StarIcon size={12} weight="fill" color="white" />
                    <Text size="xs" c="gray.0">
                      Get in touch.
                    </Text>
                  </Group>

                  <Text
                    p={{ base: 0, lg: "xl" }}
                    ff="var(--font-heading)"
                    c="gray.0"
                    fz={{ base: "1.35rem", sm: "1.65rem", lg: "2rem" }}
                    lh={1.3}
                  >
                    Talk to experts before you buy.{" "}
                    <span
                      style={{
                        opacity: 0.56,
                      }}
                    >
                      We’ll help you find the for your needs, budget, and setup,
                      without the jargon overload. right product.
                    </span>
                  </Text>
                </Stack>
              </Reveal>
            </Grid.Col>
          </Grid>

          <Reveal>
            <Box mt={50} p={{ base: 0, lg: "xl" }}>
              <Text ff="var(--font-heading)" opacity={0.5} c="gray.0" size="xs">
                Contact microworld at:
              </Text>

              <Group justify="space-between" gap="md">
                <Group>
                  <Group gap="xs">
                    <Text
                      ff="var(--font-heading)"
                      c="gray.0"
                      fz={{ base: "sm", lg: "lg" }}
                    >
                      {contact.phones[0] ?? FALLBACK_PHONE}
                    </Text>
                    <ArrowUpRightIcon color="white" />
                  </Group>

                  <Group gap="xs">
                    <Text
                      ff="var(--font-heading)"
                      c="gray.0"
                      fz={{ base: "sm", lg: "lg" }}
                    >
                      {contact.email ?? FALLBACK_EMAIL}{" "}
                    </Text>
                    <ArrowUpRightIcon color="white" />
                  </Group>
                </Group>

                <Group>
                  <Text
                    ff="var(--font-heading)"
                    c="gray.0"
                    fz={{ base: "sm", lg: "lg" }}
                  >
                    Instagram
                  </Text>
                  <Text
                    ff="var(--font-heading)"
                    c="gray.0"
                    fz={{ base: "sm", lg: "lg" }}
                  >
                    Facebook
                  </Text>
                  <Text
                    ff="var(--font-heading)"
                    c="gray.0"
                    fz={{ base: "sm", lg: "lg" }}
                  >
                    Whatsapp
                  </Text>
                  <Text
                    ff="var(--font-heading)"
                    c="gray.0"
                    fz={{ base: "sm", lg: "lg" }}
                  >
                    Google Map
                  </Text>
                </Group>
              </Group>
            </Box>
          </Reveal>

          <Reveal>
            <Box mt={50} p={{ base: 0, lg: "xl" }}>
              <Text
                c="gray.0"
                fz={{ base: "3rem", xs: "4.5rem", sm: "6rem", lg: "10rem" }}
                lh={1}
              >
                microworld.
              </Text>

              {/* The nav bar's page links show only on wide screens; this
                  row keeps them reachable at every width. */}
              <Group component="nav" aria-label="Site pages" mt="xl" gap="lg">
                {NAV_PAGES.map((page) => (
                  <Box
                    key={page.href}
                    component={Link}
                    href={page.href}
                    style={{ color: "inherit", textDecoration: "none" }}
                  >
                    <Text c="gray.0" size="sm" className="mwi-nav-link">
                      {page.label}
                    </Text>
                  </Box>
                ))}
              </Group>

              <Group mt="xl" justify="space-between" gap="xs">
                <Text c="gray.0" opacity={0.5} size="xs">
                  Copyright © 2026 Microworld. All rights reserved.
                </Text>

                <Text c="gray.0" opacity={0.5} size="xs">
                  Crafted under the streetlights of Kathmandu | vStudio.co
                </Text>
              </Group>
            </Box>
          </Reveal>
        </Container>
      </footer>
    </>
  );
}
