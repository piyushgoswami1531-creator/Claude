export default function Loading() {
  return (
    <div role="status" className="mx-auto w-full max-w-[1240px] sm:px-6 sm:pt-8 lg:grid lg:grid-cols-[1fr_21rem] lg:gap-14 lg:px-8">
      <span className="sr-only">Loading place</span>
      <div>
        <div className="skeleton aspect-4/3 max-sm:rounded-none lg:aspect-3/2" />
        <div className="px-4 sm:px-0">
          <div className="skeleton mt-8 h-9 w-4/5" />
          <div className="skeleton mt-3 h-5 w-2/5" />
          <div className="skeleton mt-8 h-28" />
        </div>
      </div>
      <div className="skeleton hidden h-64 lg:block" />
    </div>
  );
}
