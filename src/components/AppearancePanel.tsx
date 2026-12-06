import React from 'react';
import { X, RotateCcw, Palette, Building2, Check } from 'lucide-react';
import { DEFAULT_THEME_COLORS, THEME_PRESETS } from '../data/curriculum';
import { TeacherProfile, ThemeColors } from '../types/assessment';

interface AppearancePanelProps {
  open: boolean;
  colors: ThemeColors;
  profile: TeacherProfile;
  onClose: () => void;
  onChangeColors: (next: ThemeColors) => void;
  onChangeProfile: (next: TeacherProfile) => void;
  onApplyProfileToCurrent: () => void;
  onApplyProfileToAll: () => void;
}

const COLOR_LABELS: { key: keyof ThemeColors; label: string }[] = [
  { key: 'title', label: 'لون العنوان والترويسة الرئيسية' },
  { key: 'head', label: 'لون خلفية المعايير' },
  { key: 'sub', label: 'لون خلفية المؤشرات' },
  { key: 'zebra', label: 'لون الصفوف الزوجية' },
  { key: 'sum', label: 'لون أعمدة المجموع والمعدل' },
  { key: 'line', label: 'لون حدود الجدول' },
];

export const AppearancePanel: React.FC<AppearancePanelProps> = ({
  open,
  colors,
  profile,
  onClose,
  onChangeColors,
  onChangeProfile,
  onApplyProfileToCurrent,
  onApplyProfileToAll,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40"
      role="dialog"
      aria-modal="true"
      aria-labelledby="appearance-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl border-r border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-cyan-700" />
            <h2 id="appearance-title" className="text-base font-bold text-slate-900">
              تخصيص الألوان والبيانات الثابتة
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-7">
          {/* Teacher & School Global Profile */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Building2 className="h-4 w-4 text-cyan-700" />
              <span>البيانات الثابتة للمؤسسة والأستاذ</span>
            </div>
            <p className="text-xs text-slate-500">
              احفظ بياناتك هنا لتعبئة ترويسة البطاقات تلقائياً دون إعادة كتابتها في كل مستوى.
            </p>

            <div className="grid gap-3">
              <label className="block text-xs font-semibold text-slate-700">
                المؤسسة (المدرسة الابتدائية)
                <input
                  type="text"
                  value={profile.school}
                  onChange={(e) => onChangeProfile({ ...profile, school: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-700 focus:outline-none"
                />
              </label>

              <label className="block text-xs font-semibold text-slate-700">
                اسم الأستاذ(ة)
                <input
                  type="text"
                  value={profile.teacher}
                  onChange={(e) => onChangeProfile({ ...profile, teacher: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-700 focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-semibold text-slate-700">
                  المادة
                  <input
                    type="text"
                    value={profile.subject}
                    onChange={(e) => onChangeProfile({ ...profile, subject: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-700 focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-semibold text-slate-700">
                  السنة الدراسية
                  <input
                    type="text"
                    value={profile.academicYear}
                    onChange={(e) => onChangeProfile({ ...profile, academicYear: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-700 focus:outline-none tabular-nums"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={onApplyProfileToCurrent}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5 text-cyan-700" />
                  <span>تطبيق على البطاقة الحالية</span>
                </button>
                <button
                  type="button"
                  onClick={onApplyProfileToAll}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-800 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>تعميم على جميع البطاقات</span>
                </button>
              </div>
            </div>
          </section>

          <hr className="border-slate-200" />

          {/* Theme Presets */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">التنسيقات اللونية الجاهزة</span>
              <button
                type="button"
                onClick={() => onChangeColors(DEFAULT_THEME_COLORS)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>الألوان الأصلية</span>
              </button>
            </div>

            <div className="grid gap-2">
              {THEME_PRESETS.map((preset) => {
                const isActive =
                  preset.colors.title.toLowerCase() === colors.title.toLowerCase() &&
                  preset.colors.head.toLowerCase() === colors.head.toLowerCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onChangeColors(preset.colors)}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-right text-xs font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'border-cyan-700 bg-cyan-50/60 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{preset.label}</span>
                    <span className="flex items-center gap-1">
                      {[preset.colors.title, preset.colors.head, preset.colors.sum].map((hex, i) => (
                        <span
                          key={i}
                          className="h-4 w-4 rounded border border-slate-300"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <hr className="border-slate-200" />

          {/* Individual Color Pickers */}
          <section className="space-y-3">
            <span className="block text-sm font-bold text-slate-900">تخصيص الألوان يدوياً</span>
            <div className="space-y-2.5">
              {COLOR_LABELS.map(({ key, label }) => (
                <label
                  key={key}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
                >
                  <span>{label}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-slate-500 uppercase">
                      {colors[key]}
                    </span>
                    <input
                      type="color"
                      value={colors[key]}
                      onChange={(e) => onChangeColors({ ...colors, [key]: e.target.value })}
                      className="h-7 w-10 cursor-pointer rounded border border-slate-300 bg-transparent p-0"
                    />
                  </div>
                </label>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
