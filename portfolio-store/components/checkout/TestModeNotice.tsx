/** Shown wherever the pretend gateway is in use, so nobody takes it for a real shop. */
export default function TestModeNotice() {
  return (
    <p className="rounded-2xl border border-dashed border-primary px-4 py-3 text-[15px] text-ink-deep">
      <strong>Test mode.</strong> No money is taken and nothing is delivered.
    </p>
  );
}
