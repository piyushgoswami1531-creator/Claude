import type { Errors } from "@/lib/validation";

export function Field({ id, label, hint, errors, children }: {
  id: string; label: string; hint?: string; errors: Errors;
  children: (props: { id: string; className: string; "aria-invalid": boolean; "aria-describedby"?: string }) => React.ReactNode;
}) {
  const error = errors[id];
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {children({ id, className: "field", "aria-invalid": !!error, "aria-describedby": described })}
      {hint && <p id={`${id}-hint`} className="hint">{hint}</p>}
      {error && <p id={`${id}-error`} className="error">{error}</p>}
    </div>
  );
}

/** Moves the reader to the first problem after a failed save. */
export const focusFirstError = () =>
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>('[aria-invalid="true"], .error:not(:empty)');
    el?.scrollIntoView({ block: "center" });
    el?.focus({ preventScroll: true });
  });
