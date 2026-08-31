import type { AuthSlide } from "../../auth.types";

export interface AuthAsideProps {
  /**
   * The rotating copy. One slide renders static with no dots; the panel does not
   * pretend to rotate through a single item.
   */
  slides: AuthSlide[];
}
