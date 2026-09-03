import type { Polarity } from "@/modules/core/_shared/media.types";

import type { StoryItem } from "../../../../stories.types";

export interface ItemRowProps {
  item: StoryItem;
  onOverride: (polarity: Polarity | null) => void;
  onHiddenChange: (hidden: boolean) => void;
  isOverridePending: boolean;
  isHidePending: boolean;
}
