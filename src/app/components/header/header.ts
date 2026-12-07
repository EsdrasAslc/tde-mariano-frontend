import { NgOptimizedImage } from '@angular/common';
import { Component, computed, ElementRef, inject, input, output, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService, ROLE_IDS } from '../../core/auth/auth.service';
import { QuestionRepositoryStore } from '../../features/question-repository/question-repository.store';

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
  allowedRoleIds?: readonly number[];
}

@Component({
  selector: 'app-header',
  imports: [NgOptimizedImage, RouterLink],
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closeProfileMenu()',
  },
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly questionStore = inject(QuestionRepositoryStore);
  private readonly profileMenuRef = viewChild<ElementRef<HTMLDetailsElement>>('profileMenu');

  readonly activeTab = input<AppNavTabId>('academic-forum');
  readonly roleLabel = input('Professor');
  readonly searchChange = output<string>();

  protected readonly currentUser = this.authService.currentUser;

  protected readonly visibleNavTabs = computed<readonly AppNavTab[]>(() => {
    const user = this.authService.currentUser();
    const questions = this.questionStore.questions();
    const pendingCount = questions.filter((q) => q.status !== 'approved').length;
    const totalQuestions = questions.length;

    const tabs: readonly AppNavTab[] = [
      {
        id: 'academic-forum',
        label: 'Fórum Acadêmico',
        icon: 'forum',
        route: '/dashboard',
        count: String(pendingCount),
      },
      {
        id: 'question-repository',
        label: 'Repositório de Questões',
        icon: 'inventory_2',
        route: '/question-repository',
        count: String(totalQuestions),
      },
      {
        id: 'exam-assembly',
        label: 'Montagem de Provas',
        icon: 'build_circle',
        route: '/exam-assembly',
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
        allowedRoleIds: [ROLE_IDS.COORDENADOR],
      },
      {
        id: 'announcements-deadlines',
        label: 'Avisos e Prazos',
        icon: 'campaign',
        route: '/coordinator/announcements-deadlines',
        allowedRoleIds: [ROLE_IDS.COORDENADOR],
      },
      {
        id: 'course-settings',
        label: 'Gestão do Curso',
        icon: 'settings',
        route: '/coordinator/course-settings',
        allowedRoleIds: [ROLE_IDS.COORDENADOR],
      },
    ];

    return tabs.filter((tab) => {
      if (!tab.allowedRoleIds || tab.allowedRoleIds.length === 0) {
        return true;
      }
      return user !== null && tab.allowedRoleIds.includes(user.roleId);
    });
  });

  protected readonly displayRoleLabel = computed(() => {
    const user = this.authService.currentUser();
    if (!user) {
      return this.roleLabel();
    }
    switch (user.roleId) {
      case ROLE_IDS.ADMIN:
        return 'Administrador';
      case ROLE_IDS.COORDENADOR:
        return 'Coordenador';
      case ROLE_IDS.PROFESSOR:
        return 'Professor';
      default:
        return this.roleLabel();
    }
  });

  protected readonly universidade = 'Unifan';

  protected onSearchInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.searchChange.emit(target.value);
    }
  }
  protected closeProfileMenu(): void {
    const details = this.profileMenuRef()?.nativeElement;
    if (details?.open) {
      details.open = false;
    }
  }

  protected onDocumentClick(event: MouseEvent): void {
    const details = this.profileMenuRef()?.nativeElement;
    if (details?.open && event.target instanceof Node && !details.contains(event.target)) {
      details.open = false;
    }
  }

  protected onLogout(): void {
    this.closeProfileMenu();
    this.authService.logout(() => {
      void this.router.navigate(['/login']);
    });
  }
}
