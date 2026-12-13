/** Black ground with the Velara dashboard's purple glow bleeding in from the top. */
export function Background() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-ink">
      <div className="absolute -top-[30vh] left-1/2 h-[70vh] w-[90vw] -translate-x-1/2 rounded-full bg-violet-glow/[0.13] blur-[140px]" />
      <div className="absolute inset-x-0 top-0 h-[60vh] bg-gradient-to-b from-black/0 via-black/0 to-ink" />
    </div>
  );
}
