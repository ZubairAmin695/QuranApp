/**
 * Printable progress report (PDF) for a parent, guardian or teacher: Namaz,
 * Quran and Tasbih over a day, a week or a month, from the tracker data
 * kept on the phone. Built as HTML (so Urdu/Arabic shape correctly), turned
 * into a PDF on the device and shared like any file.
 */
import { generatePDF } from 'react-native-html-to-pdf';
import Share from 'react-native-share';
import {
  isRtl,
  monthName,
  monthShort,
  tr,
  weekdayName,
  withUrdu,
} from './i18n';
import { JUZ } from './juz';
import { TOTAL_PAGES } from './mushaf';
import {
  addDays,
  dayKey,
  DayLog,
  Khatam,
  pagesCount,
  prayedCount,
  SALAH,
  Salah,
  streaks,
  tasbihCount,
} from './tracker';

export type ReportKind = 'namaz' | 'quran' | 'all';
export type ReportPeriod = 'day' | 'week' | 'month';

export type ReportInput = {
  kind: ReportKind;
  period: ReportPeriod;
  /** the day the report is for (daily) or ends on (weekly); any day of the month */
  anchor: Date;
  name: string;
  days: Record<string, DayLog>;
  qaza: Record<Salah, number>;
  khatam: Khatam;
  goals: { pages: number; tasbih: number };
};

const C = {
  green: '#0E4D3A',
  sage: '#6F9A84',
  gold: '#C9A24A',
  orange: '#F2A33A',
  red: '#C0392B',
  cream: '#F6F1E7',
  border: '#E4DCCB',
  muted: '#7A7468',
  text: '#1F2A24',
};

const esc = (s: string) =>
  s.replace(
    /[&<>"]/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!),
  );
const fmt = (d: Date) =>
  `${d.getDate()} ${monthShort(d.getMonth())} ${d.getFullYear()}`;
const days = (n: number) => `${n} ${n === 1 ? tr('day') : tr('days')}`;
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

/** the days covered (never past today) and a title for them */
export function reportRange(period: ReportPeriod, anchor: Date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  // whole days: drop the time of day
  const day = new Date(
    anchor.getFullYear(),
    anchor.getMonth(),
    anchor.getDate(),
  );
  let start: Date;
  let end: Date;
  if (period === 'day') {
    start = end = day;
  } else if (period === 'week') {
    end = day;
    start = addDays(end, -6);
  } else {
    start = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    end = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
  }
  if (end > today) {
    end = today;
  }
  const dates: Date[] = [];
  for (let d = new Date(start); d <= end; d = addDays(d, 1)) {
    dates.push(new Date(d));
  }
  const title =
    period === 'day'
      ? `${tr('Daily report')} · ${weekdayName(start.getDay())},  ${fmt(start)}`
      : period === 'week'
      ? `${tr('Weekly report')} ·  ${fmt(start)} – ${fmt(end)}`
      : `${tr('Monthly report')} · ${monthName(
          start.getMonth(),
        )}  ${start.getFullYear()}`;
  return { dates, title };
}

/* ---------- small HTML pieces ---------- */

const tile = (value: string, label: string, color = C.green) =>
  `<div class="tile"><div class="tv" style="color:${color}">${value}</div><div class="tl">${label}</div></div>`;

/** stacked/simple vertical bars as inline SVG */
function bars(
  data: { label: string; parts: { v: number; color: string }[] }[],
  opts: { goal?: number; height?: number } = {},
) {
  const H = opts.height ?? 150;
  const W = 680;
  const max = Math.max(
    1,
    opts.goal ?? 0,
    ...data.map(d => d.parts.reduce((a, p) => a + p.v, 0)),
  );
  const slot = W / Math.max(1, data.length);
  const bw = Math.min(28, slot * 0.6);
  const every = data.length > 16 ? 2 : 1;
  let svg = `<svg width="100%" viewBox="0 0 ${W} ${
    H + 34
  }" xmlns="http://www.w3.org/2000/svg">`;
  svg += `<line x1="0" y1="${H}" x2="${W}" y2="${H}" stroke="${C.border}"/>`;
  data.forEach((d, i) => {
    const x = i * slot + (slot - bw) / 2;
    let y = H;
    d.parts.forEach(p => {
      const h = (p.v / max) * (H - 14);
      if (h > 0) {
        y -= h;
        svg += `<rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="3" fill="${p.color}"/>`;
      }
    });
    const total = d.parts.reduce((a, p) => a + p.v, 0);
    if (total > 0) {
      svg += `<text x="${x + bw / 2}" y="${
        y - 3
      }" font-size="10" text-anchor="middle" fill="${C.muted}">${total}</text>`;
    }
    if (i % every === 0) {
      svg += `<text x="${x + bw / 2}" y="${
        H + 14
      }" font-size="10" text-anchor="middle" fill="${C.muted}">${esc(
        d.label,
      )}</text>`;
    }
  });
  if (opts.goal) {
    const gy = H - (opts.goal / max) * (H - 14);
    svg += `<line x1="0" y1="${gy}" x2="${W}" y2="${gy}" stroke="${C.gold}" stroke-dasharray="6 4"/>`;
    svg += `<text x="2" y="${
      gy - 4
    }" font-size="10" text-anchor="start" fill="${C.gold}">${esc(
      tr('goal {n}', { n: opts.goal }),
    )}</text>`;
  }
  return svg + '</svg>';
}

/** a progress ring as inline SVG */
function ring(progress: number, label: string, color: string) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, progress));
  return `<svg width="90" height="90" viewBox="0 0 90 90"><circle cx="45" cy="45" r="${r}" fill="none" stroke="${
    C.border
  }" stroke-width="9"/><circle cx="45" cy="45" r="${r}" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${
    c * p
  } ${c}" transform="rotate(-90 45 45)"/><text x="45" y="50" font-size="15" font-weight="700" text-anchor="middle" fill="${
    C.text
  }">${label}</text></svg>`;
}

