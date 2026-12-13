import { ChevronLeft, Download, FileDown, ListTree, PencilLine, Plus, RefreshCw, Repeat, Smartphone, Tags, TriangleAlert, ExternalLink } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { api } from '@/api/client';
import type { Stats } from '@/api/types';
import { useStore, type SheetName } from '@/state/store';
import { exportCSV, byMonth } from '@/lib/data';
import { fmt0 } from '@/lib/format';
import { canPrompt, isStandalone, onInstallChange } from '@/lib/install';
import { Sheet } from './Sheet';
import { Logo } from './Logo';

/** Every action that is not a view: grouped, thumb-sized, one place. */
export function Drawer() {
  const s = useStore();
  const [stats, setStats] = useState<Stats | null>(null);
  const [rules, setRules] = useState<number | null>(null);
  const [, force] = useState(0);
  const open = s.sheet === 'drawer';

  useEffect(() => onInstallChange(() => force(x => x + 1)), []);
  useEffect(() => {
    if (!open) return;
    api.stats().then(setStats).catch(() => setStats(null));
    api.merchantRules().then(r => setRules(r.length)).catch(() => setRules(null));
  }, [open]);

  // Close the drawer first, then open the target — the two never fight over focus.
  const go = (name: SheetName) => { s.closeSheet(); setTimeout(() => s.openSheet(name), 200); };

  const exportNow = () => {
    const rows = byMonth(s.personAll, s.month).filter(t => !s.catFilter || t.category_name === s.catFilter);
    exportCSV(rows);
    s.toast(`${rows.length} עסקאות יוצאו ל-CSV`);
  };

  const refreshCats = async () => {
    try { const r = await api.refreshCategories(); await s.reloadCategories(); await s.reload(); s.toast(`${r.fetched} קטגוריות רועננו מ-MAX`); }
    catch (e) { s.toast(`שגיאה: ${(e as Error).message}`, 'err'); }
  };

  return (
    <Sheet open={open} onClose={s.closeSheet} side="left"
      title={<span className="flex items-center gap-3"><Logo size={34} /> תפריט</span>}
      footer={<div className="tabular text-[11px] text-white/40">
        {stats ? <>{fmt0(stats.total)} עסקאות · {stats.earliest} ← {stats.latest}{stats.pending ? ` · ${stats.pending} ממתינות` : ''}</> : '—'}
      </div>}>
      <Group title="נתונים">
        <Item icon={<RefreshCw size={18} />} tone="#7c5cff" onClick={() => go('sync')}>סנכרון מ-MAX</Item>
        <Item icon={<Plus size={18} />} tone="#22d3ee" onClick={() => go('add')}>הוספת הוצאה</Item>
        <Item icon={<Repeat size={18} />} tone="#34d399" onClick={() => go('recurring')}>הוצאות קבועות</Item>
      </Group>
      <Group title="קטגוריות">
        <Item icon={<ListTree size={18} />} tone="#ffa63e" onClick={() => go('merchants')} meta={rules ? `${rules} חוקים` : undefined}>קטגוריה לפי סוחר</Item>
        <Item icon={<PencilLine size={18} />} tone="#e563ff" onClick={() => go('categories')}>עריכת קטגוריות</Item>
        <Item icon={<Tags size={18} />} tone="#3eb8ff" onClick={refreshCats}>רענון שמות מ-MAX</Item>
      </Group>
      <Group title="ייצוא ואפליקציה">
        <Item icon={<FileDown size={18} />} tone="#22d3ee" onClick={exportNow}>ייצוא CSV</Item>
        {!isStandalone() && (
          <Item icon={canPrompt() ? <Download size={18} /> : <Smartphone size={18} />} tone="#a78bfa" onClick={() => go('install')}>התקנת האפליקציה</Item>
        )}
        <Item icon={<ExternalLink size={18} />} tone="#8b8fa3" onClick={() => { location.href = new URL('classic', document.baseURI).toString(); }}>התצוגה הקלאסית</Item>
      </Group>
      <Group title="אזור מסוכן">
        <Item icon={<TriangleAlert size={18} />} tone="#ff5c8a" danger onClick={() => go('danger')}>איפוס מסד הנתונים</Item>
      </Group>
    </Sheet>
  );
}

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="mb-5">
    <div className="section-title mb-2 px-1">{title}</div>
    <div className="space-y-1">{children}</div>
  </div>
);

function Item({ icon, tone, children, onClick, meta, danger }: { icon: ReactNode; tone: string; children: ReactNode; onClick: () => void; meta?: string; danger?: boolean }) {
  return (
    <button onClick={onClick}
      className={`flex min-h-[52px] w-full items-center gap-3 rounded-2xl px-3 text-start text-[15px] transition ${danger ? 'text-rose-glow hover:bg-rose-glow/10' : 'text-white/85 hover:bg-white/[0.06]'}`}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl" style={{ background: `${tone}1f`, color: tone }}>{icon}</span>
      <span className="flex-1">{children}</span>
      {meta && <span className="chip !py-0.5">{meta}</span>}
      <ChevronLeft size={16} className="text-white/25" />
    </button>
  );
}
