import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Sign In - AcademiaBank',
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'dashboard',
    title: 'Fórum Acadêmico - AcademiaBank',
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'question-studio',
    title: 'Estúdio de Questões - AcademiaBank',
    loadComponent: () =>
      import('./features/question-studio/question-studio').then((m) => m.QuestionStudio),
  },
  {
    path: 'coordinator',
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
