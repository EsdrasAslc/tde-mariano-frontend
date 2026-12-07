import { AssessmentFormat, BloomLevel, DifficultyLevel } from '../question-studio/question-studio.models';

export type VaultStatusTab = 'approved' | 'reject' | 'await_revision';
export type ExamStatusValue = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';

export type ExamTypeValue =
  | 'AV1'
  | 'AV1_SEGUNDA_CHAMADA'
  | 'AV1_ADAPTADA'
  | 'AV1_ADAPTADA_SEGUNDA_CHAMADA'
  | 'AV2'
  | 'AV2_SEGUNDA_CHAMADA'
  | 'AV2_ADAPTADA'
  | 'AV2_ADAPTADA_SEGUNDA_CHAMADA'
  | 'FINAL'
  | 'FINAL_SEGUNDA_CHAMADA'
  | 'FINAL_ADAPTADA'
  | 'FINAL_ADAPTADA_SEGUNDA_CHAMADA';

export interface ExamCatalogItem {
  readonly courseId: number;
  readonly courseName: string;
  readonly subjectId: number;
  readonly subjectName: string;
  readonly subjectShift: string | null;
}

export interface VaultQuestion {
  readonly id: number;
  readonly uid: string;
  readonly title: string;
  readonly summary: string;
  readonly subjectId: number | null;
  readonly subjectName: string | null;
  readonly format: AssessmentFormat;
  readonly difficulty: DifficultyLevel;
  readonly bloomLevel: BloomLevel;
  readonly status: VaultStatusTab;
  readonly subtopics: readonly string[];
  readonly usedInExamsCount: number;
  readonly authorName: string;
  readonly updatedAt: string | null;
}

export interface StagedExamQuestion {
  readonly question: VaultQuestion;
  readonly points: number;
}

export interface ExamSummaryItem {
  readonly id: number;
  readonly cohort: string | null;
  readonly courseName: string | null;
  readonly subjectName: string | null;
  readonly examType: string;
  readonly status: ExamStatusValue;
  readonly maxScore: number;
  readonly questionCount: number;
  readonly updatedAt: string | null;
}

export interface ExamAssemblyPayload {
  readonly id?: number | null;
  readonly courseId: number;
  readonly courseName?: string | null;
  readonly subjectId: number;
  readonly subjectName?: string | null;
  readonly cohort: string;
  readonly shift: string;
  readonly targetDate: string;
  readonly semester: number;
  readonly examType: ExamTypeValue;
  readonly status: ExamStatusValue;
  readonly maxScore: number;
  readonly items: readonly {
    readonly questionId: number;
    readonly questionOrder: number;
    readonly score: number;
    readonly question?: VaultQuestion;
  }[];
  readonly updatedAt?: string | null;
}

export interface ExamConfig {
  readonly courseId: number | null;
  readonly subjectId: number | null;
  readonly cohort: string;
  readonly shift: string;
  readonly targetDate: string;
  readonly examType: ExamTypeValue;
  readonly maxScore: number;
}

export const SHIFT_OPTIONS: readonly string[] = [
  'Turno Matutino (08:00 – 11:00)',
  'Turno Vespertino (14:00 – 17:00)',
  'Turno Noturno (19:00 – 22:00)',
];

export const EXAM_TYPE_OPTIONS: readonly { readonly value: ExamTypeValue; readonly label: string }[] = [
  { value: 'AV1', label: 'AV1 — 1ª Avaliação' },
  { value: 'AV1_SEGUNDA_CHAMADA', label: 'AV1 — 2ª Chamada' },
  { value: 'AV1_ADAPTADA', label: 'AV1 — Adaptada' },
  { value: 'AV2', label: 'AV2 — 2ª Avaliação' },
  { value: 'AV2_SEGUNDA_CHAMADA', label: 'AV2 — 2ª Chamada' },
  { value: 'AV2_ADAPTADA', label: 'AV2 — Adaptada' },
  { value: 'FINAL', label: 'Prova Final' },
  { value: 'FINAL_SEGUNDA_CHAMADA', label: 'Prova Final — 2ª Chamada' },
  { value: 'FINAL_ADAPTADA', label: 'Prova Final — Adaptada' },
];
