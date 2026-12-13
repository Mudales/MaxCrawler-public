import { AnimatePresence, motion, useDragControls, type PanInfo } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useIsMobile } from '@/lib/hooks';

let openCount = 0;

/**
 * One container for every modal surface.
 * Phone: a bottom sheet — drag the handle (or the header) down to dismiss.
 * Desktop: a centred dialog, or a side panel when `side` is set (the drawer).
 */
export function Sheet({ open, onClose, title, subtitle, children, footer, side, wide }: {
  open: boolean; onClose: () => void; title: ReactNode; subtitle?: ReactNode;
  children: ReactNode; footer?: ReactNode; side?: 'left'; wide?: boolean;
}) {
  const mobile = useIsMobile();
  const drag = useDragControls();
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    openCount++;
    document.body.style.overflow = 'hidden';
    const prev = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => {
      panel.current?.querySelector<HTMLElement>('[data-autofocus], input, select, textarea, button:not([data-close])')?.focus({ preventScroll: true });
    }, 60);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      if (--openCount === 0) document.body.style.overflow = '';
      prev?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 110 || info.velocity.y > 600) onClose();
  };

  const asSide = side && !mobile;
  const variants = mobile
    ? { hidden: { y: '100%' }, shown: { y: 0 } }
    : asSide ? { hidden: { x: '-105%' }, shown: { x: 0 } }
      : { hidden: { opacity: 0, scale: 0.96, y: 16 }, shown: { opacity: 1, scale: 1, y: 0 } };

  const placement = mobile
    ? 'inset-x-0 bottom-0 max-h-[92dvh] rounded-b-none rounded-t-[28px] pb-[max(16px,var(--sab))]'
    : asSide
      ? 'left-0 top-0 h-full w-[340px] rounded-none rounded-r-[28px] pt-[max(12px,var(--sat))]'
      : '';

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80]" role="presentation">
          <motion.div className="absolute inset-0 bg-black/60 backdrop-blur-[3px]"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <div className={asSide || mobile ? '' : 'pointer-events-none absolute inset-0 grid place-items-center p-4'}>
            <motion.div
              ref={panel}
              role="dialog" aria-modal="true" aria-labelledby={titleId}
              className={`glass-strong flex flex-col overflow-hidden ${mobile || asSide ? 'absolute' : 'pointer-events-auto relative'} ${mobile || asSide ? placement : `max-h-[86vh] w-full ${wide ? 'max-w-[760px]' : 'max-w-[520px]'}`}`}
              variants={variants} initial="hidden" animate="shown" exit="hidden"
              transition={{ type: 'spring', damping: 32, stiffness: 340 }}
              drag={mobile ? 'y' : false} dragControls={drag} dragListener={false}
              dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.7 }} onDragEnd={onDragEnd}
            >
              <div className="shrink-0 touch-none" onPointerDown={e => mobile && drag.start(e)}>
                {mobile && <div className="mx-auto mt-2.5 h-1.5 w-11 rounded-full bg-white/20" />}
                <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-4">
                  <div className="min-w-0">
                    <h2 id={titleId} className="text-lg font-semibold leading-tight">{title}</h2>
                    {subtitle && <div className="mt-1 text-xs text-white/45">{subtitle}</div>}
                  </div>
                  <button data-close onClick={onClose} aria-label="סגירה"
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white/50 hover:bg-white/5 hover:text-white">
                    <X size={20} />
                  </button>
                </div>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5">{children}</div>
              {footer && <div className="shrink-0 border-t border-white/5 px-5 py-4">{footer}</div>}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