const dayLabel = (d: Date, period: ReportPeriod) =>
  period === 'month' ? String(d.getDate()) : weekdayName(d.getDay());

/* ---------- sections ---------- */

const MARK: Record<string, string> = {
  ontime: `<span class="m" style="background:${C.green}">✓</span>`,
  late: `<span class="m" style="background:${C.orange}">L</span>`,
  missed: `<span class="m" style="background:${C.red}">✗</span>`,
};

function namazSection(r: ReportInput, dates: Date[]) {
  let ontime = 0;
  let late = 0;
  let missed = 0;
  let qazaMade = 0;
  dates.forEach(d => {
    const log = r.days[dayKey(d)];
    SALAH.forEach(s => {
      const v = log?.p?.[s];
      if (v === 'ontime') {
        ontime++;
      } else if (v === 'late') {
        late++;
      } else if (v === 'missed') {
        missed++;
      }
    });
    qazaMade += log?.qazaMade ?? 0;
  });
  const total = dates.length * 5;
  const prayed = ontime + late;
  const notMarked = total - prayed - missed;
  const streak = streaks(r.days, d => prayedCount(d) === 5);
  const owed = SALAH.reduce((a, s) => a + (r.qaza[s] ?? 0), 0);

  const rows = dates
    .map(d => {
      const log = r.days[dayKey(d)];
      const cells = SALAH.map(
        s =>
          `<td>${
            MARK[log?.p?.[s] ?? ''] ?? '<span class="dash">–</span>'
          }</td>`,
      ).join('');
      const n = prayedCount(log);
      return `<tr><td class="l">${weekdayName(
        d.getDay(),
      )} ${d.getDate()} ${monthShort(
        d.getMonth(),
      )}</td>${cells}<td><b>${n}/5</b></td></tr>`;
    })
    .join('');

  const perPrayer = SALAH.map(s => {
    const n = dates.filter(d => {
      const v = r.days[dayKey(d)]?.p?.[s];
      return v === 'ontime' || v === 'late';
    }).length;
    return `<tr><td class="l">${tr(
      s,
    )}</td><td><div class="hb"><div style="width:${pct(
      n,
      dates.length,
    )}%"></div></div></td><td>${n}/${dates.length}</td></tr>`;
  }).join('');

  const chart =
    dates.length > 1
      ? `<h3>${tr('Prayers each day')}</h3>${bars(
          dates.map(d => {
            const p = r.days[dayKey(d)]?.p ?? {};
            const count = (v: string) => SALAH.filter(s => p[s] === v).length;
            return {
              label: dayLabel(d, r.period),
              parts: [
                { v: count('ontime'), color: C.green },
                { v: count('late'), color: C.orange },
              ],
            };
          }),
          { goal: 5, height: 120 },
        )}<div class="legend"><span style="background:${C.green}"></span>${tr(
          tr('On time'),
        )} <span style="background:${C.orange}"></span>${tr(tr('Late'))}</div>`
      : '';

  return `<section>
  <h2>🕌 ${withUrdu('Namaz', 'نماز')}</h2>
  <div class="row">
    ${ring(prayed / Math.max(1, total), `${pct(prayed, total)}%`, C.green)}
    <div class="tiles">
      ${tile(`${prayed}/${total}`, tr('Prayed'))}
      ${tile(String(ontime), tr('On time'))}
      ${tile(String(late), tr('Late'), C.orange)}
      ${tile(String(missed), tr('Missed'), C.red)}
      ${tile(String(notMarked), tr('Not marked'), C.muted)}
    </div>
  </div>
  ${chart}
  <h3>${tr('Day by day')}</h3>
  <table class="grid"><tr><th class="l">${tr('Day')}</th>${SALAH.map(
    s => `<th>${tr(s)}</th>`,
  ).join('')}<th>${tr('Total')}</th></tr>${rows}</table>
  <div class="legend">${MARK.ontime} ${tr('On time')} ${MARK.late} ${tr(
    'Late',
  )} ${MARK.missed} ${tr('Missed')} <span class="dash">–</span> ${tr(
    'Not marked',
  )}</div>
  ${
    dates.length > 1
      ? `<h3>${tr('By prayer')}</h3><table class="hbars">${perPrayer}</table>`
      : ''
  }
  <div class="tiles">
    ${tile(days(streak.current), tr('Current streak (all 5)'))}
    ${tile(days(streak.best), tr('Best streak'))}
    ${tile(String(qazaMade), tr('Qaza made up in this period'), C.sage)}
    ${tile(String(owed), tr('Qaza still owed'), owed ? C.red : C.green)}
  </div>
</section>`;
}

