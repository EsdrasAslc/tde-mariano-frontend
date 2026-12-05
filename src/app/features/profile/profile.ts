import { Component, DestroyRef, inject, signal } from '@angular/core';
import { Footer } from '../../components/footer/footer';
import { Header } from '../../components/header/header';
import { PhotoEditorModal } from './components/photo-editor-modal/photo-editor-modal';
import {
  DEFAULT_AVATAR_URL,
  INITIAL_USER_PROFILE,
  UserProfileData,
} from './profile.models';

@Component({
  selector: 'app-profile',
  imports: [Header, Footer, PhotoEditorModal],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class Profile {
  private readonly destroyRef = inject(DestroyRef);
  private statusTimeoutId: ReturnType<typeof setTimeout> | null = null;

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

    this.profile.update((current) => ({
      ...current,
      fullName: name,
      email,
    }));

    if (wantsPasswordChange) {
      this.currentPassword.set('');
      this.newPassword.set('');
      this.confirmPassword.set('');
    }

    this.triggerSavedFeedback();
  }

  protected openPhotoModal(): void {
    this.isPhotoModalOpen.set(true);
  }

  protected closePhotoModal(): void {
    this.isPhotoModalOpen.set(false);
  }

  protected onSavePhoto(croppedDataUrl: string): void {
    this.profile.update((current) => ({
      ...current,
      avatarUrl: croppedDataUrl,
    }));
    this.isPhotoModalOpen.set(false);
    this.triggerSavedFeedback();
  }

  protected onRemovePhoto(): void {
    this.profile.update((current) => ({
      ...current,
      avatarUrl: DEFAULT_AVATAR_URL,
    }));
    this.isPhotoModalOpen.set(false);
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
}
