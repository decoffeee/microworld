import type { Polarity } from "@/modules/core/_shared/media.types";

import type { StoryItem } from "../../../../stories.types";

export interface ItemSentimentControlProps {
  item: StoryItem;
  /** `null` restores the machine's own score. */
  onOverride: (polarity: Polarity | null) => void;
  isPending: boolean;
}
