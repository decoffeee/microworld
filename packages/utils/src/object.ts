import { isDefined } from "./guards.js";

/** Object and array helpers shared across packages and apps. */

/**
 * Returns a copy of `source` containing only the listed keys.
 * Keys absent from `source` are omitted rather than set to `undefined`.
 */
export function pick<T extends object, K extends keyof T>(
  source: T,
  keys: readonly K[],
): Pick<T, K> {
  const result = {} as Pick<T, K>;
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      result[key] = source[key];
    }
  }
  return result;
}

/** Returns a copy of `source` with the listed keys removed. */
export function omit<T extends object, K extends keyof T>(
  source: T,
  keys: readonly K[],
): Omit<T, K> {
  const result = { ...source };
  for (const key of keys) {
    delete result[key];
  }
  return result;
}

/**
 * Strips `null` and `undefined` values from an object.
 *
 * Query-parameter builders use this so an unset filter never reaches the API
 * as `?status=undefined`.
 */
export function compact<T extends object>(source: T): Partial<T> {
  const result: Partial<T> = {};
  for (const [key, value] of Object.entries(source)) {
    if (isDefined(value)) {
      result[key as keyof T] = value as T[keyof T];
    }
  }
  return result;
}

/** Buckets `items` by the key returned from `getKey`. */
export function groupBy<T, K extends PropertyKey>(
  items: readonly T[],
  getKey: (item: T) => K,
): Record<K, T[]> {
  const result = {} as Record<K, T[]>;
  for (const item of items) {
    const key = getKey(item);
    (result[key] ??= []).push(item);
  }
  return result;
}

/** Removes duplicates, comparing by the value returned from `getKey`. */
export function uniqueBy<T, K>(
  items: readonly T[],
  getKey: (item: T) => K,
): T[] {
  const seen = new Set<K>();
  const result: T[] = [];
  for (const item of items) {
    const key = getKey(item);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}
