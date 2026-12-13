export interface Txn {
  id: string | number;
  source: 'max' | 'manual';
  account_owner: string | null;
  activity_date: string | null;
  purchase_date?: string | null;
  amount: number | null;
  currency?: string | null;
  category_id: number | null;
  category_name: string | null;
  category_icon: string | null;
  category_source?: string | null;
  merchant_name: string | null;
  merchant_key?: string | null;
  card_number?: string | null;
  plan_name?: string | null;
  note: string | null;
  status?: 'billed' | 'pending' | null;
  txn_type?: 'charge' | 'refund' | null;
  installments?: number | null;
  recurring_id?: number | null;
}

export interface Owner { name: string; username: string }

export interface Category {
  id: number; name: string; icon: string; color: string | null;
  active: number; name_source?: string; parent_id?: number | null;
}

export interface Recurring {
  id: number; merchant_name: string; amount: number; currency: string;
  category_id: number; account_owner: string; note: string | null;
  day_of_month: number; active: number; start_ym: string; end_ym: string | null;
}

export interface Merchant {
  merchant_key: string; display_name: string; txn_count: number; total: number;
  distinct_categories: number; first_seen: string; last_seen: string;
  rule_category_id: number | null;
}

export interface MerchantRule {
  merchant_key: string; category_id: number; display_name: string; note: string;
}

export interface Stats { total: number; pending: number; refunds: number; earliest: string; latest: string }

export interface MonthRow { month: string; total: number; count: number; complete: boolean; awaiting: string[] }

export interface Latest {
  month: string; total: number; count: number; is_partial: boolean; awaiting: string[];
  prev_month: string | null; prev_total: number | null; mom_pct: number | null;
  year_ago_month: string | null; year_ago_total: number | null; yoy_pct: number | null;
  median_12m: number | null; vs_median_pct: number | null;
}

export interface InsightsOverview {
  completeness: { all_months: string[]; complete: string[]; partial: Record<string, string[]> };
  latest: Latest | null;
  months: MonthRow[];
}

export interface Trend {
  category_id: number; category_name: string; total: number; baseline_median: number;
  delta: number; pct: number | null; direction: string; material: boolean;
  months_of_history: number; history: number[]; month: string; enough_history: boolean;
}

export interface Anomaly {
  type: string; severity: number; message: string; date: string;
  category_name?: string; merchant?: string; amount?: number; expense_id?: string;
}

export interface Insights { overview: InsightsOverview; trends: Trend[]; anomalies: Anomaly[] }
