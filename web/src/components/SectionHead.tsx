import { X } from 'lucide-react';

export function SectionHead({ id, title, note }: { id?: string; title: string; note?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-white/10 pb-3">
      <h2 id={id} className="h-display text-[26px] md:text-[32px]">{title}</h2>
      {note && <div className="text-[13px] text-white/45">{note}</div>}
    </div>
  );
}

export function ClearChip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <button onClick={onClear} className="inline-flex min-h-[36px] items-center gap-2 rounded-full bg-white px-3.5 text-[13px] font-semibold text-ink">
      {label} <X size={14} />
    </button>
  );
}
