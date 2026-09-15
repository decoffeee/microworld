"use client";

import { AspectRatio, Modal } from "@peppermint/ui";
interface VideoModalProps {
  opened: boolean;
  onClose: () => void;
  /** YouTube id of the film to play. */
  videoId: string;
  /** Modal header, also the iframe's accessible name. */
  title?: string;
}

/**
 * Plays a YouTube film in a dialog.
 *
 * The iframe is only mounted while the modal is open: that starts playback on
 * open, and — more importantly — cuts the sound the instant Close is clicked
 * rather than letting it run on through the closing transition.
 */
export function VideoModal({
  opened,
  onClose,
  videoId,
  title = "Product video",
}: VideoModalProps) {
  return (
    <Modal opened={opened} onClose={onClose} title={title} size="xl" centered>
      {opened && (
        <AspectRatio ratio={16 / 9}>
          <iframe
            src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
            title={title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            /**
             * `AspectRatio` leaves its child in normal flow, and an inline
             * iframe sits on the text baseline — which leaves a strip of
             * descender space under the film. `block` closes it.
             */
            style={{ border: 0, display: "block" }}
          />
        </AspectRatio>
      )}
    </Modal>
  );
}
