export interface CriterionGroup {
  title: string;
  indicators: [string, string, string];
}

export interface LevelDef {
  id: number;
  name: string;
  shortName: string;
  defaultLabel: string;
  defaultRows: number;
  secondBehavior: string;
  groups: [CriterionGroup, CriterionGroup, CriterionGroup, CriterionGroup];
}

export interface FieldDef {
  id: number;
  name: string;
  shortName: string;
  levels: LevelDef[];
}

export interface ThemeColors {
  title: string;
  head: string;
  sub: string;
  zebra: string;
  sum: string;
  line: string;
}

export interface ThemePreset {
  id: string;
  label: string;
  colors: ThemeColors;
}

export interface SheetMetadata {
  school: string;
  subject: string;
  teacher: string;
  cardTitle: string;
  academicYear: string;
  levelLabel: string;
  fieldLabel: string;
  behaviorSectionTitle: string;
  skillsSectionTitle: string;
  behaviorSumLabel: string;
  skillsSumLabel: string;
  finalAvgLabel: string;
  behaviorHeaders: [string, string, string, string];
  behaviorMaxPoints: [number, number, number, number];
  groupTitles: [string, string, string, string];
  indicatorHeaders: string[]; // 12 items
  indicatorMaxPoints: number[]; // 12 items
}

export interface StudentRow {
  id: number;
  name: string;
  behaviors: [string, string, string, string];
  indicators: string[]; // 12 items
}

export interface SheetState {
  metadata: SheetMetadata;
  rowCount: number;
  rows: StudentRow[];
  updatedAt: number;
}

export interface SectionInfo {
  id: string;
  label: string;
}

export interface TeacherProfile {
  school: string;
  teacher: string;
  subject: string;
  academicYear: string;
}
