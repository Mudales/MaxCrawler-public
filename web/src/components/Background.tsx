/** Flat ground with paper grain. The Jiro fluid gradient now lives inside the
 *  headline number (see KnockoutNumber) instead of behind the whole page. */
export function Background() {
  return <div aria-hidden className="grain pointer-events-none fixed inset-0 -z-10 bg-ink" />;
}
