import React, { useState } from 'react';
import { BookOpen, ArrowUpLeft } from 'lucide-react';
import { CURRICULUM_FIELDS } from '../data/curriculum';

interface CurriculumGuideViewProps {
  activeFieldId: number;
  activeLevelId: number;
  onSelectLevel: (fieldId: number, levelId: number) => void;
}

export const CurriculumGuideView: React.FC<CurriculumGuideViewProps> = ({
  activeFieldId,
  activeLevelId,
  onSelectLevel,
}) => {
  const [selectedField, setSelectedField] = useState(activeFieldId);
  const field = CURRICULUM_FIELDS[selectedField] ?? CURRICULUM_FIELDS[0];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            دليل الميادين والمعايير والمؤشرات الرسمية
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            توزيع معايير التقويم المستمر (04 نقاط للسلوك + 06 نقاط للتحكم الحركي) للسنوات الخمس وفق الوثيقة الرسمية.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          {CURRICULUM_FIELDS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSelectedField(f.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                selectedField === f.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {f.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5">
        {field.levels.map((level) => {
          const isCurrent = selectedField === activeFieldId && level.id === activeLevelId;
          return (
            <div
              key={level.id}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <BookOpen className="h-4 w-4 text-cyan-700" />
                  <h3 className="text-base font-bold text-slate-900">{level.name}</h3>
                  <span className="text-xs text-slate-500">
                    · السعة الافتراضية: {level.defaultRows} تلميذاً · معيار السلوك الثاني: {level.secondBehavior}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectLevel(selectedField, level.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-cyan-50 text-cyan-800 border border-cyan-200'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  <span>{isCurrent ? 'البطاقة المفتوحة حالياً' : 'فتح هذه البطاقة'}</span>
                  <ArrowUpLeft className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {level.groups.map((grp, gIdx) => (
                  <div
                    key={gIdx}
                    className="rounded-lg border border-slate-200/80 bg-slate-50/50 p-3.5"
                  >
                    <div className="text-xs font-bold text-slate-900 leading-relaxed">
                      0{gIdx + 1}. {grp.title}
                    </div>
                    <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600">
                      {grp.indicators.map((ind, iIdx) => (
                        <li key={iIdx} className="flex items-start justify-between gap-2">
                          <span>• {ind}</span>
                          <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">
                            0.5 ن
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
