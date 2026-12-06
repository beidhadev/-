import {
  BASE_BEHAVIORS,
  CURRICULUM_FIELDS,
  DEFAULT_THEME_COLORS,
} from '../data/curriculum';
import {
  SectionInfo,
  SheetState,
  StudentRow,
  TeacherProfile,
  ThemeColors,
} from '../types/assessment';

const STORAGE_PREFIX = 'eps_card_v2_';
const THEME_KEY = `${STORAGE_PREFIX}theme`;
const PROFILE_KEY = `${STORAGE_PREFIX}profile`;
const SECTIONS_KEY = `${STORAGE_PREFIX}sections`;

export const DEFAULT_SECTIONS: SectionInfo[] = [
  { id: 'sec_1', label: 'الفوج أ' },
];

export const DEFAULT_TEACHER_PROFILE: TeacherProfile = {
  school: '............................',
  teacher: '............................',
  subject: 'التربية البدنية والرياضية',
  academicYear: '2026/2027',
};

export function createEmptyRow(id: number): StudentRow {
  return {
    id,
    name: '',
    behaviors: ['', '', '', ''],
    indicators: Array(12).fill(''),
  };
}

export function createDefaultSheet(
  fieldId: number,
  levelId: number,
  profile: TeacherProfile = DEFAULT_TEACHER_PROFILE
): SheetState {
  const field = CURRICULUM_FIELDS[fieldId] ?? CURRICULUM_FIELDS[0];
  const level = field.levels[levelId] ?? field.levels[0];

  const rows: StudentRow[] = Array.from({ length: level.defaultRows }, (_, idx) =>
    createEmptyRow(idx + 1)
  );

  return {
    metadata: {
      school: profile.school,
      subject: profile.subject,
      teacher: profile.teacher,
      cardTitle: 'بطاقة التقويم المستمر',
      academicYear: profile.academicYear,
      levelLabel: level.defaultLabel,
      fieldLabel: field.name,
      behaviorSectionTitle: 'سلوكيات المشاركة والالتزام في النشاط الحركي (04 نقاط)',
      skillsSectionTitle: 'التحكم في مختلف وضعيات الجسم (06 نقاط)',
      behaviorSumLabel: 'المجموع / 04 نقاط',
      skillsSumLabel: 'المجموع / 06 نقاط',
      finalAvgLabel: 'معدل التقويم المستمر',
      behaviorHeaders: [
        BASE_BEHAVIORS[0],
        level.secondBehavior,
        BASE_BEHAVIORS[2],
        BASE_BEHAVIORS[3],
      ],
      behaviorMaxPoints: [1, 1, 1, 1],
      groupTitles: [
        level.groups[0].title,
        level.groups[1].title,
        level.groups[2].title,
        level.groups[3].title,
      ],
      indicatorHeaders: level.groups.flatMap((g) => g.indicators),
      indicatorMaxPoints: Array(12).fill(0.5),
    },
    rowCount: level.defaultRows,
    rows,
    updatedAt: Date.now(),
  };
}

export function parseScore(val: string): number {
  if (!val || !val.trim()) return 0;
  const num = parseFloat(val.replace(',', '.'));
  return Number.isFinite(num) ? num : 0;
}

export function formatScore(num: number): string {
  const rounded = Math.round(num * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/\.?0+$/, '');
}

export interface RowTotals {
  behaviorSum: number;
  skillsSum: number;
  total: number;
  hasAnyScore: boolean;
}

export function calcRowTotals(row: StudentRow): RowTotals {
  let behaviorSum = 0;
  let skillsSum = 0;
  let hasAnyScore = false;

  for (const b of row.behaviors) {
    if (b.trim() !== '') {
      hasAnyScore = true;
      behaviorSum += parseScore(b);
    }
  }

  for (const ind of row.indicators) {
    if (ind.trim() !== '') {
      hasAnyScore = true;
      skillsSum += parseScore(ind);
    }
  }

  return {
    behaviorSum: Math.round(behaviorSum * 100) / 100,
    skillsSum: Math.round(skillsSum * 100) / 100,
    total: Math.round((behaviorSum + skillsSum) * 100) / 100,
    hasAnyScore,
  };
}

export function getSheetStorageKey(fieldId: number, levelId: number, sectionId: string): string {
  return `${STORAGE_PREFIX}sheet_f${fieldId}_l${levelId}_${sectionId}`;
}

