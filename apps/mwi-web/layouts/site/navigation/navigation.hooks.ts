"use client";

import { useMemo } from "react";

import {
  NAV_CATEGORIES,
  toNavCategories,
  type NavCategory,
} from "@/config/navigation";
import { useDepartmentBrands, useNavigation } from "@/modules/catalogue";

/**
 * The nav's menus: live from the catalogue's navigation once it has loaded, the
 * built-in `NAV_CATEGORIES` until then — and if it fails or the store has no
 * departments yet.
 *
 * `openId` is the open menu's department slug. Its "Shop by brand" column is
 * fetched only then (D1), so a closed nav costs one navigation call, not one per
 * department.
 */
export function useNavCategories(openId: string | null = null): NavCategory[] {
  const { data: departments } = useNavigation();

  const openDepartment = departments?.some((d) => d.slug === openId)
    ? (openId ?? undefined)
    : undefined;
  const { brands } = useDepartmentBrands(openDepartment);

  return useMemo(() => {
    if (!departments || departments.length === 0) return NAV_CATEGORIES;
    return toNavCategories(
      departments,
      openDepartment ? { [openDepartment]: brands } : {},
    );
  }, [departments, openDepartment, brands]);
}
