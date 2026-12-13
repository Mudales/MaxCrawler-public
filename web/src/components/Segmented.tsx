import { motion } from 'framer-motion';
import { useId, type ReactNode } from 'react';

/** Velara range buttons as a segmented control: the chosen one is a white pill. */
export function Segmented<T extends string>({ value, onChange, options, size = 'md', className = '' }: {
  value: T; onChange: (v: T) => void; size?: 'sm' | 'md'; display?: boolean;
  options: { value: T; label: ReactNode; badge?: ReactNode }[]; className?: string;
}) {
  const id = useId();
  return (
    <div role="tablist" className={`relative flex gap-1 rounded-2xl border border-white/5 bg-white/[0.03] p-1 ${className}`}>
      {options.map(o => {
        const on = o.value === value;
        return (
          <button key={o.value} role="tab" aria-selected={on} onClick={() => onChange(o.value)}
            className={`relative flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 font-semibold transition-colors ${size === 'sm' ? 'min-h-[36px] text-[12.5px]' : 'min-h-[42px] text-[14px]'} ${on ? 'text-black' : 'text-white/45 hover:text-white/85'}`}>
            {on && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-xl bg-white shadow-lg" transition={{ type: 'spring', stiffness: 480, damping: 38 }} />}
            <span className="relative">{o.label}</span>
            {o.badge && <span className="relative">{o.badge}</span>}
          </button>
        );
      })}
    </div>
  );
}
