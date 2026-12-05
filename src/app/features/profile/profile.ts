import { isPlatformBrowser } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, map } from 'rxjs';
import { Footer } from '../../components/footer/footer';
import { Header } from '../../components/header/header';
import { AuthService, AuthUser, ROLE_IDS } from '../../core/auth/auth.service';
import { PhotoEditorModal } from './components/photo-editor-modal/photo-editor-modal';
import { StreakSection } from './components/streak-section/streak-section';
import { DEFAULT_AVATAR_URL, INITIAL_USER_PROFILE, UserProfileData } from './profile.models';
import { ProfileService, UpdateProfilePayload, UserProfileResponse } from './profile.service';

type ProfileSection = 'account' | 'streak';
@Component({
  selector: 'app-profile',
  imports: [Header, Footer, PhotoEditorModal, StreakSection, RouterLink],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class Profile implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AuthService);
  private readonly profileService = inject(ProfileService);
  private readonly route = inject(ActivatedRoute);
  private readonly platformId = inject(PLATFORM_ID);
  protected readonly isSaving = signal(false);
  protected readonly currentUserId = signal<number | null>(null);
  private statusTimeoutId: ReturnType<typeof setTimeout> | null = null;

  protected readonly activeSection = toSignal<ProfileSection, ProfileSection>(
    this.route.data.pipe(
      map((data) => (data['profileSection'] === 'streak' ? 'streak' : 'account')),
    ),
    {
      initialValue: this.route.snapshot.data['profileSection'] === 'streak' ? 'streak' : 'account',
    },
  );

  protected readonly profile = signal<UserProfileData>(INITIAL_USER_PROFILE);
  protected readonly fullName = signal(INITIAL_USER_PROFILE.fullName);
  protected readonly email = signal(INITIAL_USER_PROFILE.email);

  protected readonly currentPassword = signal('');
  protected readonly newPassword = signal('');
  protected readonly confirmPassword = signal('');

  protected readonly showCurrentPassword = signal(false);
  protected readonly showNewPassword = signal(false);
  protected readonly showConfirmPassword = signal(false);

  protected readonly formError = signal<string | null>(null);
  protected readonly saveSuccess = signal(false);
  protected readonly isPhotoModalOpen = signal(false);

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.statusTimeoutId !== null) {
        clearTimeout(this.statusTimeoutId);
      }
    });
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.profileService
      .getMyProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => this.applyDetailedProfile(data),
        error: () => {
          this.formError.set('Não foi possível carregar os dados do perfil.');
        },
      });
  }

  protected onTextInput(targetSignal: { set(v: string): void }, event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      targetSignal.set(target.value);
    }
  }

  protected onSubmitProfile(event: Event): void {
    event.preventDefault();
    this.formError.set(null);

    const name = this.fullName().trim();
    const email = this.email().trim();

    if (!name || !email) {
      this.formError.set('Informe o nome completo e o e-mail institucional.');
      return;
    }

    const wantsPasswordChange =
      this.currentPassword().length > 0 ||
      this.newPassword().length > 0 ||
      this.confirmPassword().length > 0;

    if (wantsPasswordChange) {
      if (!this.currentPassword()) {
        this.formError.set('Informe a senha atual para alterar sua senha.');
        return;
      }
      if (this.newPassword().length < 6) {
        this.formError.set('A nova senha deve ter pelo menos 6 caracteres.');
        return;
      }
      if (this.newPassword() !== this.confirmPassword()) {
        this.formError.set('A confirmação da nova senha não confere.');
        return;
      }
    }

    const userId = this.currentUserId();
    if (userId === null || this.isSaving()) {
      return;
    }

    const payload: UpdateProfilePayload = {
      name,
      email,
      ...(wantsPasswordChange
        ? {
            oldPassword: this.currentPassword(),
            password: this.newPassword(),
          }
        : {}),
    };

    this.isSaving.set(true);
    this.profileService
      .updateProfile(userId, payload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (updatedUser) => {
          this.applyAuthUser(updatedUser);
          if (wantsPasswordChange) {
            this.currentPassword.set('');
            this.newPassword.set('');
            this.confirmPassword.set('');
          }
          this.triggerSavedFeedback();
        },
        error: () => {
          this.formError.set(
            wantsPasswordChange
              ? 'Não foi possível atualizar. Verifique se a senha atual está correta ou se o e-mail já está em uso.'
              : 'Não foi possível atualizar o perfil. Verifique se o e-mail já está em uso.',
          );
        },
      });
  }

  private applyDetailedProfile(data: UserProfileResponse): void {
    const roleLabel =
      data.roleId === ROLE_IDS.COORDENADOR || data.roleName === 'COORDENADOR'
        ? 'Coordenador'
        : data.roleId === ROLE_IDS.ADMIN || data.roleName === 'ADMIN'
          ? 'Administrador'
          : 'Professor';

    const memberSince = data.createdAt
      ? new Intl.DateTimeFormat('pt-BR').format(new Date(data.createdAt))
      : '—';

    this.currentUserId.set(data.id);
    this.fullName.set(data.name);
    this.email.set(data.email);
    this.profile.update((current) => ({
      ...current,
      fullName: data.name,
      email: data.email,
      roleLabel,
      allocatedCourses: data.allocatedCourses.map((course) => ({
        code: course.code,
        name: course.name,
        shifts: course.shifts,
        role: course.role,
      })),
      summary: {
        allocatedCoursesCount: data.allocatedCourses.length,
        authoredQuestionsCount: data.authoredQuestionsCount,
        approvedQuestionsCount: data.approvedQuestionsCount,
        pendingQuestionsCount: data.pendingQuestionsCount,
        memberSince,
      },
      avatarUrl: data.profilePicture || DEFAULT_AVATAR_URL,
    }));
  }
  protected openPhotoModal(): void {
    this.isPhotoModalOpen.set(true);
  }

  protected closePhotoModal(): void {
    this.isPhotoModalOpen.set(false);
  }

  protected onSavePhoto(croppedDataUrl: string): void {
    this.formError.set(null);
    this.profileService
      .uploadAvatar(croppedDataUrl)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updatedUser) => {
          this.profile.update((current) => ({
            ...current,
            avatarUrl: updatedUser.profilePicture || DEFAULT_AVATAR_URL,
          }));
          this.authService
            .verifySessionAndLoadUser()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe();
          this.isPhotoModalOpen.set(false);
          this.triggerSavedFeedback();
        },
        error: () => {
          this.isPhotoModalOpen.set(false);
          this.formError.set('Não foi possível salvar a foto de perfil.');
        },
      });
  }

  protected onRemovePhoto(): void {
    this.formError.set(null);
    this.profileService
      .removeAvatar()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.profile.update((current) => ({
            ...current,
            avatarUrl: DEFAULT_AVATAR_URL,
          }));
          this.authService
            .verifySessionAndLoadUser()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe();
          this.isPhotoModalOpen.set(false);
        },
        error: () => {
          this.isPhotoModalOpen.set(false);
          this.formError.set('Não foi possível remover a foto de perfil.');
        },
      });
  }

  private triggerSavedFeedback(): void {
    this.saveSuccess.set(true);
    if (this.statusTimeoutId !== null) {
      clearTimeout(this.statusTimeoutId);
    }
    this.statusTimeoutId = setTimeout(() => {
      this.saveSuccess.set(false);
      this.statusTimeoutId = null;
    }, 3000);
  }

  private applyAuthUser(user: AuthUser): void {
    const roleLabel =
      user.roleId === ROLE_IDS.COORDENADOR || user.roleName === 'COORDENADOR'
        ? 'Coordenador'
        : user.roleId === ROLE_IDS.ADMIN || user.roleName === 'ADMIN'
          ? 'Administrador'
          : 'Professor';

    this.currentUserId.set(user.id);
    this.fullName.set(user.name);
    this.email.set(user.email);
    this.profile.update((current) => ({
      ...current,
      fullName: user.name,
      email: user.email,
      roleLabel,
    }));
  }
}