function quranSection(r: ReportInput, dates: Date[]) {
  const per = dates.map(d => pagesCount(r.days[dayKey(d)]));
  const total = per.reduce((a, b) => a + b, 0);
  const daysRead = per.filter(n => n > 0).length;
  const goalDays = per.filter(n => n >= r.goals.pages).length;
  const read = new Set(r.khatam.read);
  const khatamPct = read.size / TOTAL_PAGES;
  const parasDone = JUZ.filter((j, i) => {
    const end = i < 29 ? JUZ[i + 1].page - 1 : TOTAL_PAGES;
    for (let p = j.page; p <= end; p++) {
      if (!read.has(p)) {
        return false;
      }
    }
    return true;
  }).length;
  const streak = streaks(r.days, d => pagesCount(d) > 0);

  // pages read in the period, as para numbers
  const pagesInPeriod = new Set<number>();
  dates.forEach(d =>
    (r.days[dayKey(d)]?.pages ?? []).forEach(p => pagesInPeriod.add(p)),
  );
  const paraOf = (p: number) => {
    let n = 1;
    JUZ.forEach((j, i) => {
      if (p >= j.page) {
        n = i + 1;
      }
    });
    return n;
  };
  const paras = [...new Set([...pagesInPeriod].map(paraOf))].sort(
    (a, b) => a - b,
  );

  const grid = JUZ.map((j, i) => {
    const end = i < 29 ? JUZ[i + 1].page - 1 : TOTAL_PAGES;
    let n = 0;
    for (let p = j.page; p <= end; p++) {
      if (read.has(p)) {
        n++;
      }
    }
    const f = n / (end - j.page + 1);
    const bg = f >= 1 ? C.green : f > 0 ? C.sage : '#fff';
    return `<div class="para" style="background:${bg};color:${
      f > 0 ? '#fff' : C.muted
    }">${i + 1}</div>`;
  }).join('');

  return `<section>
  <h2>📖 ${withUrdu('Quran', 'قرآن')}</h2>
  <div class="row">
    ${ring(khatamPct, `${Math.round(khatamPct * 100)}%`, C.gold)}
    <div class="tiles">
      ${tile(String(total), tr('Pages read'))}
      ${tile(String(daysRead) + '/' + dates.length, tr('Days with reading'))}
      ${
        dates.length > 1
          ? tile((total / dates.length).toFixed(1), tr('Pages a day (avg)'))
          : ''
      }
      ${tile(
        `${goalDays}/${dates.length}`,
        tr('Days goal met ({n})', { n: `${r.goals.pages} ${tr('pg')}` }),
        C.gold,
      )}
    </div>
  </div>
  ${
    dates.length > 1
      ? `<h3>${tr('Pages each day')}</h3>${bars(
          per.map((v, i) => ({
            label: dayLabel(dates[i], r.period),
            parts: [{ v, color: C.gold }],
          })),
          { goal: r.goals.pages, height: 120 },
        )}`
      : ''
  }
  <p class="note">${
    paras.length
      ? tr('Read from chapter {list} in this period.', {
          list: paras.join(', '),
        })
      : tr('No reading recorded in this period.')
  }</p>
  <h3>${tr('Current khatam')} · ${tr('{n} pages', {
    n: `${read.size}/${TOTAL_PAGES}`,
  })} · ${tr('{n} chapters complete', { n: `${parasDone}/30` })}</h3>
  <div class="paras">${grid}</div>
  <div class="legend"><span style="background:${C.green}"></span>${tr(
    'Complete',
  )} <span style="background:${C.sage}"></span>${tr(
    'Started',
  )} <span style="background:#fff;border:1px solid ${C.border}"></span>${tr(
    'Not started',
  )}</div>
  <div class="tiles">
    ${tile(days(streak.current), tr('Reading streak'))}
    ${tile(days(streak.best), tr('Best streak'))}
    ${tile(String(r.khatam.done.length), tr('Khatams completed'), C.gold)}
  </div>
</section>`;
}

