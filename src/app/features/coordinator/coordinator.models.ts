export type CoordinatorTabId =
  | 'exams-review'
  | 'announcements-deadlines'
  | 'course-settings';

export type CourseClassFormat = 'PRESENCIAL' | 'EAD' | 'SEMI_PRESENCIAL';
export type SubjectShift = 'VESPERTINO' | 'NOTURNO';

export interface CoordinatorCourse {
  readonly id: number;
  readonly name: string;
  readonly description?: string | null;
  readonly classFormat: CourseClassFormat;
}

export interface CourseSubject {
  readonly id: number;
  readonly name: string;
  readonly workload: number;
  readonly description?: string | null;
  readonly shift: SubjectShift;
}

export interface CreateCourseSubjectPayload {
  readonly name: string;
  readonly workload: number;
  readonly description?: string;
  readonly shift: SubjectShift;
}

export interface CoordinatorProfessor {
  readonly id: number;
  readonly name: string;
  readonly email: string;
  readonly subjectIds: readonly number[];
  readonly subjectNames: readonly string[];
}

export type ExamReviewStatus = 'pending' | 'approved' | 'rejected';

export interface ExamAlternative {
  readonly letter: 'A' | 'B' | 'C' | 'D' | 'E';
  readonly content: string;
  readonly isCorrect: boolean;
}

export interface ExamQuestionItem {
  readonly code: string;
  readonly topic: string;
  readonly points: string;
  readonly statement: string;
  readonly figureCaption?: string;
  readonly alternatives: readonly ExamAlternative[];
}

export interface SubmittedExam {
  readonly id: string;
  readonly prCode: string;
  readonly title: string;
  readonly fullTitle: string;
  readonly cohort: string;
  readonly submittedAgo: string;
  readonly status: ExamReviewStatus;
  readonly totalPoints: string;
  readonly shift: string;
  readonly professorName: string;
  readonly professorHandle: string;
  readonly lastFeedback?: string;
  readonly questions: readonly ExamQuestionItem[];
}

export interface DisciplineExamGroup {
  readonly id: string;
  readonly courseId: number;
  readonly name: string;
  readonly professorHandle: string;
  readonly shift: string;
  readonly exams: readonly SubmittedExam[];
}

export type RecipientScope = 'all' | 'specific';

export interface AnnouncementLogEntry {
  readonly id: string;
  readonly courseId: number;
  readonly subject: string;
  readonly audienceLabel: string;
  readonly isSpecific: boolean;
  readonly dateSent: string;
  readonly status: 'Entregue';
}

export type DeadlineShiftScope = 'Todos os Turnos' | 'Matutino' | 'Vespertino' | 'Noturno';

export interface AssessmentDeadline {
  readonly id: string;
  readonly courseId: number;
  readonly label: string;
  readonly scope: DeadlineShiftScope;
  readonly dateTime: string;
  readonly badgeLabel: string;
  readonly urgency: 'urgent' | 'soon' | 'normal';
}

export interface CreateInvitePayload {
  readonly subjectId: number | null;
  readonly expirationDays: number;
}

export interface FacultyInviteLink {
  readonly id: number;
  readonly token: string;
  readonly courseId: number;
  readonly courseName: string;
  readonly subjectId: number | null;
  readonly subjectName: string | null;
  readonly roleName: string;
  readonly singleUse: boolean;
  readonly createdAt: string;
  readonly expiresAt: string;
}

export function formatClassFormatLabel(format: CourseClassFormat): string {
  switch (format) {
    case 'PRESENCIAL':
      return 'Presencial';
    case 'EAD':
      return 'EAD';
    case 'SEMI_PRESENCIAL':
      return 'Semipresencial';
  }
}

export function formatShiftLabel(shift: SubjectShift): string {
  return shift === 'NOTURNO' ? 'Noturno' : 'Vespertino';
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
