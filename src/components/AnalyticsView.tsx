import React from 'react';
import { BarChart3, ArrowRight, CheckCircle2, AlertTriangle } from 'lucide-react';
import { SheetState } from '../types/assessment';
import { calcRowTotals, formatScore, parseScore } from '../utils/storage';

interface AnalyticsViewProps {
  sheet: SheetState;
  fieldName: string;
  levelName: string;
  sectionLabel: string;
  onGoToEditor: () => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  sheet,
  fieldName,
  levelName,
  sectionLabel,
  onGoToEditor,
}) => {
  const activeRows = sheet.rows.slice(0, sheet.rowCount);
  const evaluated = activeRows
    .map((r, idx) => ({ row: r, index: idx, totals: calcRowTotals(r) }))
    .filter((item) => item.totals.hasAnyScore);

  const namedCount = activeRows.filter((r) => r.name.trim().length > 0).length;

  if (evaluated.length === 0) {
    return (
      <div className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-10 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
          <BarChart3 className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">لا توجد نقاط مرصودة بعد في هذه البطاقة</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 leading-relaxed">
          بمجرد إدخال نقاط السلوك أو التحكم الحركي للتلاميذ في بطاقة {levelName} ({sectionLabel})،
          ستظهر هنا الإحصائيات الفورية ومعدلات التحكم في المؤشرات.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3 text-xs text-slate-500">
          <span>الميدان: {fieldName}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">التلاميذ المسجلون: {namedCount}</span>
        </div>
        <button
          type="button"
          onClick={onGoToEditor}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-cyan-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-800 transition-colors cursor-pointer"
        >
          <ArrowRight className="h-4 w-4" />
          <span>العودة إلى محرر البطاقة</span>
        </button>
      </div>
    );
  }

  const count = evaluated.length;
  const avgTotal = evaluated.reduce((sum, x) => sum + x.totals.total, 0) / count;
  const avgBehavior = evaluated.reduce((sum, x) => sum + x.totals.behaviorSum, 0) / count;
  const avgSkills = evaluated.reduce((sum, x) => sum + x.totals.skillsSum, 0) / count;
  const passCount = evaluated.filter((x) => x.totals.total >= 5).length;
  const passRate = (passCount / count) * 100;
  const highest = Math.max(...evaluated.map((x) => x.totals.total));
  const lowest = Math.min(...evaluated.map((x) => x.totals.total));

  const buckets = [
    { label: '0 – 2.5', count: 0 },
    { label: '3 – 4.5', count: 0 },
    { label: '5 – 6.5', count: 0 },
    { label: '7 – 8.5', count: 0 },
    { label: '9 – 10', count: 0 },
  ];

  evaluated.forEach(({ totals }) => {
    const t = totals.total;
    if (t < 3) buckets[0].count++;
    else if (t < 5) buckets[1].count++;
    else if (t < 7) buckets[2].count++;
    else if (t < 9) buckets[3].count++;
    else buckets[4].count++;
  });

  const maxBucket = Math.max(1, ...buckets.map((b) => b.count));

  const indicatorStats = sheet.metadata.indicatorHeaders.map((label, idx) => {
    const maxPt = sheet.metadata.indicatorMaxPoints[idx] || 0.5;
    let sum = 0;
    let filled = 0;
    evaluated.forEach(({ row }) => {
      const val = row.indicators[idx];
      if (val && val.trim() !== '') {
        sum += parseScore(val);
        filled++;
      }
    });
    const avg = filled > 0 ? sum / filled : 0;
    const pct = maxPt > 0 ? Math.min(100, (avg / maxPt) * 100) : 0;
    return { label, avg, maxPt, pct, filled };
  });

  const sortedStudents = [...evaluated].sort((a, b) => b.totals.total - a.totals.total);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>{fieldName}</span>
            <span aria-hidden="true">·</span>
            <span>{levelName}</span>
            <span aria-hidden="true">·</span>
            <span>{sectionLabel}</span>
          </div>
          <h2 className="mt-1 text-xl font-bold text-slate-900">
            تحليل نتائج التقويم المستمر
          </h2>
        </div>

        <button
          type="button"
          onClick={onGoToEditor}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <ArrowRight className="h-4 w-4" />
          <span>العودة للبطاقة</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">المعدل العام للقسم</div>
          <div className="mt-2 font-mono text-2xl font-bold text-cyan-800 tabular-nums">
            {formatScore(avgTotal)} <span className="text-sm font-normal text-slate-400">/ 10</span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">نسبة التحكم (≥ 5/10)</div>
          <div className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {Math.round(passRate)}%
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {passCount} من {count} تلاميذ
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">متوسط السلوك والمواظبة</div>
          <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {formatScore(avgBehavior)} <span className="text-sm font-normal text-slate-400">/ 4</span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">متوسط التحكم الحركي</div>
          <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {formatScore(avgSkills)} <span className="text-sm font-normal text-slate-400">/ 6</span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold text-slate-500">أعلى / أدنى نقطة</div>
          <div className="mt-2 font-mono text-xl font-bold text-slate-900 tabular-nums">
            {formatScore(highest)} / {formatScore(lowest)}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            تم تقويم {count} تلميذ
          </div>
        </div>
      </div>

      {/* Distribution + Top/Support Students */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <h3 className="text-sm font-bold text-slate-900">توزيع المعدلات على الفئات</h3>
          <div className="mt-5 space-y-3.5">
            {buckets.map((bucket) => {
              const widthPct = Math.round((bucket.count / maxBucket) * 100);
              return (
                <div key={bucket.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-slate-700 tabular-nums">
                      {bucket.label}
                    </span>
                    <span className="font-semibold text-slate-600 tabular-nums">
                      {bucket.count} تلميذ
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded bg-slate-100">
                    <div
                      className="h-full rounded bg-cyan-700 transition-all duration-300"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <h3 className="text-sm font-bold text-slate-900">
            قائمة الترتيب السريع ({sortedStudents.length} تلاميذ)
          </h3>
          <div className="mt-3 max-h-64 overflow-y-auto border-t border-slate-100">
            <table className="w-full text-right text-xs">
              <thead className="sticky top-0 bg-slate-50 text-slate-600">
                <tr className="border-b border-slate-200">
                  <th className="py-2 px-2 font-semibold">الرقم</th>
                  <th className="py-2 px-2 font-semibold">الاسم واللقب</th>
                  <th className="py-2 px-2 font-semibold text-center">السلوك / 4</th>
                  <th className="py-2 px-2 font-semibold text-center">التحكم / 6</th>
                  <th className="py-2 px-2 font-semibold text-center">المعدل / 10</th>
                  <th className="py-2 px-2 font-semibold">التقدير</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedStudents.map(({ row, index, totals }) => {
                  const ok = totals.total >= 5;
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/80">
                      <td className="py-2 px-2 font-mono tabular-nums text-slate-500">
                        {String(index + 1).padStart(2, '0')}
                      </td>
                      <td className="py-2 px-2 font-semibold text-slate-900">
                        {row.name.trim() || `تلميذ رقم ${index + 1}`}
                      </td>
                      <td className="py-2 px-2 text-center font-mono tabular-nums text-slate-700">
                        {formatScore(totals.behaviorSum)}
                      </td>
                      <td className="py-2 px-2 text-center font-mono tabular-nums text-slate-700">
                        {formatScore(totals.skillsSum)}
                      </td>
                      <td className="py-2 px-2 text-center font-mono font-bold tabular-nums text-slate-900">
                        {formatScore(totals.total)}
                      </td>
                      <td className="py-2 px-2">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            ok ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {ok ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5" />
                          )}
                          <span>{ok ? 'متحكم' : 'يحتاج مرافقة'}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Indicator Mastery Breakdown */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="text-sm font-bold text-slate-900">
          نسبة التحكم في مؤشرات الميدان (12 مؤشراً)
        </h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {indicatorStats.map((item, idx) => (
            <div key={idx} className="rounded-lg border border-slate-200/80 bg-slate-50/50 p-3">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 leading-snug">
                  {idx + 1}. {item.label}
                </span>
                <span className="shrink-0 font-mono text-xs font-bold text-cyan-800 tabular-nums">
                  {Math.round(item.pct)}%
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded bg-slate-200">
                <div
                  className={`h-full rounded ${
                    item.pct >= 65 ? 'bg-emerald-600' : item.pct >= 45 ? 'bg-cyan-700' : 'bg-amber-600'
                  }`}
                  style={{ width: `${Math.round(item.pct)}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                <span>المتوسط: {formatScore(item.avg)} / {formatScore(item.maxPt)}</span>
                <span>مرصود: {item.filled}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
