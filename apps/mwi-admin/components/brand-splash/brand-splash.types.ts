export interface BrandSplashProps {
  /**
   * What is being waited on, for assistive tech. Never rendered visually — the
   * screen is deliberately wordless apart from the product name.
   *
   * Say the specific thing where you know it ("Checking your session") rather
   * than the generic one; a person who cannot see the screen gets the only
   * explanation there is.
   *
   * @default "Loading"
   */
  label?: string;
}
