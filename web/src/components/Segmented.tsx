import { motion } from 'framer-motion';
import { useId, type ReactNode } from 'react';

/** Text tabs with a sliding underline. `display` sets them in the serif face. */
export function Segmented<T extends string>({ value, onChange, options, size = 'md', display = false, className = '' }: {
  value: T; onChange: (v: T) => void; size?: 'sm' | 'md'; display?: boolean;
  options: { value: T; label: ReactNode; badge?: ReactNode }[]; className?: string;
}) {
  const id = useId();
  return (
    <div role="tablist" className={`relative flex gap-5 ${className}`}>
      {options.map(o => {
        const on = o.value === value;
        return (
          <button key={o.value} role="tab" aria-selected={on} onClick={() => onChange(o.value)}
            className={`relative flex min-h-[44px] items-center gap-1.5 whitespace-nowrap transition-colors ${display ? 'font-display text-[21px] font-bold' : size === 'sm' ? 'text-[13px] font-medium' : 'text-[15px] font-medium'} ${on ? 'text-white' : 'text-white/45 hover:text-white/80'}`}>
            {o.label}
            {o.badge}
            {on && <motion.span layoutId={`seg-${id}`} className="absolute inset-x-0 bottom-1.5 h-[2px] bg-violet-glow" transition={{ type: 'spring', stiffness: 480, damping: 38 }} />}
          </button>
        );
      })}
    </div>
  );
}
