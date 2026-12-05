export type AdminTabId = 'courses' | 'coordinators' | 'subjects' | 'profiles';

export type CourseClassFormat = 'PRESENCIAL' | 'EAD' | 'SEMI_PRESENCIAL';
export type SubjectShift = 'VESPERTINO' | 'NOTURNO';
export type SystemRoleName = 'ADMIN' | 'COORDENADOR' | 'PROFESSOR';

export interface AdminToast {
  readonly kind: 'success' | 'info' | 'danger';
  readonly message: string;
}

export interface SpringPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export interface AdminCourse {
  id: number;
  name: string;
  description: string | null;
  classFormat: CourseClassFormat;
}

export interface CoursePayload {
  name: string;
  description?: string;
  classFormat: CourseClassFormat;
}

export interface AdminSubject {
  id: number;
  name: string;
  workload: number;
  description: string | null;
  shift: SubjectShift;
}

export interface SubjectPayload {
  name: string;
  workload: number;
  description?: string;
  shift: SubjectShift;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  roleId: number | null;
  roleName: SystemRoleName;
  courseIds: number[];
}

export interface RegisterCoordinatorPayload {
  name: string;
  email: string;
  password: string;
  roleId: number;
  courseId?: number;
}

export interface UpdateUserPayload {
  name?: string;
  email?: string;
  roleId?: number;
  courseIds?: number[];
}

export interface CoordinatorInviteLink {
  id: string;
  courseId: number;
  courseName: string;
  email: string;
  url: string;
  createdAt: string;
}

export const CLASS_FORMAT_LABELS: Record<CourseClassFormat, string> = {
  PRESENCIAL: 'Presencial',
  EAD: 'EAD',
  SEMI_PRESENCIAL: 'Semipresencial',
};

export const SHIFT_LABELS: Record<SubjectShift, string> = {
  VESPERTINO: 'Vespertino',
  NOTURNO: 'Noturno',
};

export const ROLE_LABELS: Record<SystemRoleName, string> = {
  ADMIN: 'Administrador',
  COORDENADOR: 'Coordenador',
  PROFESSOR: 'Professor',
};
