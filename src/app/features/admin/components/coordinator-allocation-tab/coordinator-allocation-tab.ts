import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  output,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { ROLE_IDS } from '../../../../core/auth/auth.service';
import {
  AdminCourse,
  AdminToast,
  AdminUser,
  CoordinatorInviteLink,
  ROLE_LABELS,
} from '../../admin.models';
import { AdminService } from '../../admin.service';

@Component({
  selector: 'app-coordinator-allocation-tab',
  templateUrl: './coordinator-allocation-tab.html',
  styleUrl: './coordinator-allocation-tab.css',
})
export class CoordinatorAllocationTab {
  private readonly adminService = inject(AdminService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);

  readonly courses = input<readonly AdminCourse[]>([]);
  readonly users = input<readonly AdminUser[]>([]);
  readonly isLoading = input(false);

  readonly dataChanged = output<void>();
  readonly notify = output<AdminToast>();

  protected readonly roleLabels = ROLE_LABELS;

  // Atribuir usuário existente a curso como coordenador
  protected readonly selectedUserId = signal<string>('');
  protected readonly selectedCourseId = signal<string>('');
  protected readonly isAssigning = signal(false);

  // Novo coordenador + link de convite
  protected readonly newCoordName = signal('');
  protected readonly newCoordEmail = signal('');
  protected readonly newCoordPassword = signal('');
  protected readonly inviteCourseId = signal<string>('');
  protected readonly isRegistering = signal(false);
  protected readonly generatedInvites = signal<readonly CoordinatorInviteLink[]>([]);

  protected readonly assignableUsers = computed(() =>
    this.users().filter((u) => u.roleName !== 'ADMIN'),
  );

  protected readonly currentCoordinators = computed(() =>
    this.users().filter((u) => u.roleName === 'COORDENADOR'),
  );

  protected readonly courseMap = computed(() => {
    const map = new Map<number, AdminCourse>();
    for (const c of this.courses()) {
      map.set(c.id, c);
    }
    return map;
  });

  protected getCourseName(courseId: number): string {
    return this.courseMap().get(courseId)?.name ?? `Curso #${courseId}`;
  }

  protected onSelectUser(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.selectedUserId.set(event.target.value);
    }
  }

  protected onSelectCourse(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.selectedCourseId.set(event.target.value);
    }
  }

  protected onInviteCourseChange(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.inviteCourseId.set(event.target.value);
    }
  }

  protected onNewCoordName(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.newCoordName.set(event.target.value);
    }
  }

  protected onNewCoordEmail(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.newCoordEmail.set(event.target.value);
    }
  }

  protected onNewCoordPassword(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.newCoordPassword.set(event.target.value);
    }
  }

  protected onAssignExistingUser(event: Event): void {
    event.preventDefault();
    if (this.isAssigning()) {
      return;
    }

    const userId = Number(this.selectedUserId());
    const courseId = Number(this.selectedCourseId());

    if (!userId || !courseId) {
      this.notify.emit({
        kind: 'danger',
        message: 'Selecione um usuário e um curso para realizar a alocação.',
      });
      return;
    }

    const user = this.users().find((u) => u.id === userId);
    if (!user) {
      return;
    }

    const updatedCourseIds = Array.from(new Set([...(user.courseIds ?? []), courseId]));

    this.isAssigning.set(true);
    this.adminService
      .updateUser(userId, {
        roleId: ROLE_IDS.COORDENADOR,
        courseIds: updatedCourseIds,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isAssigning.set(false)),
      )
      .subscribe({
        next: () => {
          this.notify.emit({
            kind: 'success',
            message: `${user.name} foi alocado como coordenador de ${this.getCourseName(courseId)}.`,
          });
          this.selectedUserId.set('');
          this.selectedCourseId.set('');
          this.dataChanged.emit();
        },
        error: () => {
          this.notify.emit({
            kind: 'danger',
            message: 'Não foi possível alocar o coordenador ao curso selecionado.',
          });
        },
      });
  }

  protected onRegisterCoordinator(event: Event): void {
    event.preventDefault();
    if (this.isRegistering()) {
      return;
    }

    const name = this.newCoordName().trim();
    const email = this.newCoordEmail().trim().toLowerCase();
    const password = this.newCoordPassword();

    if (!name || !email || !password) {
      this.notify.emit({
        kind: 'danger',
        message: 'Preencha nome, e-mail institucional e senha inicial do coordenador.',
      });
      return;
    }

    const selectedCourseId = Number(this.inviteCourseId());

    this.isRegistering.set(true);
    this.adminService
      .registerUser({
        name,
        email,
        password,
        roleId: ROLE_IDS.COORDENADOR,
        courseId: selectedCourseId || undefined,
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isRegistering.set(false)),
      )
      .subscribe({
        next: () => {
          const courseId = Number(this.inviteCourseId());
          const courseName = courseId ? this.getCourseName(courseId) : 'Geral';
          const origin = isPlatformBrowser(this.platformId) ? window.location.origin : '';
          const invite: CoordinatorInviteLink = {
            id: `${Date.now()}`,
            courseId: courseId || 0,
            courseName,
            email,
            url: `${origin}/login?invite=${encodeURIComponent(email)}`,
            createdAt: new Date().toLocaleTimeString('pt-BR', {
              hour: '2-digit',
              minute: '2-digit',
            }),
          };

          this.generatedInvites.update((list) => [invite, ...list]);
          this.newCoordName.set('');
          this.newCoordEmail.set('');
          this.newCoordPassword.set('');
          this.inviteCourseId.set('');

          this.notify.emit({
            kind: 'success',
            message: `Coordenador "${name}" cadastrado e link de acesso gerado.`,
          });
          this.dataChanged.emit();
        },
        error: () => {
          this.notify.emit({
            kind: 'danger',
            message: 'Erro ao cadastrar coordenador. Verifique se o e-mail já está em uso.',
          });
        },
      });
  }

  protected onRemoveCourseAllocation(coordinator: AdminUser, courseId: number): void {
    const remaining = (coordinator.courseIds ?? []).filter((id) => id !== courseId);
    this.adminService
      .updateUser(coordinator.id, { courseIds: remaining })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.notify.emit({
            kind: 'info',
            message: `Vínculo de ${coordinator.name} com ${this.getCourseName(courseId)} removido.`,
          });
          this.dataChanged.emit();
        },
        error: () => {
          this.notify.emit({
            kind: 'danger',
            message: 'Não foi possível remover a alocação do curso.',
          });
        },
      });
  }

  protected copyInviteLink(url: string): void {
    if (!isPlatformBrowser(this.platformId) || !navigator.clipboard) {
      return;
    }
    void navigator.clipboard.writeText(url).then(() => {
      this.notify.emit({
        kind: 'info',
        message: 'Link de convite copiado para a área de transferência.',
      });
    });
  }
}
