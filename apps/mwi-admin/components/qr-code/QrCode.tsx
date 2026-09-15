"use client";

import { useMemo } from "react";
import qrcode from "qrcode-generator";

import type { QrCodeProps } from "./QrCode.types";

/**
 * Modules of quiet zone on every side. **Four is the QR specification's
 * minimum**, not a design choice: a code printed or drawn flush to its
 * container is unreliable to scan, because the decoder needs the margin to find
 * the symbol's edges.
 */
const QUIET_ZONE = 4;

/**
 * A QR code, drawn as squares on the lattice.
 *
 * ## Why this is the one place a dependency was added
 *
 * `qrcode-generator` is a **zero-runtime-dependency** encoder — Reed–Solomon
 * error correction and the module matrix, nothing else. It is used for the
 * matrix **only**; every pixel below is drawn by this component.
 *
 * The alternative was hand-writing the encoder. A QR is a fully specified
 * format, so that is possible — and a subtly wrong implementation produces a
 * code that scans to the *wrong secret*, which on the MFA enrolment screen locks
 * somebody out of their own account. That is not a risk worth taking to avoid
 * one small package. See the note in `.todo/implementation-admin.md`.
 *
 * A hosted QR service (`chart.googleapis.com` and friends) was never an option:
 * the payload is a **TOTP secret**, and putting it in a URL to a third party
 * hands them the second factor.
 *
 * ## Why it is drawn rather than rendered by the library
 *
 * The library can emit an `<img>` tag or a canvas. Neither belongs here:
 *
 * - **It is already the app's visual language.** `design-system.md`: *"Charts
 *   are squares. Inline SVG `<rect>` cells on the lattice."* A QR code **is** a
 *   lattice of squares, so drawing it this way is not a stylistic flourish — it
 *   is the same primitive every chart in this app is built from.
 * - **It is resolution-independent.** As scannable on a 4K monitor as on a
 *   phone, and it prints.
 * - **No raster, no data URI, no canvas.**
 *
 * ## It does not follow the colour scheme, and that is deliberate
 *
 * Every other drawing in this app inverts with the scheme. This one does not: it
 * is **always dark modules on a light ground**, in both schemes.
 *
 * A QR code is not a themed element, it is a machine-readable target. The
 * specification defines dark-on-light, and while some decoders cope with an
 * inverted symbol, plenty do not — including cameras on the phones a shop
 * actually has. Rendering the cells in `currentColor` would have been free and
 * would have produced a light-on-dark code for every operator using dark mode,
 * which is the half of them most likely to be setting this up in the evening.
 *
 * The cost is a bright square on a dark page. That is the right way round: a
 * code that does not scan has no aesthetic to defend, and this element is small
 * and appears on one screen.
 *
 * The two values are stated as literals rather than tokens for the same reason —
 * a token that someone later re-cuts for contrast would silently break a
 * scanner. `design-system.md` §6 forbids a raw hex *in a module*; this is a
 * shared component whose colours are a format requirement, not a palette
 * choice, and the token indirection would be actively harmful here.
 *
 * ## The two things a QR needs to stay scannable
 *
 * `shapeRendering="crispEdges"` — the same attribute every chart in this app
 * carries. Antialiasing along a module edge is what turns a marginal scan into a
 * failed one, and the browser will antialias a `<rect>` by default.
 *
 * And **high error correction** (`"H"`, ~30% recoverable). An `otpauth://` URI
 * is short, so the stronger level costs a handful of modules and buys a code
 * that still reads through a fingerprint on the camera or a dark room.
 *
 * ## One `<path>`, not hundreds of `<rect>`s
 *
 * A level-H code for this payload is ~45×45 modules — up to two thousand dark
 * cells. Emitted as individual elements that is a DOM node per cell; emitted as
 * one path with a `M…h…v…h…z` subpath per cell it is a single node, and the
 * browser rasterises it in one pass. The visual result is identical.
 *
 * ### Output contract
 *
 * It renders one value it was handed, synchronously — there is no network and no
 * async work, so there is no loading state. An **empty `value` renders nothing**
 * rather than an empty frame, because a blank QR invites a scan that cannot
 * succeed. Every other state belongs to whatever fetched the value.
 */
export function QrCode({ value, size = 168, title }: QrCodeProps) {
  const drawing = useMemo(() => {
    if (!value) return null;

    // `0` lets the encoder pick the smallest type version that fits the payload,
    // rather than pinning one that a longer username would overflow.
    const qr = qrcode(0, "H");
    qr.addData(value);
    qr.make();

    const count = qr.getModuleCount();
    const span = count + QUIET_ZONE * 2;

    // One subpath per dark module. `h1 v1 h-1 z` is a unit square, and the
    // viewBox scales the whole lattice — so nothing here is in pixels and the
    // drawing is sharp at any size.
    let path = "";
    for (let row = 0; row < count; row += 1) {
      for (let column = 0; column < count; column += 1) {
        if (!qr.isDark(row, column)) continue;
        path += `M${column + QUIET_ZONE} ${row + QUIET_ZONE}h1v1h-1z`;
      }
    }

    return { path, span };
  }, [value]);

  if (!drawing) return null;

  return (
    <svg
      aria-label={title}
      height={size}
      role="img"
      // The same attribute every chart in this app carries. Without it the
      // browser antialiases each module edge, and a soft edge is what turns a
      // marginal scan into a failed one.
      shapeRendering="crispEdges"
      viewBox={`0 0 ${drawing.span} ${drawing.span}`}
      width={size}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* The quiet zone must be opaque and light — not transparent. A
          transparent margin on the dark scheme puts the symbol against a dark
          ground and the decoder never finds its edges. */}
      <rect fill="#ffffff" height="100%" width="100%" x="0" y="0" />
      <path d={drawing.path} fill="#000000" />
    </svg>
  );
}
