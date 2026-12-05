export type AssessmentFormat = 'single-choice' | 'multi-select' | 'free-proof' | 'numerical';

export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'challenging';

export type BloomLevel = 'remember' | 'understand' | 'apply' | 'analyze' | 'evaluate' | 'create';

export type AlternativeLabel = 'A' | 'B' | 'C' | 'D' | 'E';

export interface StudioSubject {
  readonly id: number;
  readonly name: string;
  readonly workload: number;
  readonly description?: string | null;
  readonly shift?: string | null;
}

export interface StudioSubtopic {
  readonly id: number;
  readonly name: string;
}

export interface QuestionTemplateItem {
  readonly id: number;
  readonly name: string;
  readonly category?: string | null;
  readonly description?: string | null;
  readonly body: string;
  readonly isDefault?: boolean;
  readonly updatedAt?: string | null;
}

export interface QuestionDraftSummary {
  readonly id: number;
  readonly title: string;
  readonly subjectName: string | null;
  readonly format: AssessmentFormat;
  readonly difficulty: DifficultyLevel;
  readonly attachmentCount: number;
  readonly updatedAt: string | null;
}

export interface QuestionAlternative {
  readonly id: string;
  readonly label: AlternativeLabel;
  readonly expression: string;
  readonly rationale: string;
  readonly isCorrect: boolean;
}

export interface AttachedFile {
  readonly id: string;
  readonly name: string;
  readonly contentType: string;
  readonly sizeBytes: number;
  readonly sizeLabel: string;
  readonly status: 'uploaded' | 'staged';
  readonly caption: string;
  readonly previewUrl: string;
  readonly remoteKey?: string;
  readonly remoteUrl?: string;
  readonly file?: File;
}

export interface FreeProofAnswer {
  readonly expectedSolution: string;
  readonly gradingRubric: string;
}

export interface NumericalAnswer {
  readonly expectedValue: string;
  readonly tolerance: string;
  readonly unit: string;
}

export interface TaxonomyState {
  readonly subjectId: number | null;
  readonly subtopicIds: readonly number[];
  readonly bloomLevel: BloomLevel;
  readonly difficulty: DifficultyLevel;
  readonly format: AssessmentFormat;
}

export interface PsychometricEstimate {
  readonly discrimination: string;
  readonly discriminationLabel: string;
  readonly difficulty: string;
  readonly difficultyLabel: string;
  readonly curvePath: string;
  readonly inflectionX: number;
}

export interface ValidationSummary {
  readonly isValid: boolean;
  readonly katexErrors: readonly string[];
  readonly missingRequirements: readonly string[];
  readonly contentHash: string;
}

export interface GuidelineItem {
  readonly id: string;
  readonly text: string;
  readonly passed: boolean;
}

export interface QuestionDraftState {
  readonly questionId: number | null;
  readonly status: 'draft' | 'await_revision';
  readonly stemId: string;
  readonly uid: string;
  readonly title: string;
  readonly stem: string;
  readonly attachments: readonly AttachedFile[];
  readonly alternatives: readonly QuestionAlternative[];
  readonly freeProof: FreeProofAnswer;
  readonly numerical: NumericalAnswer;
  readonly taxonomy: TaxonomyState;
  readonly savedAtLabel: string;
  readonly sessionId: string;
}

export interface QuestionStudioPayload {
  readonly id?: number | null;
  readonly status?: string;
  readonly title: string;
  readonly stem: string;
  readonly subjectId: number | null;
  readonly subjectName?: string | null;
  readonly subtopicIds: readonly number[];
  readonly bloomLevel: BloomLevel;
  readonly difficulty: DifficultyLevel;
  readonly format: AssessmentFormat;
  readonly alternatives: readonly {
    readonly label: AlternativeLabel;
    readonly expression: string;
    readonly rationale: string;
    readonly isCorrect: boolean;
  }[];
  readonly freeProof: FreeProofAnswer;
  readonly numerical: NumericalAnswer;
  readonly attachments: readonly {
    readonly clientId: string;
    readonly fileName: string;
    readonly contentType: string;
    readonly sizeBytes: number;
    readonly caption: string;
    readonly storageKey: string;
    readonly url: string;
  }[];
  readonly createdAt?: string | null;
  readonly updatedAt?: string | null;
}

export const BLOOM_OPTIONS: readonly { readonly value: BloomLevel; readonly label: string }[] = [
  { value: 'remember', label: 'Nível 1 - Lembrar' },
  { value: 'understand', label: 'Nível 2 - Compreender' },
  { value: 'apply', label: 'Nível 3 - Aplicar' },
  { value: 'analyze', label: 'Nível 4 - Analisar' },
  { value: 'evaluate', label: 'Nível 5 - Avaliar' },
  { value: 'create', label: 'Nível 6 - Criar' },
];

export const DIFFICULTY_OPTIONS: readonly {
  readonly value: DifficultyLevel;
  readonly label: string;
}[] = [
  { value: 'easy', label: 'Fácil (Taxa de acerto esperada > 75%)' },
  { value: 'medium', label: 'Média (Taxa de acerto esperada 45–75%)' },
  { value: 'hard', label: 'Difícil (Taxa de acerto esperada 25–45%)' },
  { value: 'challenging', label: 'Desafiadora (Nível olímpico < 25%)' },
];

export const FORMAT_OPTIONS: readonly {
  readonly value: AssessmentFormat;
  readonly label: string;
  readonly badgeLabel: string;
}[] = [
  {
    value: 'single-choice',
    label: 'Múltipla Escolha (Gabarito Único [A–E])',
    badgeLabel: 'Múltipla Escolha [A–E]',
  },
  {
    value: 'multi-select',
    label: 'Múltipla Seleção (Vários Gabaritos Válidos)',
    badgeLabel: 'Múltipla Seleção',
  },
  {
    value: 'free-proof',
    label: 'Derivação Simbólica / Demonstração Discursiva',
    badgeLabel: 'Discursiva / Prova',
  },
  {
    value: 'numerical',
    label: 'Valor Numérico com Tolerância',
    badgeLabel: 'Numérica (±)',
  },
];

const ALTERNATIVE_LABELS: readonly AlternativeLabel[] = ['A', 'B', 'C', 'D', 'E'];

export function createEmptyAlternatives(): readonly QuestionAlternative[] {
  return ALTERNATIVE_LABELS.map((label) => ({
    id: `opt-${label.toLowerCase()}`,
    label,
    expression: '',
    rationale: '',
    isCorrect: false,
  }));
}

export function createInitialDraft(): QuestionDraftState {
  return {
    questionId: null,
    status: 'draft',
    stemId: '',
    uid: '',
    title: '',
    stem: '',
    attachments: [],
    alternatives: createEmptyAlternatives(),
    freeProof: {
      expectedSolution: '',
      gradingRubric: '',
    },
    numerical: {
      expectedValue: '',
      tolerance: '',
      unit: '',
    },
    taxonomy: {
      subjectId: null,
      subtopicIds: [],
      bloomLevel: 'remember',
      difficulty: 'medium',
      format: 'single-choice',
    },
    savedAtLabel: 'Não salvo',
    sessionId: '',
  };
}
