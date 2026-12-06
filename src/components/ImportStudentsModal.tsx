import React, { useState } from 'react';
import { Users, X, Upload, Check } from 'lucide-react';

interface ImportStudentsModalProps {
  open: boolean;
  currentCount: number;
  onClose: () => void;
  onImport: (names: string[], replaceExisting: boolean) => void;
}

export const ImportStudentsModal: React.FC<ImportStudentsModalProps> = ({
  open,
  currentCount,
  onClose,
  onImport,
}) => {
  const [rawText, setRawText] = useState('');
  const [replaceExisting, setReplaceExisting] = useState(true);

  if (!open) return null;

  const parseNames = (input: string): string[] => {
    return input
      .split(/\r?\n/)
      .map((line) =>
        line
          // Remove leading numbers like "01 - ", "1.", "1)" or tab-separated columns
          .replace(/^\s*\d+\s*[-.)\t:]\s*/, '')
          .split('\t')[0]
          .trim()
      )
      .filter((line) => line.length > 0);
  };

  const parsedNames = parseNames(rawText);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const lines = reader.result
          .split(/\r?\n/)
          .map((l) => l.split(',')[0].replace(/^"|"$/g, '').trim())
          .filter(Boolean);
        setRawText(lines.join('\n'));
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedNames.length === 0) return;
    onImport(parsedNames, replaceExisting);
    setRawText('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-cyan-700" />
            <h2 id="import-modal-title" className="text-base font-bold text-slate-900">
              استيراد قائمة التلاميذ دفعة واحدة
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>الصق أسماء التلاميذ (اسم في كل سطر) من Word أو Excel أو ملف نصي.</span>
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors">
              <Upload className="h-3.5 w-3.5" />
              <span>رفع ملف CSV / TXT</span>
              <input
                type="file"
                accept=".txt,.csv"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            rows={9}
            placeholder={'مثال:\nبن علي محمد\nقاسمي مريم\nبوزيد يوسف\n...'}
            className="w-full rounded-lg border border-slate-300 bg-slate-50/50 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-700 focus:bg-white focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-4 text-xs text-slate-700">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  checked={replaceExisting}
                  onChange={() => setReplaceExisting(true)}
                  className="accent-cyan-700"
                />
                <span>استبدال القائمة الحالية</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  checked={!replaceExisting}
                  onChange={() => setReplaceExisting(false)}
                  className="accent-cyan-700"
                />
                <span>ملء الصفوف الفارغة فقط</span>
              </label>
            </div>

            <span className="text-xs font-semibold text-slate-600 tabular-nums">
              الأسماء المكتشفة: {parsedNames.length} / السعة الحالية: {currentCount}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={parsedNames.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-700 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Check className="h-4 w-4" />
              <span>تطبيق القائمة ({parsedNames.length})</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
