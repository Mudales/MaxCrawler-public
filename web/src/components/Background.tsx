import FluidGradientEngine from '@/jiro/FluidGradientEngine';
import { useLiteMotion } from '@/lib/hooks';

/** Fixed app backdrop. Desktop: Jiro's fluid gradient video, dimmed. Touch devices and
 *  reduced motion: a static gradient — no video decoding on a phone battery. */
export function Background() {
  const lite = useLiteMotion();
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-ink">
      {lite ? (
        <div className="absolute inset-0"
          style={{ background: 'radial-gradient(120% 60% at 85% -10%, #3b1f8f55 0%, transparent 60%), radial-gradient(90% 50% at 0% 10%, #0e7490 22%, transparent 60%), #07060d' }} />
      ) : (
        <div className="absolute inset-0 opacity-[.38] saturate-[1.2] hue-rotate-[25deg]">
          <FluidGradientEngine />
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-ink/30 via-ink/75 to-ink" />
      <div className="grid-fade absolute inset-0 opacity-60" />
    </div>
  );
}