function tasbihSection(r: ReportInput, dates: Date[]) {
  const per = dates.map(d => tasbihCount(r.days[dayKey(d)]));
  const total = per.reduce((a, b) => a + b, 0);
  const by: Record<string, number> = {};
  dates.forEach(d =>
    Object.entries(r.days[dayKey(d)]?.t ?? {}).forEach(([k, v]) => {
      by[k] = (by[k] ?? 0) + v;
    }),
  );
  const top = Object.entries(by).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...top.map(x => x[1]));
  return `<section>
  <h2>📿 ${withUrdu('Tasbih', 'تسبیح')}</h2>
  <div class="tiles">
    ${tile(String(total), tr('Total dhikr'))}
    ${tile(
      `${per.filter(n => n >= r.goals.tasbih).length}/${dates.length}`,
      tr('Days goal met ({n})', { n: r.goals.tasbih }),
      C.gold,
    )}
  </div>
  ${
    top.length
      ? `<table class="hbars">${top
          .map(
            ([k, v]) =>
              `<tr><td class="l">${esc(
                k,
              )}</td><td><div class="hb"><div style="width:${pct(
                v,
                max,
              )}%;background:${C.orange}"></div></div></td><td>${v}</td></tr>`,
          )
          .join('')}</table>`
      : `<p class="note">${tr('No tasbih recorded in this period.')}</p>`
  }
</section>`;
}

