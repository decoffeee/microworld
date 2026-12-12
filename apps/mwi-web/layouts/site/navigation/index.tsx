"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ActionIcon,
  Box,
  Burger,
  Button,
  Container,
  Grid,
  Group,
  Text,
  UnstyledButton,
  spotlight,
  useDisclosure,
  useMantineTheme,
  useMediaQuery,
} from "@peppermint/ui";
import { MagnifyingGlassIcon, StorefrontIcon } from "@peppermint/ui/icons";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_PAGES, STORE_MAP_URL } from "@/config/navigation";
import { HERO, LAYOUT } from "@/config/theme/tokens";
import { useStoreContact } from "@/modules/company";
import { MegaMenu } from "./megamenu";
import { MobileMenu } from "./mobile-menu";
import { useNavCategories } from "./navigation.hooks";
import { NavSearch } from "./search";

/** Shown until the store profile has phone numbers. */
const FALLBACK_PHONES = "+977-9813412345 , 9831412312";

/**
 * True while the nav is sitting over the home hero film.
 *
 * It watches the hero element itself rather than a scroll offset, so the
 * hand-off happens exactly when the hero's bottom edge passes under the bar,
 * whatever height the hero ends up being.
 */
function useOverHero() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [heroInView, setHeroInView] = useState(true);

  useEffect(() => {
    if (!isHome) return;

    const hero = document.getElementById(HERO.sectionId);
    if (!hero) return;

    const observer = new IntersectionObserver(
      ([entry]) => setHeroInView(entry.isIntersecting),
      { rootMargin: `-${LAYOUT.navHeight}px 0px 0px 0px` },
    );
    observer.observe(hero);

    return () => observer.disconnect();
  }, [isHome]);

  /* Derived rather than stored, so leaving the home page needs no extra
     state write — there is simply no hero to be over. */
  return isHome && heroInView;
}

