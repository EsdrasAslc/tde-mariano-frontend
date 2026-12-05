import { isPlatformBrowser, NgOptimizedImage } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { finalize, switchMap } from 'rxjs';
import { Footer } from '../../../components/footer/footer';
import { AuthService } from '../../../core/auth/auth.service';

export interface LoginFormValues {
  username: string;
  password: string;
  remember: boolean;
}

@Component({
  selector: 'app-login',
  imports: [NgOptimizedImage, Footer],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login implements OnInit {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);

  protected readonly showPassword = signal(false);
  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly numberQuestions: number = 3000;
  protected readonly apiVersion: string = 'v1.0.0-stable';

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    // Autenticação rápida via cookie HttpOnly de refresh token (30 dias), validando JWT e roleId
    this.authService
      .refreshSession()
      .pipe(
        switchMap(() => this.authService.verifySessionAndLoadUser()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (user) => {
          void this.router.navigate([this.authService.getDefaultRouteForRole(user.roleId)]);
        },
        error: () => {
          // Sem refresh token válido: permanece silenciosamente na tela de login
        },
      });
  }

  protected togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();

    if (this.isLoading()) {
      return;
    }

    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement)) {
      return;
    }

    const formData = new FormData(form);
    const values: LoginFormValues = {
      username: String(formData.get('username') ?? '').trim().toLocaleLowerCase(),
      password: String(formData.get('password') ?? ''),
      remember: formData.has('remember'),
    };

    if (!values.username || !values.password) {
      this.errorMessage.set('Informe seu e-mail e senha para entrar.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.authService
      .login(
        {
          email: values.username,
          password: values.password,
        },
        values.remember,
      )
      .pipe(
        switchMap(() => this.authService.verifySessionAndLoadUser()),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (user) => {
          void this.router.navigate([this.authService.getDefaultRouteForRole(user.roleId)]);
        },
        error: (error: unknown) => {
          this.errorMessage.set(this.resolveErrorMessage(error));
        },
      });
  }

  private resolveErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401 || error.status === 403) {
        return 'Credenciais inválidas. Verifique seu e-mail e senha.';
      }
      if (error.status === 400) {
        return 'Dados inválidos. Verifique o formato do e-mail e tente novamente.';
      }
      if (error.status === 0) {
        return 'Não foi possível conectar ao servidor. Tente novamente mais tarde.';
      }
    }
    return 'Erro ao realizar login. Tente novamente.';
  }
}