export function buildReportHtml(r: ReportInput) {
  const { dates, title } = reportRange(r.period, r.anchor);
  const heading =
    r.kind === 'namaz'
      ? tr('Namaz Report')
      : r.kind === 'quran'
      ? tr('Quran Report')
      : tr('Worship Report');
  const body = [
    r.kind !== 'quran' ? namazSection(r, dates) : '',
    r.kind !== 'namaz' ? quranSection(r, dates) : '',
    r.kind === 'all' ? tasbihSection(r, dates) : '',
  ].join('');
  const now = new Date();
  return `<!DOCTYPE html><html dir="${
    isRtl() ? 'rtl' : 'ltr'
  }"><head><meta charset="utf-8"/>
<style>
  * { box-sizing: border-box; }
  body { font-family: sans-serif; color: ${
    C.text
  }; margin: 0; font-size: 12px; }
  header { background: ${
    C.green
  }; color: #fff; padding: 18px 22px; border-radius: 12px; }
  header .app { color: #E9CF8C; font-size: 12px; letter-spacing: 1px; }
  header h1 { margin: 4px 0 2px; font-size: 22px; }
  header .who { font-size: 15px; }
  header .when { opacity: .85; margin-top: 4px; }
  section { border: 1px solid ${
    C.border
  }; border-radius: 12px; padding: 14px 16px; margin-top: 14px; page-break-inside: avoid; }
  h2 { margin: 0 0 10px; font-size: 17px; color: ${C.green}; }
  h3 { margin: 14px 0 6px; font-size: 12px; color: ${
    C.muted
  }; text-transform: uppercase; letter-spacing: ${isRtl() ? 0 : '.5px'}; }
  .row { display: flex; align-items: center; gap: 14px; }
  .tiles { display: flex; flex-wrap: wrap; gap: 8px; flex: 1; margin-top: 6px; }
  .tile { background: ${
    C.cream
  }; border-radius: 8px; padding: 8px 10px; min-width: 92px; }
  .tv { font-size: 17px; font-weight: 700; }
  .tl { color: ${C.muted}; font-size: 10px; margin-top: 2px; }
  table { border-collapse: collapse; width: 100%; }
  .grid th, .grid td { border-bottom: 1px solid ${
    C.border
  }; padding: 4px; text-align: center; }
  .grid th { color: ${C.muted}; font-size: 10px; font-weight: 600; }
  .l { text-align: start !important; white-space: nowrap; }
  .m { display: inline-block; width: 18px; height: 18px; line-height: 18px; border-radius: 9px; color: #fff; font-size: 11px; font-weight: 700; text-align: center; }
  .dash { color: #bbb; }
  .legend { color: ${C.muted}; font-size: 10px; margin-top: 6px; }
  .legend span:not(.m):not(.dash) { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin: 0 3px 0 8px; vertical-align: middle; }
  .hbars td { padding: 3px 4px; }
  .hbars td:first-child { width: 110px; }
  .hbars td:last-child { width: 60px; text-align: end; }
  .hb { background: ${
    C.cream
  }; border-radius: 4px; height: 10px; overflow: hidden; }
  .hb div { background: ${C.green}; height: 100%; }
  .paras { display: grid; grid-template-columns: repeat(15, 1fr); gap: 4px; }
  .para { border: 1px solid ${
    C.border
  }; border-radius: 4px; text-align: center; padding: 4px 0; font-size: 10px; font-weight: 700; }
  .note { color: ${C.muted}; margin: 8px 0 0; }
  footer { color: ${
    C.muted
  }; font-size: 10px; text-align: center; margin-top: 16px; }
</style></head><body>
<header>
  <div class="app">NOOR UL QURAN · نور القرآن</div>
  <h1>${heading}</h1>
  ${r.name.trim() ? `<div class="who">${esc(r.name.trim())}</div>` : ''}
  <div class="when">${title}</div>
</header>
${body}
<footer>${tr('Generated on {date}', { date: fmt(now) })} ${String(
    now.getHours(),
  ).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} · ${tr(
    'Recorded in the Noor ul Quran app on the phone',
  )}</footer>
</body></html>`;
}

/** Create the PDF and open the share sheet (WhatsApp, email, …). */
export async function shareReport(r: ReportInput) {
  const html = buildReportHtml(r);
  const who = r.name.trim().replace(/[^\w]+/g, '-') || 'My';
  const kind = { namaz: 'Namaz', quran: 'Quran', all: 'Worship' }[r.kind];
  const period = { day: 'Daily', week: 'Weekly', month: 'Monthly' }[r.period];
  const file = await generatePDF({
    html,
    fileName: `${who}-${kind}-${period}-Report-${dayKey(r.anchor)}`,
    width: 595, // A4 in points
    height: 842,
    padding: 24,
    bgColor: '#FFFFFF',
    shouldPrintBackgrounds: true,
  });
  await Share.open({
    url: `file://${file.filePath}`,
    type: 'application/pdf',
    title: tr('Progress report (PDF)'),
    failOnCancel: false,
  });
}
