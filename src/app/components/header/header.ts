import { NgOptimizedImage } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

export type AppNavTabId =
  | 'academic-forum'
  | 'question-repository'
  | 'exam-assembly'
  | 'question-studio'
  | 'exams-review'
  | 'announcements-deadlines'
  | 'course-settings';

export interface AppNavTab {
  id: AppNavTabId;
  label: string;
  icon: string;
  route: string;
  count?: string;
}

@Component({
  selector: 'app-header',
  imports: [NgOptimizedImage, RouterLink],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  readonly activeTab = input<AppNavTabId>('academic-forum');
  readonly roleLabel = input('Professor');
  readonly searchChange = output<string>();

  protected readonly navTabs: readonly AppNavTab[] = [
    {
      id: 'academic-forum',
      label: 'Fórum Acadêmico',
      icon: 'forum',
      route: '/dashboard',
      count: '28',
    },
    {
      id: 'question-repository',
      label: 'Repositório de Questões',
      icon: 'inventory_2',
      route: '/dashboard',
      count: '1.4k',
    },
    {
      id: 'exam-assembly',
      label: 'Montagem de Provas',
      icon: 'build_circle',
      route: '/dashboard',
    },
    {
      id: 'question-studio',
      label: 'Estúdio de Questões',
      icon: 'edit_note',
      route: '/question-studio',
    },
    {
      id: 'exams-review',
      label: 'Revisão de Provas',
      icon: 'fact_check',
      route: '/coordinator/exams-review',
      count: '2',
    },
    {
      id: 'announcements-deadlines',
      label: 'Avisos e Prazos',
      icon: 'campaign',
      route: '/coordinator/announcements-deadlines',
    },
    {
      id: 'course-settings',
      label: 'Gestão do Curso',
      icon: 'settings',
      route: '/coordinator/course-settings',
    },
  ];

  protected readonly universidade = "Unifan"

  protected onSearchInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.searchChange.emit(target.value);
    }
  }

}

