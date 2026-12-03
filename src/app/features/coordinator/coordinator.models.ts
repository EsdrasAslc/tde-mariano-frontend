export type CoordinatorTabId =
  | 'exams-review'
  | 'announcements-deadlines'
  | 'course-settings';

export interface CoordinatorCourse {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly term: string;
  readonly shiftsLabel: string;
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
  readonly courseId: string;
  readonly name: string;
  readonly professorHandle: string;
  readonly shift: string;
  readonly exams: readonly SubmittedExam[];
}

export type RecipientScope = 'all' | 'specific';

export interface AnnouncementLogEntry {
  readonly id: string;
  readonly courseId: string;
  readonly subject: string;
  readonly audienceLabel: string;
  readonly isSpecific: boolean;
  readonly dateSent: string;
  readonly status: 'Entregue';
}

export type DeadlineShiftScope = 'Todos os Turnos' | 'Matutino' | 'Vespertino' | 'Noturno';

export interface AssessmentDeadline {
  readonly id: string;
  readonly courseId: string;
  readonly label: string;
  readonly scope: DeadlineShiftScope;
  readonly dateTime: string;
  readonly badgeLabel: string;
  readonly urgency: 'urgent' | 'soon' | 'normal';
}

export interface CourseSubject {
  readonly id: string;
  readonly courseId: string;
  readonly code: string;
  readonly name: string;
  readonly period: string;
}

export interface CourseProfessor {
  readonly id: string;
  readonly courseId: string;
  readonly name: string;
  readonly email: string;
  readonly initials: string;
  readonly joinedAt: string;
  readonly subjectCodes: readonly string[];
}

export type InviteExpiration = '7 dias' | '30 dias' | 'Uso único';

export interface FacultyInviteLink {
  readonly id: string;
  readonly courseId: string;
  readonly token: string;
  readonly subjectCode: string;
  readonly expiration: InviteExpiration;
  readonly createdAt: string;
}

export const COORDINATOR_COURSES: readonly CoordinatorCourse[] = [
  {
    id: 'course-eng-comp',
    code: 'ENG-COMP',
    name: 'Engenharia da Computação',
    term: '2026.1',
    shiftsLabel: 'Matutino • Noturno',
  },
  {
    id: 'course-sis-inf',
    code: 'SIS-INF',
    name: 'Sistemas de Informação',
    term: '2026.1',
    shiftsLabel: 'Noturno',
  },
  {
    id: 'course-eng-soft',
    code: 'ENG-SOFT',
    name: 'Engenharia de Software',
    term: '2026.1',
    shiftsLabel: 'Matutino • Vespertino',
  },
];

