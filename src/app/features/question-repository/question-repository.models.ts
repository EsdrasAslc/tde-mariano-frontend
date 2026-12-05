import {
  AlternativeLabel,
  AssessmentFormat,
  BloomLevel,
  DifficultyLevel,
} from '../question-studio/question-studio.models';

export type RepositoryQuestionStatus = 'await_revision' | 'approved' | 'revision_requested';
export type RepositoryFeedTab = 'pending' | 'approved';
export type RepositorySortOption = 'latest' | 'most-voted' | 'most-commented';

export interface RepositoryCourseFolder {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly code: string;
  readonly updatedLabel: string;
}

export interface RepositorySubjectFolder {
  readonly id: string;
  readonly courseId: string;
  readonly slug: string;
  readonly name: string;
  readonly code: string;
  readonly updatedLabel: string;
}

export interface RepositorySubtopicFolder {
  readonly id: string;
  readonly subjectId: string;
  readonly slug: string;
  readonly name: string;
  readonly updatedLabel: string;
}

export interface RepositoryQuestionAlternative {
  readonly label: AlternativeLabel;
  readonly expression: string;
  readonly rationale: string;
  readonly isCorrect: boolean;
}

export interface RepositoryQuestionComment {
  readonly id: string;
  readonly authorName: string;
  readonly authorHandle: string;
  readonly authorInitials: string;
  readonly avatarBg: string;
  readonly avatarFg: string;
  readonly createdAtLabel: string;
  readonly content: string;
}

export interface RepositoryQuestionFigure {
  readonly id: string;
  readonly caption: string;
  readonly svgMarkup?: string;
  readonly imageUrl?: string;
}

export interface RepositoryQuestionItem {
  readonly id: number;
  readonly uid: string;
  readonly courseId: string;
  readonly subjectId: string;
  readonly subtopicId: string;
  readonly title: string;
  readonly stem: string;
  readonly figure?: RepositoryQuestionFigure;
  readonly format: AssessmentFormat;
  readonly difficulty: DifficultyLevel;
  readonly difficultyIndex?: string;
  readonly bloomLevel: BloomLevel;
  readonly status: RepositoryQuestionStatus;
  readonly usedInExamsCount: number;
  readonly authorName: string;
  readonly authorHandle: string;
  readonly authorEmail: string;
  readonly authorInitials: string;
  readonly reviewedByLabel?: string;
  readonly updatedLabel: string;
  readonly activitySummary: string;
  readonly upvotes: number;
  readonly upvotedByMe: boolean;
  readonly alternatives: readonly RepositoryQuestionAlternative[];
  readonly teachingNotes: string;
  readonly freeProofSolution?: string;
  readonly freeProofRubric?: string;
  readonly numericalExpected?: string;
  readonly numericalTolerance?: string;
  readonly numericalUnit?: string;
  readonly comments: readonly RepositoryQuestionComment[];
}

export interface DirectoryBreadcrumbItem {
  readonly label: string;
  readonly level: 'root' | 'course' | 'subject' | 'subtopic';
  readonly id?: string;
}

export interface DirectoryRowView {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly code?: string;
  readonly level: 'course' | 'subject' | 'subtopic';
  readonly latestQuestionId: number | null;
  readonly latestQuestionLabel: string;
  readonly pendingCount: number;
  readonly approvedCount: number;
  readonly updatedLabel: string;
}
