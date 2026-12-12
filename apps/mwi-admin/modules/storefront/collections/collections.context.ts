"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

/**
 * Which of the collection page's separately saved sections hold unsaved edits.
 *
 * The page has no single save — Details and Schedule each `PATCH` on their own —
 * so the header cannot ask one form whether it is dirty. Each form reports here
 * (`DirtyReporter`) and the header reads the list: Publish waits while a window
 * or a title is typed but not saved, because publishing would put the *saved*
 * one live.
 */
export interface UnsavedSections {
  /** Section names with unsaved edits, in the order they reported. */
  names: string[];
  report: (name: string, dirty: boolean) => void;
}

const NONE: UnsavedSections = { names: [], report: () => {} };

export const UnsavedSectionsContext = createContext<UnsavedSections>(NONE);

/** The page's registry; provide it with `UnsavedSectionsContext`. */
export function useUnsavedSectionsRegistry(): UnsavedSections {
  const [names, setNames] = useState<string[]>([]);

  const report = useCallback((name: string, dirty: boolean) => {
    setNames((current) => {
      const has = current.includes(name);
      if (dirty === has) return current;
      return dirty
        ? [...current, name]
        : current.filter((entry) => entry !== name);
    });
  }, []);

  return useMemo(() => ({ names, report }), [names, report]);
}

export function useUnsavedSections(): UnsavedSections {
  return useContext(UnsavedSectionsContext);
}
