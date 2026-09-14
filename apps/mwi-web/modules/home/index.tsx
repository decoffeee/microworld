"use client";

import { Intro } from "@/components/Intro";
import { HomeCategory } from "./sections/category";
import { HomeDifference } from "./sections/difference";
import { HomeFeatured } from "./sections/featured";
import { HomeHero } from "./sections/hero";
import { HomePopular } from "./sections/popular";
import { HomeSale } from "./sections/sale";
import { HomeQuickLinks } from "./sections/quicklinks";

export function ModuleHome() {
  return (
    <>
      <Intro />
      <HomeHero />
      <HomeFeatured />
      <HomeSale />
      <HomePopular />
      <HomeCategory />
      <HomeDifference />
    </>
  );
}
