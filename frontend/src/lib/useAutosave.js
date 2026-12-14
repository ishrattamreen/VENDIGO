import { useEffect } from "react";

/**
 * Saves the vendor-profile inputs shortly after the user stops typing, so the form
 * needs no Save button. Skips invalid or unchanged drafts.
 */
export function useAutosave(draft, saved, save, delayMs = 800) {
  const name = draft.name.trim();
  const area = draft.area.trim();

  useEffect(() => {
    if (name.length < 2 || !area) return;
    if (name === saved.name && area === saved.area) return;
    const timer = setTimeout(() => save({ display_name: name, locality: area }), delayMs);
    return () => clearTimeout(timer);
  }, [name, area, saved.name, saved.area, save, delayMs]);
}
