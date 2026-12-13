import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { api } from '@/api/client';
import type { Txn } from '@/api/types';
import { useStore } from '@/state/store';
import { Sheet } from './Sheet';

/** Choose a category for one charge. A per-charge choice outranks a merchant rule. */
export function CategoryPicker({ txn, onClose }: { txn: Txn | null; onClose: () => void }) {
  const s = useStore();
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  const cats = s.categories.filter(c => c.active !== 0 || c.id === txn?.category_id)
    .filter(c => !q || c.name.includes(q));

  const apply = async (fn: () => Promise<unknown>, msg: string) => {
    setBusy(true);
    try { await fn(); await s.reload(); s.toast(msg); onClose(); }
    catch (e) { s.toast(`שגיאה: ${(e as Error).message}`, 'err'); }
    finally { setBusy(false); }
  };

  return (
    <Sheet open={!!txn} onClose={onClose} title="בחירת קטגוריה" subtitle={txn ? `${txn.merchant_name} · ₪${txn.amount}` : ''}>
      <input className="field mb-3" placeholder="חיפוש קטגוריה…" value={q} onChange={e => setQ(e.target.value)} />
      {txn?.source === 'max' && txn.category_source === 'manual' && (
        <button disabled={busy} onClick={() => apply(() => api.clearTxnCategory(txn.id), 'הוחזר לקטגוריה המקורית')}
          className="btn-ghost mb-3 w-full"><RotateCcw size={16} /> החזרה לקטגוריה של MAX / החוק</button>
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {cats.map(c => {
          const on = c.id === txn?.category_id;
          return (
            <button key={c.id} disabled={busy}
              onClick={() => txn && apply(() => api.setTxnCategory(txn.id, txn.source, c.id), `סווג כ־${c.name}`)}
              className={`flex min-h-[52px] items-center gap-2.5 rounded-2xl border px-3 text-start text-sm transition ${on ? 'border-violet-glow/60 bg-violet-glow/15' : 'border-white/[0.07] bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]'}`}>
              <span className="text-lg">{c.icon}</span><span className="line-clamp-2 leading-tight">{c.name}</span>
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
