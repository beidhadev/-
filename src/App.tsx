import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Printer,
  Users,
  Download,
  Upload,
  Trash2,
  ZoomIn,
  ZoomOut,
  Plus,
  Copy,
  Check,
} from 'lucide-react';
import {
  CURRICULUM_FIELDS,
  getContrastTextForHex,
} from './data/curriculum';
import {
  SectionInfo,
  SheetState,
  TeacherProfile,
  ThemeColors,
} from './types/assessment';
import {
  calcRowTotals,
  clearSheetState,
  createDefaultSheet,
  createEmptyRow,
  exportAllWorkspaceBackup,
  exportSheetToCSV,
  formatScore,
  importAllWorkspaceBackup,
  loadSections,
  loadSheetState,
  loadTeacherProfile,
  loadThemeColors,
  saveSections,
  saveSheetState,
  saveTeacherProfile,
  saveThemeColors,
} from './utils/storage';
import { A4Sheet } from './components/A4Sheet';
import { ImportStudentsModal } from './components/ImportStudentsModal';
import { AnalyticsView } from './components/AnalyticsView';
import { CurriculumGuideView } from './components/CurriculumGuideView';
import { AppearancePanel } from './components/AppearancePanel';

type ActiveView = 'editor' | 'analytics' | 'guide';

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('editor');
  const [fieldId, setFieldId] = useState<number>(() => {
    try {
      return Number(sessionStorage.getItem('eps_active_field')) || 0;
    } catch {
      return 0;
    }
  });
  const [levelId, setLevelId] = useState<number>(() => {
    try {
      return Number(sessionStorage.getItem('eps_active_level')) || 0;
    } catch {
      return 0;
    }
  });
  const [sections, setSections] = useState<SectionInfo[]>(() => loadSections());
  const [sectionId, setSectionId] = useState<string>(() => loadSections()[0]?.id || 'sec_1');

  const [profile, setProfile] = useState<TeacherProfile>(() => loadTeacherProfile());
  const [colors, setColors] = useState<ThemeColors>(() => loadThemeColors());

  const [sheet, setSheet] = useState<SheetState>(() =>
    loadSheetState(fieldId, levelId, sectionId, profile)
  );

  const [ecoPrint, setEcoPrint] = useState<boolean>(() => {
    try {
      return localStorage.getItem('eps_eco_print') !== '0';
    } catch {
      return true;
    }
  });
  const [printAllYears, setPrintAllYears] = useState<boolean>(false);

  const [zoom, setZoom] = useState<number>(1);
  const [autoFit, setAutoFit] = useState<boolean>(true);
  const stageContainerRef = useRef<HTMLDivElement>(null);

  const [importModalOpen, setImportModalOpen] = useState<boolean>(false);
  const [appearanceOpen, setAppearanceOpen] = useState<boolean>(false);
  const [confirmClear, setConfirmClear] = useState<boolean>(false);
  const [newSectionInput, setNewSectionInput] = useState<boolean>(false);
  const [newSectionName, setNewSectionName] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const backupInputRef = useRef<HTMLInputElement>(null);
  const clearTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2800);
  };

  // Sync CSS theme variables onto documentElement
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty('--sheet-title', colors.title);
    root.setProperty('--sheet-title-text', getContrastTextForHex(colors.title));
    root.setProperty('--sheet-head', colors.head);
    root.setProperty('--sheet-sub', colors.sub);
    root.setProperty('--sheet-zebra', colors.zebra);
    root.setProperty('--sheet-sum', colors.sum);
    root.setProperty('--sheet-line', colors.line);
    saveThemeColors(colors);
  }, [colors]);

  // Sync eco print class on body
  useEffect(() => {
    document.body.classList.toggle('eco-print', ecoPrint);
    try {
      localStorage.setItem('eps_eco_print', ecoPrint ? '1' : '0');
    } catch {
      // ignore
    }
  }, [ecoPrint]);

  // Persist active field/level in sessionStorage
  useEffect(() => {
    try {
      sessionStorage.setItem('eps_active_field', String(fieldId));
      sessionStorage.setItem('eps_active_level', String(levelId));
    } catch {
      // ignore
    }
  }, [fieldId, levelId]);

  // Reload sheet when field, level, or section changes
  useEffect(() => {
    const loaded = loadSheetState(fieldId, levelId, sectionId, profile);
    setSheet(loaded);
    setConfirmClear(false);
  }, [fieldId, levelId, sectionId]);

  // Responsive auto-fit zoom for the A4 sheet (210mm ~= 794px)
  useEffect(() => {
    if (!autoFit || activeView !== 'editor') return;
    const updateFit = () => {
      const container = stageContainerRef.current;
      if (!container) return;
      const availableWidth = container.clientWidth - 16;
      const nextZoom = Math.min(1.08, Math.max(0.42, availableWidth / 794));
      setZoom(Math.round(nextZoom * 100) / 100);
    };
    updateFit();
    window.addEventListener('resize', updateFit);
    return () => window.removeEventListener('resize', updateFit);
  }, [autoFit, activeView]);

  const handleSheetChange = (next: SheetState) => {
    setSheet(next);
    saveSheetState(fieldId, levelId, sectionId, next);
  };

  const handleRowCountChange = (count: number) => {
    const clamped = Math.max(15, Math.min(45, count));
    const nextRows = [...sheet.rows];
    while (nextRows.length < clamped) {
      nextRows.push(createEmptyRow(nextRows.length + 1));
    }
    handleSheetChange({
      ...sheet,
      rowCount: clamped,
      rows: nextRows,
    });
  };

  const handleImportStudents = (names: string[], replaceExisting: boolean) => {
    const neededCount = replaceExisting
      ? Math.max(sheet.rowCount, Math.min(45, names.length))
      : sheet.rowCount;
    const nextRows = [...sheet.rows];
    while (nextRows.length < neededCount) {
      nextRows.push(createEmptyRow(nextRows.length + 1));
    }

    if (replaceExisting) {
      for (let i = 0; i < nextRows.length; i++) {
        nextRows[i] = {
          ...nextRows[i],
          name: names[i] ?? '',
        };
      }
    } else {
      let nameCursor = 0;
      for (let i = 0; i < neededCount && nameCursor < names.length; i++) {
        if (!nextRows[i].name.trim()) {
          nextRows[i] = { ...nextRows[i], name: names[nameCursor++] };
        }
      }
    }

    handleSheetChange({
      ...sheet,
      rowCount: neededCount,
      rows: nextRows,
    });
    showToast(`تم استيراد ${names.length} تلميذاً بنجاح.`);
  };

  const handleQuickFillColumn = (
    type: 'behavior' | 'indicator',
    colIndex: number,
    value: string
  ) => {
    const hasNamedRows = sheet.rows.slice(0, sheet.rowCount).some((r) => r.name.trim() !== '');
    const nextRows = sheet.rows.map((row, idx) => {
      if (idx >= sheet.rowCount) return row;
      if (hasNamedRows && !row.name.trim()) return row;
      if (type === 'behavior') {
        const nextB = [...row.behaviors] as [string, string, string, string];
        nextB[colIndex] = value;
        return { ...row, behaviors: nextB };
      } else {
        const nextI = [...row.indicators];
        nextI[colIndex] = value;
        if (colIndex % 3 === 0) {
          nextI[colIndex + 1] = '';
          nextI[colIndex + 2] = '';
        }
        return { ...row, indicators: nextI };
      }
    });
    handleSheetChange({ ...sheet, rows: nextRows });
    showToast('تمت تعبئة العمود بنجاح.');
  };

  const handleCopyRosterToOtherFields = () => {
    const names = sheet.rows.slice(0, sheet.rowCount).map((r) => r.name);
    let updated = 0;
    CURRICULUM_FIELDS.forEach((f) => {
      if (f.id === fieldId) return;
      const target = loadSheetState(f.id, levelId, sectionId, profile);
      const nextRows = [...target.rows];
      while (nextRows.length < sheet.rowCount) {
        nextRows.push(createEmptyRow(nextRows.length + 1));
      }
      names.forEach((name, idx) => {
        nextRows[idx] = { ...nextRows[idx], name };
      });
      saveSheetState(f.id, levelId, sectionId, {
        ...target,
        rowCount: sheet.rowCount,
        rows: nextRows,
      });
      updated++;
    });
    showToast(`تم نسخ قائمة التلاميذ إلى الميدانين الآخرين (${updated} بطاقات).`);
  };

  const handleClearSheet = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
      clearTimerRef.current = window.setTimeout(() => setConfirmClear(false), 4000);
      return;
    }
    if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
    setConfirmClear(false);
    clearSheetState(fieldId, levelId, sectionId);
    const fresh = createDefaultSheet(fieldId, levelId, profile);
    setSheet(fresh);
    showToast('تم مسح بيانات البطاقة الحالية.');
  };

  const handleAddSection = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newSectionName.trim();
    if (!label) return;
    const id = `sec_${Date.now()}`;
    const next = [...sections, { id, label }];
    setSections(next);
    saveSections(next);
    setSectionId(id);
    setNewSectionName('');
    setNewSectionInput(false);
    showToast(`تمت إضافة "${label}".`);
  };

  const handleProfileChange = (nextProfile: TeacherProfile) => {
    setProfile(nextProfile);
    saveTeacherProfile(nextProfile);
  };

  const applyProfileToCurrent = () => {
    handleSheetChange({
      ...sheet,
      metadata: {
        ...sheet.metadata,
        school: profile.school,
        teacher: profile.teacher,
        subject: profile.subject,
        academicYear: profile.academicYear,
      },
    });
    showToast('تم تحديث بيانات الترويسة في البطاقة الحالية.');
  };

  const applyProfileToAll = () => {
    CURRICULUM_FIELDS.forEach((f) => {
      f.levels.forEach((lvl) => {
        sections.forEach((sec) => {
          const existing = loadSheetState(f.id, lvl.id, sec.id, profile);
          saveSheetState(f.id, lvl.id, sec.id, {
            ...existing,
            metadata: {
              ...existing.metadata,
              school: profile.school,
              teacher: profile.teacher,
              subject: profile.subject,
              academicYear: profile.academicYear,
            },
          });
        });
      });
    });
    applyProfileToCurrent();
    showToast('تم تعميم بيانات المؤسسة والأستاذ على جميع البطاقات.');
  };

  const handleBackupImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        if (typeof reader.result !== 'string') return;
        const count = importAllWorkspaceBackup(reader.result);
        setSections(loadSections());
        setProfile(loadTeacherProfile());
        setColors(loadThemeColors());
        setSheet(loadSheetState(fieldId, levelId, sectionId, loadTeacherProfile()));
        showToast(`تمت استعادة ${count} سجلات بنجاح.`);
      } catch {
        showToast('تعذر قراءة ملف النسخة الاحتياطية.');
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const activeField = CURRICULUM_FIELDS[fieldId] ?? CURRICULUM_FIELDS[0];
  const activeLevel = activeField.levels[levelId] ?? activeField.levels[0];
  const activeSection = sections.find((s) => s.id === sectionId) ?? sections[0];

  const liveSummary = useMemo(() => {
    const rows = sheet.rows.slice(0, sheet.rowCount);
    const named = rows.filter((r) => r.name.trim() !== '').length;
    const evals = rows.map(calcRowTotals).filter((t) => t.hasAnyScore);
    const avg =
      evals.length > 0
        ? evals.reduce((acc, t) => acc + t.total, 0) / evals.length
        : null;
    return { named, evaluated: evals.length, avg };
  }, [sheet]);

  const allYearsSheets = useMemo(() => {
    if (!printAllYears) return [];
    return activeField.levels.map((lvl) => ({
      levelId: lvl.id,
      state:
        lvl.id === levelId
          ? sheet
          : loadSheetState(fieldId, lvl.id, sectionId, profile),
    }));
  }, [printAllYears, activeField, fieldId, levelId, sectionId, profile, sheet]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 py-3 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveView('editor');
            }}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            بطاقة التقويم المستمر
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => setActiveView('editor')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                activeView === 'editor'
                  ? 'border-cyan-700 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              محرر البطاقة
            </button>
            <button
              type="button"
              onClick={() => setActiveView('analytics')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                activeView === 'analytics'
                  ? 'border-cyan-700 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              تحليل النتائج
            </button>
            <button
              type="button"
              onClick={() => setActiveView('guide')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                activeView === 'guide'
                  ? 'border-cyan-700 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              دليل المؤشرات
            </button>
            <button
              type="button"
              onClick={() => setAppearanceOpen(true)}
              className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-slate-900 transition-colors cursor-pointer"
            >
              الألوان والبيانات
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-cyan-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>طباعة البطاقة</span>
            </button>
          </div>
        </div>

        {/* Mobile Secondary View Switcher (compact single row) */}
        <div className="flex md:hidden items-center gap-1 border-t border-slate-100 bg-slate-50 px-3 py-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveView('editor')}
            className={`rounded-md px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
              activeView === 'editor' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            محرر البطاقة
          </button>
          <button
            type="button"
            onClick={() => setActiveView('analytics')}
            className={`rounded-md px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
              activeView === 'analytics' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            تحليل النتائج
          </button>
          <button
            type="button"
            onClick={() => setActiveView('guide')}
            className={`rounded-md px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
              activeView === 'guide' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            دليل المؤشرات
          </button>
          <button
            type="button"
            onClick={() => setAppearanceOpen(true)}
            className="rounded-md px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 text-slate-600"
          >
            الألوان والبيانات
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="no-print mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
        {activeView === 'editor' && (
          <div className="space-y-4">
            {/* Workspace Control Toolbar */}
            <section className="rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* Field, Section & Row Count */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <span>الميدان:</span>
                    <select
                      value={fieldId}
                      onChange={(e) => setFieldId(Number(e.target.value))}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-cyan-700 focus:outline-none cursor-pointer"
                    >
                      {CURRICULUM_FIELDS.map((f) => (
                        <option key={f.id} value={f.id}>
                          ميدان {f.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="flex items-center gap-1.5">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <span>الفوج:</span>
                      <select
                        value={sectionId}
                        onChange={(e) => setSectionId(e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-cyan-700 focus:outline-none cursor-pointer"
                      >
                        {sections.map((sec) => (
                          <option key={sec.id} value={sec.id}>
                            {sec.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    {!newSectionInput ? (
                      <button
                        type="button"
                        onClick={() => setNewSectionInput(true)}
                        title="إضافة فوج جديد (مثلاً الفوج ب)"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <form onSubmit={handleAddSection} className="flex items-center gap-1">
                        <input
                          type="text"
                          value={newSectionName}
                          onChange={(e) => setNewSectionName(e.target.value)}
                          placeholder="اسم الفوج"
                          autoFocus
                          className="w-24 rounded-lg border border-cyan-700 px-2 py-1 text-xs focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="rounded-lg bg-cyan-700 px-2 py-1 text-xs font-semibold text-white cursor-pointer"
                        >
                          إضافة
                        </button>
                      </form>
                    )}
                  </div>

                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <span>الصفوف:</span>
                    <select
                      value={sheet.rowCount}
                      onChange={(e) => handleRowCountChange(Number(e.target.value))}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs font-semibold text-slate-900 tabular-nums focus:border-cyan-700 focus:outline-none cursor-pointer"
                    >
                      {[20, 25, 30, 32, 35, 38, 40, 42, 45].map((n) => (
                        <option key={n} value={n}>
                          {n} تلميذاً
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Action Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setImportModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <Users className="h-3.5 w-3.5 text-cyan-700" />
                    <span>استيراد التلاميذ</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyRosterToOtherFields}
                    title="نسخ أسماء التلاميذ الحالية إلى الميدانين الآخرين لنفس القسم"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5 text-slate-600" />
                    <span>نسخ الأسماء للميادين</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      exportSheetToCSV(
                        sheet,
                        `بطاقة-${activeLevel.shortName}-${activeField.shortName}-${activeSection.label}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-emerald-700" />
                    <span>تصدير CSV</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      exportAllWorkspaceBackup();
                      showToast('تم تنزيل نسخة احتياطية كاملة بصيغة JSON.');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-slate-600" />
                    <span>نسخة احتياطية</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => backupInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5 text-slate-600" />
                    <span>استعادة</span>
                  </button>
                  <input
                    ref={backupInputRef}
                    type="file"
                    accept=".json"
                    onChange={handleBackupImport}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={handleClearSheet}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      confirmClear
                        ? 'border-red-600 bg-red-600 text-white'
                        : 'border-slate-300 bg-white text-red-700 hover:bg-red-50'
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{confirmClear ? 'اضغط للتأكيد' : 'مسح البطاقة'}</span>
                  </button>
                </div>
              </div>

              {/* Second Row: Print Options, Live Summary & Zoom */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-4 text-slate-700">
                  <label className="flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ecoPrint}
                      onChange={(e) => setEcoPrint(e.target.checked)}
                      className="h-4 w-4 accent-cyan-700"
                    />
                    <span>توفير الحبر عند الطباعة</span>
                  </label>

                  <label className="flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={printAllYears}
                      onChange={(e) => setPrintAllYears(e.target.checked)}
                      className="h-4 w-4 accent-cyan-700"
                    />
                    <span>طباعة كل السنوات الخمس للميدان (5 صفحات A4)</span>
                  </label>
                </div>

                {/* Unboxed clean metadata summary + zoom controls */}
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                    <span>التلاميذ: {liveSummary.named}</span>
                    <span aria-hidden="true">·</span>
                    <span>المقوّمون: {liveSummary.evaluated}</span>
                    {liveSummary.avg !== null && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-slate-800">
                          المعدل: {formatScore(liveSummary.avg)} / 10
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAutoFit(false);
                        setZoom((z) => Math.max(0.45, Math.round((z - 0.1) * 100) / 100));
                      }}
                      className="rounded p-1 text-slate-700 hover:bg-white cursor-pointer"
                      aria-label="تصغير"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoFit(true)}
                      className={`rounded px-2 py-0.5 text-[11px] font-semibold tabular-nums cursor-pointer ${
                        autoFit ? 'bg-white text-cyan-800 shadow-sm' : 'text-slate-700'
                      }`}
                    >
                      {autoFit ? 'ملاءمة' : `${Math.round(zoom * 100)}%`}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAutoFit(false);
                        setZoom((z) => Math.min(1.35, Math.round((z + 0.1) * 100) / 100));
                      }}
                      className="rounded p-1 text-slate-700 hover:bg-white cursor-pointer"
                      aria-label="تكبير"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Sidebar Level Selector + A4 Sheet Canvas */}
            <div className="flex flex-col lg:flex-row items-start gap-5">
              {/* Level Navigation Sidebar */}
              <aside className="w-full lg:w-52 shrink-0 rounded-xl border border-slate-200 bg-white p-2.5 lg:sticky lg:top-20">
                <div className="px-2 pb-2 text-xs font-bold text-slate-500">
                  المستويات الدراسية
                </div>
                <div className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
                  {activeField.levels.map((lvl) => {
                    const isSelected = lvl.id === levelId;
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => setLevelId(lvl.id)}
                        className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-cyan-700 text-white'
                            : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span>{lvl.name}</span>
                        <span
                          className={`mr-2 font-mono text-[11px] tabular-nums ${
                            isSelected ? 'text-cyan-100' : 'text-slate-400'
                          }`}
                        >
                          {lvl.defaultRows}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="hidden lg:block mt-4 border-t border-slate-100 pt-3 px-2 space-y-1.5 text-[11px] text-slate-500 leading-relaxed">
                  <div className="font-semibold text-slate-700">تلميحات الإدخال السريع:</div>
                  <div>• استخدم الأسهم أو Enter للتنقل بين الخلايا.</div>
                  <div>• مرّر الفأرة على رأس أي عمود للضغط على زر «تعبئة» السريع.</div>
                  <div>• كل العناوين والأسماء تحفظ تلقائياً في متصفحك.</div>
                </div>
              </aside>

              {/* Interactive A4 Sheet Stage */}
              <div
                ref={stageContainerRef}
                className="w-full flex-1 min-w-0 overflow-x-auto rounded-xl border border-slate-200 bg-slate-200/70 p-3 sm:p-5 flex justify-center"
              >
                <div
                  className="shadow-lg ring-1 ring-slate-300/70 bg-white origin-top"
                  style={{ zoom }}
                >
                  <A4Sheet
                    sheet={sheet}
                    interactive
                    onChange={handleSheetChange}
                    onQuickFillColumn={handleQuickFillColumn}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeView === 'analytics' && (
          <AnalyticsView
            sheet={sheet}
            fieldName={activeField.name}
            levelName={activeLevel.name}
            sectionLabel={activeSection.label}
            onGoToEditor={() => setActiveView('editor')}
          />
        )}

        {activeView === 'guide' && (
          <CurriculumGuideView
            activeFieldId={fieldId}
            activeLevelId={levelId}
            onSelectLevel={(fId, lId) => {
              setFieldId(fId);
              setLevelId(lId);
              setActiveView('editor');
            }}
          />
        )}
      </main>

      {/* Dedicated Print Container (Hidden on Screen, Exact A4 on Print) */}
      <div className="hidden print:block print-only-container">
        {printAllYears ? (
          allYearsSheets.map((item, idx) => (
            <A4Sheet
              key={item.levelId}
              sheet={item.state}
              interactive={false}
              breakAfter={idx < allYearsSheets.length - 1}
            />
          ))
        ) : (
          <A4Sheet sheet={sheet} interactive={false} />
        )}
      </div>

      {/* Modals & Drawers */}
      <ImportStudentsModal
        open={importModalOpen}
        currentCount={sheet.rowCount}
        onClose={() => setImportModalOpen(false)}
        onImport={handleImportStudents}
      />

      <AppearancePanel
        open={appearanceOpen}
        colors={colors}
        profile={profile}
        onClose={() => setAppearanceOpen(false)}
        onChangeColors={setColors}
        onChangeProfile={handleProfileChange}
        onApplyProfileToCurrent={applyProfileToCurrent}
        onApplyProfileToAll={applyProfileToAll}
      />

      {/* Toast Confirmation */}
      {toastMessage && (
        <div
          role="status"
          className="no-print fixed bottom-5 left-5 z-50 flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
        >
          <Check className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
