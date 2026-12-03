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
    path: '',
    pathMatch: 'full',
    redirectTo: 'login',
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
