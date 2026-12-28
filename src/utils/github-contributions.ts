import fallback from '../data/github-contributions.json';

// GitHub contribution calendars for Samuel's personal and work accounts, combined.
// Fetched at build time when a token is available; otherwise the committed snapshot is used.

export const PERSONAL = 'samuellawrentz';
export const WORK = 'samuellawerentz';

type Day = { date: string; count: number };

export type ContributionSnapshot = {
  generatedAt: string;
  year: number;
  from: string;
  to: string;
  accounts: Record<string, { total: number }>;
  days: Day[];
  total: number;
};

export type ContributionStats = {
  year: number;
  total: number;
  personal: number;
  work: number;
  source: 'live' | 'snapshot';
  months: { label: string; name: string; count: number; height: number }[];
  peakIndex: number;
  bestMonth: string;
  bestDay: string;
  longestStreak: number;
  activeDays: number;
  currentMonth: string;
  monthToDate: boolean;
};

const MONTH_LABELS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const QUERY = `query ($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}`;

const warn = (msg: string) => console.warn(`[github-contributions] ${msg} Using committed snapshot src/data/github-contributions.json.`);

async function fetchCalendar(login: string, token: string, from: string, to: string) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      signal: ctrl.signal,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'samuellawrentz-profile-build',
      },
      body: JSON.stringify({ query: QUERY, variables: { login, from, to } }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${login}`);
    const json: any = await res.json();
    if (json.errors?.length) throw new Error(`GraphQL error for ${login}: ${json.errors[0]?.message}`);
    const cal = json.data?.user?.contributionsCollection?.contributionCalendar;
    if (!cal || !Array.isArray(cal.weeks)) throw new Error(`no contribution calendar for ${login}`);
    const days: Day[] = cal.weeks
      .flatMap((w: any) => w.contributionDays)
      .map((d: any) => ({ date: String(d.date), count: Number(d.contributionCount) || 0 }));
    return { total: Number(cal.totalContributions) || 0, days };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLive(token: string): Promise<ContributionSnapshot> {
  const now = new Date();
  const year = now.getUTCFullYear();
  const from = `${year}-01-01T00:00:00Z`;
  const to = now.toISOString().replace(/\.\d{3}Z$/, 'Z');
  const [personal, work] = await Promise.all([
    fetchCalendar(PERSONAL, token, from, to),
    fetchCalendar(WORK, token, from, to),
  ]);
  const combined = new Map<string, number>();
  for (const cal of [personal, work]) {
    for (const d of cal.days) {
      if (!d.date.startsWith(`${year}-`)) continue;
      combined.set(d.date, (combined.get(d.date) ?? 0) + d.count);
    }
  }
  const days = [...combined.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, count]) => ({ date, count }));
  return {
    generatedAt: to,
    year,
    from: `${year}-01-01`,
    to: days.at(-1)?.date ?? `${year}-01-01`,
    accounts: { [PERSONAL]: { total: personal.total }, [WORK]: { total: work.total } },
    days,
    total: personal.total + work.total,
  };
}

export function summarize(s: ContributionSnapshot, source: 'live' | 'snapshot'): ContributionStats {
  const counts = Array(12).fill(0) as number[];
  const weekday = Array(7).fill(0) as number[];
  let longest = 0;
  let activeDays = 0;
  let run = 0;
  let prev: number | null = null;
  for (const d of s.days) {
    const t = Date.parse(`${d.date}T00:00:00Z`);
    const dt = new Date(t);
    if (dt.getUTCFullYear() !== s.year) continue;
    counts[dt.getUTCMonth()] += d.count;
    weekday[dt.getUTCDay()] += d.count;
    if (d.count > 0) activeDays++;
    if (d.count > 0) {
      run = prev !== null && t - prev === 86400000 ? run + 1 : 1;
      longest = Math.max(longest, run);
    } else {
      run = 0;
    }
    prev = t;
  }
  const max = Math.max(...counts);
  const peakIndex = counts.indexOf(max);
  const bestDayIdx = weekday.indexOf(Math.max(...weekday));
  const lastMonth = new Date(`${s.to}T00:00:00Z`).getUTCMonth();
  const endOfMonth = new Date(Date.UTC(s.year, lastMonth + 1, 0)).getUTCDate();
  return {
    year: s.year,
    total: s.total,
    personal: s.accounts[PERSONAL]?.total ?? 0,
    work: s.accounts[WORK]?.total ?? 0,
    source,
    months: counts.map((count, i) => ({
      label: MONTH_LABELS[i],
      name: MONTH_NAMES[i],
      count,
      height: max > 0 ? Math.max(count > 0 ? 2 : 0, Math.round((count / max) * 100)) : 0,
    })),
    peakIndex,
    bestMonth: MONTH_NAMES[peakIndex],
    bestDay: WEEKDAYS[bestDayIdx],
    longestStreak: longest,
    activeDays,
    currentMonth: MONTH_NAMES[lastMonth],
    monthToDate: new Date(`${s.to}T00:00:00Z`).getUTCDate() < endOfMonth,
  };
}

export async function getContributions(): Promise<ContributionStats> {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  if (!token) {
    warn('No GITHUB_TOKEN or GH_TOKEN set.');
    return summarize(fallback as ContributionSnapshot, 'snapshot');
  }
  try {
    const live = await fetchLive(token);
    console.log(
      `[github-contributions] Live ${live.year}: ${PERSONAL} ${live.accounts[PERSONAL].total} + ${WORK} ${live.accounts[WORK].total} = ${live.total}`,
    );
    return summarize(live, 'live');
  } catch (err) {
    warn(`Live fetch failed (${err instanceof Error ? err.message : String(err)}).`);
    return summarize(fallback as ContributionSnapshot, 'snapshot');
  }
}
