import { motion } from 'framer-motion';
import { useId, type ReactNode } from 'react';

/** Pill segmented control with a spring-animated active indicator. */
export function Segmented<T extends string>({ value, onChange, options, size = 'md', className = '' }: {
  value: T; onChange: (v: T) => void; size?: 'sm' | 'md';
  options: { value: T; label: ReactNode; badge?: ReactNode }[]; className?: string;
}) {
  const id = useId();
  return (
    <div role="tablist" className={`relative flex rounded-full border border-white/10 bg-white/[0.04] p-1 ${className}`}>
      {options.map(o => {
        const on = o.value === value;
        return (
          <button key={o.value} role="tab" aria-selected={on} onClick={() => onChange(o.value)}
            className={`relative z-0 flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-medium transition-colors ${size === 'sm' ? 'min-h-[36px] px-3.5 text-xs' : 'min-h-[40px] px-4 text-sm'} ${on ? 'text-white' : 'text-white/55 hover:text-white/80'}`}>
            {on && (
              <motion.span layoutId={`seg-${id}`} className="absolute inset-0 -z-10 rounded-full bg-gradient-to-l from-violet-glow to-[#5b3df5] shadow-glow"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
            )}
            {o.label}
            {o.badge}
          </button>
        );
      })}
    </div>
  );
}
