/** `?page=`, a whole number from 1; anything else is page 1. */
export function pageFrom(value: string | null | undefined): number {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}
