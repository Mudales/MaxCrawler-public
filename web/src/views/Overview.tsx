import { useMemo } from 'react';
import { useStore } from '@/state/store';
import { aggregateByCategory } from '@/lib/data';
import { HeroPanel } from '@/components/HeroPanel';
import { KpiBento } from '@/components/KpiBento';
import { CategoryRing } from '@/components/CategoryRing';
import { RankBars } from '@/components/RankBars';
import { Transactions, useVisibleTxns } from '@/components/Transactions';
import { fmt0 } from '@/lib/format';

export function Overview({ colorOf }: { colorOf: (n: string) => string }) {
  const s = useStore();
  const cats = useMemo(() => aggregateByCategory(s.base), [s.base]);
  const v = useVisibleTxns();
  const pick = (n: string) => s.setCatFilter(s.catFilter === n ? '' : n);

  return (
    <div className="space-y-4 md:space-y-5">
      <HeroPanel visible={() => v.rows} />
      <KpiBento />
      <div className="grid gap-4 md:gap-5 xl:grid-cols-[1fr_1.1fr]">
        <section className="glass p-5 md:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">פילוח הוצאות</h2>
            <span className="text-xs text-white/40">{s.catFilter ? 'לחיצה על “חזרה” מבטלת סינון' : 'לחצו על פלח לפירוט'}</span>
          </div>
          <CategoryRing cats={cats} colorOf={colorOf} active={s.catFilter} onPick={pick} />
        </section>
        <section className="glass p-5 md:p-6">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">דירוג קטגוריות</h2>
            <span className="tabular text-xs text-white/40">{cats.length} קטגוריות · ₪{fmt0(cats.reduce((a, c) => a + c.total, 0))}</span>
          </div>
          <RankBars cats={cats} colorOf={colorOf} active={s.catFilter} onPick={pick} />
        </section>
      </div>
      <Transactions v={v} colorOf={colorOf} />
    </div>
  );
}