export const INITIAL_DISCIPLINE_GROUPS: readonly DisciplineExamGroup[] = [
  {
    id: 'disc-mat202',
    courseId: 'course-eng-comp',
    name: 'Cálculo II - MAT202',
    professorHandle: '@prof_silva',
    shift: 'Matutino',
    exams: [
      {
        id: 'exam-mat202-a',
        prCode: '#PR-402',
        title: 'Avaliação N1 - Turma A',
        fullTitle: 'Avaliação N1 - Cálculo II (Turma A)',
        cohort: 'ENG-2026-A',
        submittedAgo: 'há 5h',
        status: 'pending',
        totalPoints: '10.0 pts',
        shift: 'Matutino',
        professorName: 'Prof. Dr. Silva',
        professorHandle: '@prof_silva',
        questions: [
          {
            code: 'Q1',
            topic: 'Cálculo Multivariável • Integrais Duplas',
            points: '2.5 pts',
            statement:
              'Calcule a integral dupla $\\iint_D (x^2 + y^2)\\,dA$ sobre a região $D$ delimitada pelo círculo unitário $x^2 + y^2 = 1$ no primeiro quadrante.',
            figureCaption:
              'Fig 1.1 — Domínio de integração D no primeiro quadrante (recomenda-se transformação em coordenadas polares).',
            alternatives: [
              { letter: 'A', content: '$\\frac{\\pi}{4}$', isCorrect: false },
              { letter: 'B', content: '$\\frac{\\pi}{8}$', isCorrect: true },
              { letter: 'C', content: '$\\frac{\\pi}{2}$', isCorrect: false },
              { letter: 'D', content: '$\\pi$', isCorrect: false },
            ],
          },
          {
            code: 'Q2',
            topic: 'Derivadas Parciais • Vetor Gradiente',
            points: '2.5 pts',
            statement:
              'Dado o campo escalar $f(x, y) = e^{2x}\\sin(3y)$, determine o vetor gradiente $\\nabla f\\left(0, \\frac{\\pi}{6}\\right)$.',
            alternatives: [
              { letter: 'A', content: '$(2, 0)$', isCorrect: true },
              { letter: 'B', content: '$(0, 3)$', isCorrect: false },
              { letter: 'C', content: '$(2, 3)$', isCorrect: false },
              { letter: 'D', content: '$(1, -3)$', isCorrect: false },
            ],
          },
          {
            code: 'Q3',
            topic: 'Otimização • Multiplicadores de Lagrange',
            points: '2.5 pts',
            statement:
              'Encontre o valor máximo da função objetivo $f(x, y) = xy$ sujeita à restrição $x^2 + 4y^2 = 8$.',
            alternatives: [
              { letter: 'A', content: '$1$', isCorrect: false },
              { letter: 'B', content: '$4$', isCorrect: false },
              { letter: 'C', content: '$2$', isCorrect: true },
              { letter: 'D', content: '$2\\sqrt{2}$', isCorrect: false },
            ],
          },
        ],
      },
      {
        id: 'exam-mat202-b',
        prCode: '#PR-398',
        title: 'Avaliação N1 - Turma B',
        fullTitle: 'Avaliação N1 - Cálculo II (Turma B)',
        cohort: 'ENG-2026-B',
        submittedAgo: 'há 1d',
        status: 'approved',
        totalPoints: '10.0 pts',
        shift: 'Matutino',
        professorName: 'Prof. Dr. Silva',
        professorHandle: '@prof_silva',
        lastFeedback: 'Prova revisada e aprovada para impressão sem ressalvas.',
        questions: [
          {
            code: 'Q1',
            topic: 'Séries Numéricas • Critério da Razão',
            points: '5.0 pts',
            statement:
              'Determine o raio de convergência da série de potências $\\sum_{n=1}^{\\infty} \\frac{x^n}{n \\cdot 3^n}$.',
            alternatives: [
              { letter: 'A', content: '$R = 1$', isCorrect: false },
              { letter: 'B', content: '$R = 3$', isCorrect: true },
              { letter: 'C', content: '$R = \\frac{1}{3}$', isCorrect: false },
              { letter: 'D', content: '$R = \\infty$', isCorrect: false },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'disc-phy201',
    courseId: 'course-eng-comp',
    name: 'Mecânica Clássica - FIS201',
    professorHandle: '@dr_carnot',
    shift: 'Vespertino',
    exams: [
      {
        id: 'exam-phy201-v',
        prCode: '#PR-405',
        title: 'Prova Intermediária - Dinâmica',
        fullTitle: 'Prova Intermediária - Mecânica Clássica (Vespertino)',
        cohort: 'FIS-2026-V',
        submittedAgo: 'há 8h',
        status: 'pending',
        totalPoints: '10.0 pts',
        shift: 'Vespertino',
        professorName: 'Prof. Dr. Carnot',
        professorHandle: '@dr_carnot',
        questions: [
          {
            code: 'Q1',
            topic: 'Dinâmica Lagrangiana • Vínculos Holônomos',
            points: '5.0 pts',
            statement:
              'Escreva a equação de Euler-Lagrange para um pêndulo simples de comprimento $L$ e massa $m$ sob gravidade $g$.',
            alternatives: [
              { letter: 'A', content: '$\\ddot{\\theta} + \\frac{g}{L}\\sin\\theta = 0$', isCorrect: true },
              { letter: 'B', content: '$\\ddot{\\theta} - \\frac{g}{L}\\cos\\theta = 0$', isCorrect: false },
              { letter: 'C', content: '$\\ddot{\\theta} + \\frac{L}{g}\\sin\\theta = 0$', isCorrect: false },
              { letter: 'D', content: '$\\ddot{\\theta} + gL\\theta = 0$', isCorrect: false },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'disc-si305',
    courseId: 'course-sis-inf',
    name: 'Banco de Dados Avançado - SI305',
    professorHandle: '@prof_codd',
    shift: 'Noturno',
    exams: [
      {
        id: 'exam-si305-n',
        prCode: '#PR-411',
        title: 'Avaliação N1 - Normalização e Índices',
        fullTitle: 'Avaliação N1 - Banco de Dados Avançado (Noturno)',
        cohort: 'SI-2026-N',
        submittedAgo: 'há 3h',
        status: 'pending',
        totalPoints: '10.0 pts',
        shift: 'Noturno',
        professorName: 'Prof. Codd',
        professorHandle: '@prof_codd',
        questions: [
          {
            code: 'Q1',
            topic: 'Indexação • Árvores B+',
            points: '5.0 pts',
            statement:
              'Em um SGBD relacional, qual propriedade torna a árvore $B^+$ mais adequada que a árvore $B$ tradicional para consultas de intervalo (`RANGE SCAN`)?',
            alternatives: [
              { letter: 'A', content: 'Armazena chaves duplicadas nos nós internos.', isCorrect: false },
              { letter: 'B', content: 'Mantém todos os ponteiros de dados nas folhas encadeadas sequencialmente.', isCorrect: true },
              { letter: 'C', content: 'Elimina a necessidade de balanceamento após inserções.', isCorrect: false },
              { letter: 'D', content: 'Garante busca em tempo constante $O(1)$.', isCorrect: false },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'disc-es210',
    courseId: 'course-eng-soft',
    name: 'Arquitetura de Software - ES210',
    professorHandle: '@prof_martin',
    shift: 'Matutino',
    exams: [
      {
        id: 'exam-es210-m',
        prCode: '#PR-414',
        title: 'Avaliação N1 - Padrões Arquiteturais',
        fullTitle: 'Avaliação N1 - Arquitetura de Software (Matutino)',
        cohort: 'ES-2026-M',
        submittedAgo: 'há 6h',
        status: 'pending',
        totalPoints: '10.0 pts',
        shift: 'Matutino',
        professorName: 'Profa. Ana Clara',
        professorHandle: '@prof_martin',
        questions: [
          {
            code: 'Q1',
            topic: 'Arquitetura Hexagonal • Portas e Adaptadores',
            points: '5.0 pts',
            statement:
              'Qual o principal objetivo da regra de dependência na Arquitetura Limpa / Hexagonal?',
            alternatives: [
              { letter: 'A', content: 'Acoplar o domínio diretamente ao ORM para melhor desempenho.', isCorrect: false },
              { letter: 'B', content: 'Garantir que o núcleo de regras de negócio não dependa de frameworks ou infraestrutura externa.', isCorrect: true },
              { letter: 'C', content: 'Substituir testes unitários por testes end-to-end.', isCorrect: false },
              { letter: 'D', content: 'Eliminar a camada de aplicação.', isCorrect: false },
            ],
          },
        ],
      },
    ],
  },
];

export const INITIAL_ANNOUNCEMENTS_LOG: readonly AnnouncementLogEntry[] = [
  {
    id: 'ann-1',
    courseId: 'course-eng-comp',
    subject: '[Coordenação] Atualização do banco de questões N1',
    audienceLabel: 'Todos os Docentes',
    isSpecific: false,
    dateSent: '14/10/2026 09:30',
    status: 'Entregue',
  },
  {
    id: 'ann-2',
    courseId: 'course-eng-comp',
    subject: 'Revisão pendente: Cálculo Diferencial II',
    audienceLabel: '3 Professores',
    isSpecific: true,
    dateSent: '11/10/2026 16:45',
    status: 'Entregue',
  },
  {
    id: 'ann-3',
    courseId: 'course-sis-inf',
    subject: '[SI] Envio de provas práticas de Banco de Dados',
    audienceLabel: 'Todos os Docentes',
    isSpecific: false,
    dateSent: '12/10/2026 18:10',
    status: 'Entregue',
  },
  {
    id: 'ann-4',
    courseId: 'course-eng-soft',
    subject: '[ES] Diretrizes de avaliação contínua 2026.1',
    audienceLabel: 'Todos os Docentes',
    isSpecific: false,
    dateSent: '10/10/2026 10:00',
    status: 'Entregue',
  },
];

export const INITIAL_DEADLINES: readonly AssessmentDeadline[] = [
  {
    id: 'dl-1',
    courseId: 'course-eng-comp',
    label: 'Avaliação N1 - 2026.1',
    scope: 'Todos os Turnos',
    dateTime: '25/10/2026 23:59',
    badgeLabel: 'Vence em 5 dias',
    urgency: 'urgent',
  },
  {
    id: 'dl-2',
    courseId: 'course-eng-comp',
    label: 'Avaliação Substitutiva - N1',
    scope: 'Noturno',
    dateTime: '01/11/2026 23:59',
    badgeLabel: 'Vence em 12 dias',
    urgency: 'soon',
  },
  {
    id: 'dl-3',
    courseId: 'course-sis-inf',
    label: 'Avaliação N1 - Sistemas de Informação',
    scope: 'Noturno',
    dateTime: '28/10/2026 23:59',
    badgeLabel: 'Vence em 8 dias',
    urgency: 'soon',
  },
  {
    id: 'dl-4',
    courseId: 'course-eng-soft',
    label: 'Entrega do Projeto Integrador N1',
    scope: 'Matutino',
    dateTime: '05/11/2026 23:59',
    badgeLabel: 'Vence em 16 dias',
    urgency: 'normal',
  },
];

export const INITIAL_SUBJECTS: readonly CourseSubject[] = [
  {
    id: 'subj-1',
    courseId: 'course-eng-comp',
    code: 'CS-101',
    name: 'Algoritmos e Estruturas de Dados',
    period: '2026.1',
  },
  {
    id: 'subj-2',
    courseId: 'course-eng-comp',
    code: 'ENG-304',
    name: 'Engenharia de Software e Arquitetura',
    period: '2026.1',
  },
  {
    id: 'subj-3',
    courseId: 'course-eng-comp',
    code: 'MAT-202',
    name: 'Álgebra Linear e Otimização',
    period: '2026.1',
  },
  {
    id: 'subj-4',
    courseId: 'course-eng-comp',
    code: 'DB-401',
    name: 'Sistemas de Bancos de Dados Distribuídos',
    period: '2026.2',
  },
  {
    id: 'subj-5',
    courseId: 'course-sis-inf',
    code: 'SI-305',
    name: 'Banco de Dados Avançado',
    period: '2026.1',
  },
  {
    id: 'subj-6',
    courseId: 'course-sis-inf',
    code: 'SI-410',
    name: 'Governança de TI e Auditoria',
    period: '2026.1',
  },
  {
    id: 'subj-7',
    courseId: 'course-eng-soft',
    code: 'ES-210',
    name: 'Arquitetura de Software',
    period: '2026.1',
  },
  {
    id: 'subj-8',
    courseId: 'course-eng-soft',
    code: 'ES-320',
    name: 'Qualidade e Testes Automatizados',
    period: '2026.1',
  },
];

export const INITIAL_PROFESSORS: readonly CourseProfessor[] = [
  {
    id: 'prof-elena',
    courseId: 'course-eng-comp',
    name: 'Dra. Elena Vance',
    email: 'elena.vance@unifan.edu.br',
    initials: 'EV',
    joinedAt: '2023-08-14',
    subjectCodes: ['CS-101', 'ENG-304'],
  },
  {
    id: 'prof-marcus',
    courseId: 'course-eng-comp',
    name: 'Prof. Marcus Chen',
    email: 'm.chen@unifan.edu.br',
    initials: 'MC',
    joinedAt: '2024-01-22',
    subjectCodes: ['CS-101'],
  },
  {
    id: 'prof-sofia',
    courseId: 'course-eng-comp',
    name: 'Profa. Sofia Almeida',
    email: 's.almeida@unifan.edu.br',
    initials: 'SA',
    joinedAt: '2024-08-05',
    subjectCodes: ['MAT-202'],
  },
  {
    id: 'prof-codd',
    courseId: 'course-sis-inf',
    name: 'Prof. Ricardo Codd',
    email: 'r.codd@unifan.edu.br',
    initials: 'RC',
    joinedAt: '2022-03-10',
    subjectCodes: ['SI-305'],
  },
  {
    id: 'prof-ana',
    courseId: 'course-eng-soft',
    name: 'Profa. Ana Clara Martins',
    email: 'ana.martins@unifan.edu.br',
    initials: 'AM',
    joinedAt: '2023-02-01',
    subjectCodes: ['ES-210', 'ES-320'],
  },
];

export const INITIAL_INVITES: readonly FacultyInviteLink[] = [
  {
    id: 'inv-1',
    courseId: 'course-eng-comp',
    token: 'tk_98a7bc41f09e',
    subjectCode: 'DB-401',
    expiration: '7 dias',
    createdAt: '2026-02-18',
  },
  {
    id: 'inv-2',
    courseId: 'course-eng-comp',
    token: 'tk_31d0ef88c21a',
    subjectCode: 'ENG-304',
    expiration: 'Uso único',
    createdAt: '2026-02-15',
  },
  {
    id: 'inv-3',
    courseId: 'course-sis-inf',
    token: 'tk_77f2ca19b40e',
    subjectCode: 'SI-410',
    expiration: '30 dias',
    createdAt: '2026-02-19',
  },
  {
    id: 'inv-4',
    courseId: 'course-eng-soft',
    token: 'tk_55c1de04a89b',
    subjectCode: 'ES-320',
    expiration: '7 dias',
    createdAt: '2026-02-20',
  },
];