export function Navigation() {
  const overHero = useOverHero();
  const [openId, setOpenId] = useState<string | null>(null);
  const navCategories = useNavCategories(openId);
  const contact = useStoreContact();
  const theme = useMantineTheme();
  const [menuOpened, { toggle: toggleMenu, close: closeMenu }] =
    useDisclosure(false);
  /* The drawer belongs to the narrow bar: widening past `lg` closes it rather
     than leave a scroll-locked page behind a hidden burger. */
  const isWide = useMediaQuery(`(min-width: ${theme.breakpoints.lg})`);
  const mobileMenuOpened = menuOpened && !isWide;

  const close = useCallback(() => setOpenId(null), []);

  useEffect(() => {
    if (!openId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openId, close]);

  /**
   * The translucent treatment only holds while the bar is alone over the film.
   * With a menu open the bar and its panel have to read as one solid sheet.
   */
  const transparent = overHero && !openId;
  const textColor = transparent ? "white" : undefined;

  const openCategory =
    navCategories.find((category) => category.id === openId) ?? null;

  const phones =
    contact.phones.length > 0 ? contact.phones.join(" , ") : FALLBACK_PHONES;

  return (
    <nav
      onMouseLeave={close}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: LAYOUT.navZIndex,
        width: "100%",
        background: transparent ? "rgba(17, 17, 17, 0.14)" : "var(--bg-main)",
        backdropFilter: transparent ? "blur(16px) saturate(140%)" : "none",
        WebkitBackdropFilter: transparent
          ? "blur(16px) saturate(140%)"
          : "none",
        borderBottom: `var(--border-width) solid ${
          transparent ? "rgba(255, 255, 255, 0.16)" : "rgba(17, 17, 17, 0.08)"
        }`,
        transition:
          "background 300ms ease, border-color 300ms ease, backdrop-filter 300ms ease",
      }}
    >
      {/* Clips the grid's gutters without trapping the menu panel below. */}
      <Box style={{ overflow: "hidden" }}>
        <Container p={0}>
          <Grid>
            <Grid.Col pl="md" span={{ base: 7, lg: 3 }}>
              <Group
                gap={4}
                h={LAYOUT.navHeight}
                wrap="nowrap"
                onMouseEnter={close}
              >
                <Box
                  component={Link}
                  href="/"
                  style={{ color: "inherit", textDecoration: "none" }}
                >
                  <Text size="sm" fw={600} c={textColor}>
                    microworld.
                  </Text>
                </Box>
                <Text
                  size="sm"
                  opacity={0.8}
                  c={transparent ? "white" : "brand.6"}
                  visibleFrom="xs"
                >
                  your tech arsenal.
                </Text>
              </Group>
            </Grid.Col>

            <Grid.Col span={{ base: 6, lg: 6 }} visibleFrom="lg">
              <Group
                justify="center"
                h={LAYOUT.navHeight}
                gap="md"
                wrap="nowrap"
              >
                {/* The department menus give way first when the row runs out
                    of room, so the page links and search are never clipped. */}
                <Group
                  gap="md"
                  wrap="nowrap"
                  h={LAYOUT.navHeight}
                  style={{ minWidth: 0, overflow: "hidden" }}
                >
                  {navCategories.map((category) => (
                    <UnstyledButton
                      key={category.id}
                      h={LAYOUT.navHeight}
                      aria-expanded={openId === category.id}
                      aria-haspopup="true"
                      onMouseEnter={() => setOpenId(category.id)}
                      onFocus={() => setOpenId(category.id)}
                      onClick={() =>
                        setOpenId(openId === category.id ? null : category.id)
                      }
                    >
                      <Text size="xs" c={textColor} className="mwi-nav-link">
                        {category.label}
                      </Text>
                    </UnstyledButton>
                  ))}
                </Group>

                <Group gap="md" wrap="nowrap" style={{ flexShrink: 0 }}>
                  {NAV_PAGES.map((page) => (
                    <Box
                      key={page.href}
                      component={Link}
                      href={page.href}
                      onMouseEnter={close}
                      style={{ color: "inherit", textDecoration: "none" }}
                    >
                      <Text size="xs" c={textColor} className="mwi-nav-link">
                        {page.label}
                      </Text>
                    </Box>
                  ))}

                  <Box onMouseEnter={close}>
                    <NavSearch transparent={transparent} />
                  </Box>
                </Group>
              </Group>
            </Grid.Col>

            <Grid.Col span={{ base: 5, lg: 3 }}>
              <Group
                justify="right"
                h={LAYOUT.navHeight}
                gap="xs"
                wrap="nowrap"
                onMouseEnter={close}
              >
                <Text visibleFrom="lg" size="xs" c={textColor}>
                  {phones}
                </Text>
                {/* Below `lg` the centre column is hidden: search and the
                    menu move here. The Spotlight itself stays mounted by
                    `NavSearch` — it renders in a portal, so it opens from
                    this trigger too. */}
                <ActionIcon
                  hiddenFrom="lg"
                  variant="subtle"
                  color={transparent ? "gray.0" : "dark"}
                  aria-label="Search the catalogue"
                  onClick={spotlight.open}
                >
                  <MagnifyingGlassIcon weight="bold" />
                </ActionIcon>
                <Burger
                  hiddenFrom="lg"
                  size="sm"
                  color={transparent ? "white" : undefined}
                  opened={mobileMenuOpened}
                  onClick={toggleMenu}
                  aria-label={mobileMenuOpened ? "Close menu" : "Open menu"}
                  aria-expanded={mobileMenuOpened}
                />
                <Button
                  component="a"
                  href={contact.mapUrl ?? STORE_MAP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  h={LAYOUT.navHeight}
                  aria-label="Visit Store"
                  leftSection={<StorefrontIcon weight="fill" aria-hidden />}
                >
                  {/* Icon-only on the narrowest screens, where the burger
                      and search need the room. */}
                  <Box component="span" visibleFrom="xs">
                    Visit Store
                  </Box>
                </Button>
              </Group>
            </Grid.Col>
          </Grid>
        </Container>
      </Box>

      <MegaMenu category={openCategory} onNavigate={close} />

      <MobileMenu
        opened={mobileMenuOpened}
        onClose={closeMenu}
        categories={navCategories}
        phones={phones}
      />
    </nav>
  );
}
