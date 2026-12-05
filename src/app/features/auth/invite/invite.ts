import { isPlatformBrowser, NgOptimizedImage } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Footer } from '../../../components/footer/footer';
import { InviteService, PublicInviteDetails } from './invite.service';

@Component({
  selector: 'app-invite',
  imports: [NgOptimizedImage, RouterLink, Footer],
  templateUrl: './invite.html',
  styleUrl: './invite.css',
})
export class Invite implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly inviteService = inject(InviteService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly token = signal('');
  protected readonly isLoadingInvite = signal(true);
  protected readonly inviteDetails = signal<PublicInviteDetails | null>(null);
  protected readonly loadError = signal<string | null>(null);

  protected readonly fullName = signal('');
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly confirmPassword = signal('');
  protected readonly showPassword = signal(false);

  protected readonly isSubmitting = signal(false);
  protected readonly submitError = signal<string | null>(null);
  protected readonly isCompleted = signal(false);

  ngOnInit(): void {
    const rawToken = this.route.snapshot.paramMap.get('token')?.trim() ?? '';
    this.token.set(rawToken);

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    if (!rawToken) {
      this.isLoadingInvite.set(false);
      this.loadError.set('Link de convite inválido ou incompleto.');
      return;
    }

    this.inviteService
      .getInvite(rawToken)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoadingInvite.set(false)),
      )
      .subscribe({
        next: (details) => {
          this.inviteDetails.set(details);
        },
        error: (error: unknown) => {
          this.loadError.set(this.resolveLoadError(error));
        },
      });
  }

  protected onTextInput(targetSignal: { set(v: string): void }, event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      targetSignal.set(target.value);
    }
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    if (this.isSubmitting() || !this.inviteDetails()) {
      return;
    }

    this.submitError.set(null);
    const name = this.fullName().trim();
    const email = this.email().trim().toLowerCase();
    const password = this.password();
    const confirm = this.confirmPassword();

    if (!name || !email || !password) {
      this.submitError.set('Preencha nome completo, e-mail e senha para concluir o cadastro.');
      return;
    }
    if (password.length < 6) {
      this.submitError.set('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (password !== confirm) {
      this.submitError.set('A confirmação de senha não confere.');
      return;
    }

    this.isSubmitting.set(true);
    this.inviteService
      .acceptInvite(this.token(), { name, email, password })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSubmitting.set(false)),
      )
      .subscribe({
        next: () => {
          this.isCompleted.set(true);
        },
        error: (error: unknown) => {
          this.submitError.set(this.resolveSubmitError(error));
        },
      });
  }

  protected formatExpiration(iso: string): string {
    try {
      return new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  }

  private resolveLoadError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 410) {
        return 'Este link de convite já foi utilizado ou expirou. Solicite um novo link à coordenação do curso.';
      }
      if (error.status === 404) {
        return 'Convite não encontrado. Verifique se o link foi copiado corretamente.';
      }
    }
    return 'Não foi possível validar o link de convite. Tente novamente mais tarde.';
  }

  private resolveSubmitError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 410) {
        return 'Este link de convite já foi utilizado ou expirou.';
      }
      if (error.status === 400) {
        const msg =
          typeof error.error === 'object' && error.error && 'message' in error.error
            ? String((error.error as { message?: unknown }).message ?? '')
            : '';
        return msg || 'Dados inválidos ou e-mail já cadastrado no sistema.';
      }
    }
    return 'Erro ao concluir cadastro. Tente novamente.';
  }
}
