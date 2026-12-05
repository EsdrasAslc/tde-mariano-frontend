import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, forkJoin } from 'rxjs';
import { AuthService, ROLE_IDS } from '../../../../core/auth/auth.service';
import {
  AdminToast,
  AdminUser,
  ROLE_LABELS,
  SystemRoleName,
} from '../../admin.models';
import { AdminService } from '../../admin.service';

export interface RoleChangeSummary {
  readonly userId: number;
  readonly userName: string;
  readonly userEmail: string;
  readonly fromRoleId: number;
  readonly fromRoleLabel: string;
  readonly toRoleId: number;
  readonly toRoleLabel: string;
}

interface RoleOption {
  readonly id: number;
  readonly name: SystemRoleName;
  readonly label: string;
}

const ROLE_OPTIONS: readonly RoleOption[] = [
  { id: ROLE_IDS.ADMIN, name: 'ADMIN', label: ROLE_LABELS.ADMIN },
  { id: ROLE_IDS.COORDENADOR, name: 'COORDENADOR', label: ROLE_LABELS.COORDENADOR },
  { id: ROLE_IDS.PROFESSOR, name: 'PROFESSOR', label: ROLE_LABELS.PROFESSOR },
];

@Component({
  selector: 'app-profiles-deletion-tab',
  templateUrl: './profiles-deletion-tab.html',
  styleUrl: './profiles-deletion-tab.css',
})
export class ProfilesDeletionTab {
  private readonly adminService = inject(AdminService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly users = input<readonly AdminUser[]>([]);
  readonly isLoading = input(false);

  readonly dataChanged = output<void>();
  readonly notify = output<AdminToast>();

  protected readonly roleLabels = ROLE_LABELS;
  protected readonly roleOptions = ROLE_OPTIONS;
  protected readonly currentUser = this.authService.currentUser;

  protected readonly searchTerm = signal('');
  protected readonly roleFilter = signal<'ALL' | SystemRoleName>('ALL');
  protected readonly draftRoles = signal<Readonly<Record<number, number>>>({});
  protected readonly showSaveModal = signal(false);
  protected readonly isSavingChanges = signal(false);
  protected readonly pendingDeleteUser = signal<AdminUser | null>(null);
  protected readonly isDeleting = signal(false);

  protected readonly filteredUsers = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const role = this.roleFilter();

    return this.users().filter((user) => {
      const matchesRole = role === 'ALL' || user.roleName === role;
      const matchesQuery =
        !query ||
        user.name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query);
      return matchesRole && matchesQuery;
    });
  });

  protected readonly pendingChanges = computed<readonly RoleChangeSummary[]>(() => {
    const drafts = this.draftRoles();
    const changes: RoleChangeSummary[] = [];

    for (const user of this.users()) {
      const nextRoleId = drafts[user.id];
      const originalRoleId = this.getOriginalRoleId(user);
      if (nextRoleId !== undefined && nextRoleId !== originalRoleId) {
        changes.push({
          userId: user.id,
          userName: user.name,
          userEmail: user.email,
          fromRoleId: originalRoleId,
          fromRoleLabel: this.getRoleLabelById(originalRoleId),
          toRoleId: nextRoleId,
          toRoleLabel: this.getRoleLabelById(nextRoleId),
        });
      }
    }

    return changes;
  });

  protected isCurrentAccount(user: AdminUser): boolean {
    const current = this.currentUser();
    return current !== null && current.id === user.id;
  }

  protected getOriginalRoleId(user: AdminUser): number {
    if (user.roleId !== null && user.roleId !== undefined) {
      return user.roleId;
    }
    return ROLE_IDS[user.roleName] ?? ROLE_IDS.PROFESSOR;
  }

  protected getEffectiveRoleId(user: AdminUser): number {
    return this.draftRoles()[user.id] ?? this.getOriginalRoleId(user);
  }

  protected hasPendingChange(user: AdminUser): boolean {
    const draft = this.draftRoles()[user.id];
    return draft !== undefined && draft !== this.getOriginalRoleId(user);
  }

  protected getRoleLabelById(roleId: number): string {
    return ROLE_OPTIONS.find((opt) => opt.id === roleId)?.label ?? 'Desconhecido';
  }

  protected onSearchChange(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.searchTerm.set(event.target.value);
    }
  }

  protected onRoleFilterChange(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.roleFilter.set(event.target.value as 'ALL' | SystemRoleName);
    }
  }

  protected onStageUserRole(user: AdminUser, event: Event): void {
    if (!(event.target instanceof HTMLSelectElement) || this.isCurrentAccount(user)) {
      return;
    }

    const newRoleId = Number(event.target.value);
    if (!newRoleId) {
      return;
    }

    const originalRoleId = this.getOriginalRoleId(user);
    this.draftRoles.update((current) => {
      const next = { ...current };
      if (newRoleId === originalRoleId) {
        delete next[user.id];
      } else {
        next[user.id] = newRoleId;
      }
      return next;
    });
  }

  protected discardChanges(): void {
    this.draftRoles.set({});
    this.showSaveModal.set(false);
  }

  protected openSaveModal(): void {
    if (this.pendingChanges().length === 0) {
      return;
    }
    this.showSaveModal.set(true);
  }

  protected closeSaveModal(): void {
    if (!this.isSavingChanges()) {
      this.showSaveModal.set(false);
    }
  }

  protected confirmSaveChanges(): void {
    const changes = this.pendingChanges();
    if (changes.length === 0 || this.isSavingChanges()) {
      return;
    }

    this.isSavingChanges.set(true);
    forkJoin(
      changes.map((change) =>
        this.adminService.updateUser(change.userId, { roleId: change.toRoleId }),
      ),
    )
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSavingChanges.set(false)),
      )
      .subscribe({
        next: () => {
          this.draftRoles.set({});
          this.showSaveModal.set(false);
          const count = changes.length;
          this.notify.emit({
            kind: 'success',
            message:
              count === 1
                ? '1 alteração de perfil salva com sucesso.'
                : `${count} alterações de perfis salvas com sucesso.`,
          });
          this.dataChanged.emit();
        },
        error: () => {
          this.notify.emit({
            kind: 'danger',
            message: 'Não foi possível salvar as alterações de perfil. Tente novamente.',
          });
        },
      });
  }

  protected openDeleteModal(user: AdminUser): void {
    if (this.isCurrentAccount(user)) {
      return;
    }
    this.pendingDeleteUser.set(user);
  }

  protected closeDeleteModal(): void {
    if (!this.isDeleting()) {
      this.pendingDeleteUser.set(null);
    }
  }

  protected confirmDeleteUser(): void {
    const target = this.pendingDeleteUser();
    if (!target || this.isDeleting()) {
      return;
    }

    this.isDeleting.set(true);
    this.adminService
      .deleteUser(target.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isDeleting.set(false)),
      )
      .subscribe({
        next: () => {
          this.draftRoles.update((current) => {
            const next = { ...current };
            delete next[target.id];
            return next;
          });
          this.notify.emit({
            kind: 'success',
            message: `Conta de "${target.name}" excluída permanentemente.`,
          });
          this.pendingDeleteUser.set(null);
          this.dataChanged.emit();
        },
        error: (err: unknown) => {
          const message =
            err instanceof HttpErrorResponse && err.status >= 400
              ? 'Não é possível excluir este usuário pois existem questões ou avaliações criadas por ele.'
              : 'Erro ao excluir conta de usuário.';
          this.notify.emit({ kind: 'danger', message });
          this.pendingDeleteUser.set(null);
        },
      });
  }
}
