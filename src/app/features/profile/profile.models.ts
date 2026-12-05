export interface AllocatedCourseItem {
  readonly code: string;
  readonly name: string;
  readonly shifts: readonly string[];
  readonly role: 'Professor' | 'Coordenador';
}

export interface AcademicSummaryData {
  readonly allocatedCoursesCount: number;
  readonly authoredQuestionsCount: number;
  readonly approvedQuestionsCount: number;
  readonly pendingQuestionsCount: number;
  readonly memberSince: string;
}

export interface UserProfileData {
  readonly fullName: string;
  readonly email: string;
  readonly emailVerified: boolean;
  readonly roleLabel: string;
  readonly avatarUrl: string;
  readonly allocatedCourses: readonly AllocatedCourseItem[];
  readonly summary: AcademicSummaryData;
}

export const DEFAULT_AVATAR_URL = 'images/avatar-coordinator.svg';

export const INITIAL_USER_PROFILE: UserProfileData = {
  fullName: 'Prof. Esdras Carneiro',
  email: 'esdras.carneiro@academiabank.edu.br',
  emailVerified: true,
  roleLabel: 'Professor',
  avatarUrl: DEFAULT_AVATAR_URL,
  allocatedCourses: [
    {
      code: 'ENG-COMP',
      name: 'Bacharelado em Engenharia da Computação',
      shifts: ['Matutino', 'Noturno'],
      role: 'Professor',
    },
    {
      code: 'SIS-INFO',
      name: 'Sistemas de Informação',
      shifts: ['Noturno'],
      role: 'Professor',
    },
    {
      code: 'ADS-TEC',
      name: 'Análise e Desenvolvimento de Sistemas',
      shifts: ['Matutino'],
      role: 'Coordenador',
    },
  ],
  summary: {
    allocatedCoursesCount: 3,
    authoredQuestionsCount: 42,
    approvedQuestionsCount: 38,
    pendingQuestionsCount: 4,
    memberSince: '14/03/2025',
  },
};
