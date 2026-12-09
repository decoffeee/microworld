export interface HeroFormFieldsProps {
  /** The shell's mutation is in flight — disable the inputs, load the button. */
  isLoading: boolean;
  /** The edited slide's product name, so the picker reads before any search. */
  productName?: string;
}
