import base from "../../eslint.config.mjs";

export default [
  ...base,

  {
    // The wrappers are headless engines whose whole job is to hold mutable
    // machinery (the "latest ref" pattern) so their public callbacks stay
    // referentially stable and consumers never re-render on a keystroke. That
    // means assigning `ref.current` during render, which `react-hooks/refs`
    // (a React Compiler rule) forbids on principle. The pattern is intentional
    // and documented inline in each file; the rule stays on everywhere else.
    //
    // `AdminShell` is here for one narrower case: the lazy-ref guard that
    // creates a per-instance Zustand store exactly once
    // (`if (storeRef.current === null)`). `useState`'s lazy initializer is the
    // sanctioned alternative and costs a wasted double-render under StrictMode,
    // which is why both wrappers and that shell use the ref. Scoped to the one
    // shell rather than to `src/shells/**`, so the rule still guards the three
    // shells yet to be built.
    files: [
      "src/wrappers/**/*.{ts,tsx}",
      "src/shells/AdminShell/**/*.{ts,tsx}",
    ],
    rules: {
      "react-hooks/refs": "off",
    },
  },
];
