import { useId } from "react";

/** Label + input with accessible error wiring. Returns a fragment so existing form CSS still applies. */
export function TextField({ label, error, hint, className, ...props }) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <input id={id} className={className} aria-invalid={Boolean(error)} aria-describedby={describedBy} {...props} />
      {error && (
        <p id={`${id}-error`} className="field-error" role="alert">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={`${id}-hint`} className="hint">
          {hint}
        </p>
      )}
    </>
  );
}

export function SelectField({ label, children, ...props }) {
  const id = useId();
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <select id={id} {...props}>
        {children}
      </select>
    </>
  );
}