export function loadSheetState(
  fieldId: number,
  levelId: number,
  sectionId: string,
  profile: TeacherProfile
): SheetState {
  try {
    const raw = localStorage.getItem(getSheetStorageKey(fieldId, levelId, sectionId));
    if (raw) {
      const parsed = JSON.parse(raw) as SheetState;
      if (parsed && parsed.metadata && Array.isArray(parsed.rows)) {
        return parsed;
      }
    }
  } catch {
    // fallback to default
  }
  return createDefaultSheet(fieldId, levelId, profile);
}

export function saveSheetState(
  fieldId: number,
  levelId: number,
  sectionId: string,
  state: SheetState
): void {
  try {
    localStorage.setItem(
      getSheetStorageKey(fieldId, levelId, sectionId),
      JSON.stringify({ ...state, updatedAt: Date.now() })
    );
  } catch {
    // ignore quota errors
  }
}

export function clearSheetState(fieldId: number, levelId: number, sectionId: string): void {
  try {
    localStorage.removeItem(getSheetStorageKey(fieldId, levelId, sectionId));
  } catch {
    // ignore
  }
}

export function loadThemeColors(): ThemeColors {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (raw) {
      return { ...DEFAULT_THEME_COLORS, ...JSON.parse(raw) };
    }
  } catch {
    // ignore
  }
  return DEFAULT_THEME_COLORS;
}

export function saveThemeColors(colors: ThemeColors): void {
  try {
    localStorage.setItem(THEME_KEY, JSON.stringify(colors));
  } catch {
    // ignore
  }
}

export function loadTeacherProfile(): TeacherProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      return { ...DEFAULT_TEACHER_PROFILE, ...JSON.parse(raw) };
    }
  } catch {
    // ignore
  }
  return DEFAULT_TEACHER_PROFILE;
}

export function saveTeacherProfile(profile: TeacherProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function loadSections(): SectionInfo[] {
  try {
    const raw = localStorage.getItem(SECTIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SectionInfo[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_SECTIONS;
}

export function saveSections(sections: SectionInfo[]): void {
  try {
    localStorage.setItem(SECTIONS_KEY, JSON.stringify(sections));
  } catch {
    // ignore
  }
}

export function exportSheetToCSV(sheet: SheetState, filename: string): void {
  const headers = [
    'الرقم',
    'الاسم واللقب',
    ...sheet.metadata.behaviorHeaders,
    sheet.metadata.behaviorSumLabel,
    ...sheet.metadata.indicatorHeaders,
    sheet.metadata.skillsSumLabel,
    sheet.metadata.finalAvgLabel,
  ];

  const escapeCsv = (v: string) => {
    const safe = v.replace(/"/g, '""');
    return `"${safe}"`;
  };

  const lines: string[] = [headers.map(escapeCsv).join(',')];

  sheet.rows.slice(0, sheet.rowCount).forEach((row, index) => {
    const totals = calcRowTotals(row);
    const cols = [
      String(index + 1).padStart(2, '0'),
      row.name,
      ...row.behaviors,
      totals.hasAnyScore ? formatScore(totals.behaviorSum) : '',
      ...row.indicators,
      totals.hasAnyScore ? formatScore(totals.skillsSum) : '',
      totals.hasAnyScore ? formatScore(totals.total) : '',
    ];
    lines.push(cols.map(escapeCsv).join(','));
  });

  const bom = '\uFEFF';
  const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportAllWorkspaceBackup(): void {
  const data: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(STORAGE_PREFIX)) {
      const val = localStorage.getItem(key);
      if (val !== null) data[key] = val;
    }
  }
  const blob = new Blob([JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), data }, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `eps-assessment-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function importAllWorkspaceBackup(jsonText: string): number {
  const parsed = JSON.parse(jsonText) as { version?: number; data?: Record<string, string> };
  if (!parsed || typeof parsed.data !== 'object' || !parsed.data) {
    throw new Error('ملف النسخة الاحتياطية غير صالح.');
  }
  let count = 0;
  for (const [key, val] of Object.entries(parsed.data)) {
    if (key.startsWith(STORAGE_PREFIX) && typeof val === 'string') {
      localStorage.setItem(key, val);
      count++;
    }
  }
  return count;
}
