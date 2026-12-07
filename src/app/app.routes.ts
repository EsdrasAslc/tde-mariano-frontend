import { Routes } from '@angular/router';
import { adminGuard, coordinatorGuard, nonAdminGuard } from './core/auth/role.guards';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Entrar - AcademiaBank',
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'invite/:token',
    title: 'Convite Docente - AcademiaBank',
    loadComponent: () => import('./features/auth/invite/invite').then((m) => m.Invite),
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    children: [
      {
        path: 'courses',
        title: 'Gestão de Cursos - Admin - AcademiaBank',
        data: { adminTab: 'courses' },
        loadComponent: () => import('./features/admin/admin').then((m) => m.Admin),
      },
      {
        path: 'coordinators',
        title: 'Alocação de Coordenadores e Convites - Admin - AcademiaBank',
        data: { adminTab: 'coordinators' },
        loadComponent: () => import('./features/admin/admin').then((m) => m.Admin),
      },
      {
        path: 'subjects',
        title: 'Disciplinas e Matriz Curricular - Admin - AcademiaBank',
        data: { adminTab: 'subjects' },
        loadComponent: () => import('./features/admin/admin').then((m) => m.Admin),
      },
      {
        path: 'profiles',
        title: 'Perfis do Sistema e Exclusão de Contas - Admin - AcademiaBank',
        data: { adminTab: 'profiles' },
        loadComponent: () => import('./features/admin/admin').then((m) => m.Admin),
      },
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'courses',
      },
    ],
  },
  {
    path: 'dashboard',
    title: 'Fórum Acadêmico - AcademiaBank',
    canActivate: [nonAdminGuard],
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'question-repository',
    canActivate: [nonAdminGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Repositório de Questões - AcademiaBank',
        loadComponent: () =>
          import('./features/question-repository/question-repository').then(
            (m) => m.QuestionRepository,
          ),
      },
      {
        path: 'question/:id',
        title: 'Visualizar e Avaliar Questão - AcademiaBank',
        loadComponent: () =>
          import('./features/question-repository/components/question-reader/question-reader').then(
            (m) => m.QuestionReader,
          ),
      },
    ],
  },
  {
    path: 'exam-assembly',
    title: 'Montagem de Provas - AcademiaBank',
    canActivate: [nonAdminGuard],
    loadComponent: () =>
      import('./features/exam-assembly/exam-assembly').then((m) => m.ExamAssembly),
  },
  {
    path: 'question-studio',
    title: 'Estúdio de Questões - AcademiaBank',
    canActivate: [nonAdminGuard],
    loadComponent: () =>
      import('./features/question-studio/question-studio').then((m) => m.QuestionStudio),
  },
  {
    path: 'notifications',
    title: 'Central de Notificações - AcademiaBank',
    canActivate: [nonAdminGuard],
    loadComponent: () =>
      import('./features/notifications/notifications').then((m) => m.Notifications),
  },
  {
    path: 'profile',
    canActivate: [nonAdminGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Perfil Público e Conta - AcademiaBank',
        data: { profileSection: 'account' },
        loadComponent: () => import('./features/profile/profile').then((m) => m.Profile),
      },
      {
        path: 'streak',
        title: 'Streak e Missões - Perfil - AcademiaBank',
        data: { profileSection: 'streak' },
        loadComponent: () => import('./features/profile/profile').then((m) => m.Profile),
      },
    ],
  },
  {
    path: 'coordinator',
    canActivate: [coordinatorGuard],
    children: [
      {
        path: 'exams-review',
        title: 'Revisão de Provas - Coordenador - AcademiaBank',
        data: { coordinatorTab: 'exams-review' },
        loadComponent: () =>
          import('./features/coordinator/coordinator').then((m) => m.Coordinator),
      },
      {
        path: 'announcements-deadlines',
        title: 'Avisos e Prazos - Coordenador - AcademiaBank',
        data: { coordinatorTab: 'announcements-deadlines' },
        loadComponent: () =>
          import('./features/coordinator/coordinator').then((m) => m.Coordinator),
      },
      {
        path: 'course-settings',
        title: 'Gestão do Curso - Coordenador - AcademiaBank',
        data: { coordinatorTab: 'course-settings' },
        loadComponent: () =>
          import('./features/coordinator/coordinator').then((m) => m.Coordinator),
      },
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'exams-review',
      },
    ],
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login',
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
