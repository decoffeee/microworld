/**
 * App-level shared components — the ones used by more than one layout or module.
 *
 * A component used in exactly one module belongs in that module's own
 * `components/` folder, not here.
 *
 * The `bit-*` group and its neighbours are the app's drawing language: the type
 * voices, the marks every chart is built from, and the two small controls that
 * carry them. They were the Brief's until Watches and Stories needed the same
 * squares; nothing about them is Brief-shaped any more.
 */

export * from "./authed-image";
export * from "./bit-spark";
export * from "./bit-split";
export * from "./bit-type";
export * from "./brand-splash";
export * from "./color-scheme-toggle";
export * from "./delta";
export * from "./dotted-baseline";
export * from "./maybe-link";
export * from "./pill";
export * from "./qr-code";
export * from "./section-heading";
export * from "./stat-tile";
export * from "./step-chart";
export * from "./live-state";
export * from "./markdown-editor";
export * from "./markdown-field";
export * from "./media-slot";
export * from "./move-buttons";
export * from "./product-picker";
export * from "./slug-field";
export * from "./variant-picker";
export * from "./window-fields";
