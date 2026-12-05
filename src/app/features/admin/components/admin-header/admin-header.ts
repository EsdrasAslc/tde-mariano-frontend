import { NgOptimizedImage } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { AdminTabId } from '../../admin.models';

export interface AdminNavTab {
  readonly id: AdminTabId;
  readonly label: string;
  readonly icon: string;
  readonly route: string;
  readonly count?: number;
}

@Component({
  selector: 'app-admin-header',
  imports: [NgOptimizedImage, RouterLink],
  templateUrl: './admin-header.html',
  styleUrl: './admin-header.css',
})
export class AdminHeader {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly activeTab = input<AdminTabId>('courses');
  readonly coursesCount = input(0);
  readonly coordinatorsCount = input(0);
  readonly subjectsCount = input(0);
  readonly usersCount = input(0);

  protected readonly currentUser = this.authService.currentUser;

  protected readonly navTabs = computed<readonly AdminNavTab[]>(() => [
    {
      id: 'courses',
      label: 'Cursos',
      icon: 'school',
      route: '/admin/courses',
      count: this.coursesCount(),
    },
    {
      id: 'coordinators',
      label: 'Coordenadores',
      icon: 'supervisor_account',
      route: '/admin/coordinators',
      count: this.coordinatorsCount(),
    },
    {
      id: 'subjects',
      label: 'Disciplinas e Matriz',
      icon: 'menu_book',
      route: '/admin/subjects',
      count: this.subjectsCount(),
    },
    {
      id: 'profiles',
      label: 'Perfis e Exclusão',
      icon: 'manage_accounts',
      route: '/admin/profiles',
      count: this.usersCount(),
    },
  ]);

  protected onLogout(): void {
    this.authService.logout(() => {
      void this.router.navigate(['/login']);
    });
  }
}
