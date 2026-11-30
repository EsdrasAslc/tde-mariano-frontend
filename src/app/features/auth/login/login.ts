import { NgOptimizedImage } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Footer } from '../../../components/footer/footer';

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
export class Login {
  private readonly router = inject(Router);
  protected readonly showPassword = signal(false);

  protected togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement)) {
      return;
    }

    const formData = new FormData(form);
    const values: LoginFormValues = {
      username: String(formData.get('username') ?? '').toLocaleLowerCase(),
      password: String(formData.get('password') ?? ''),
      remember: formData.has('remember'),
    };

    const isValidCredencials = validateLogin(values)
    if (isValidCredencials) {
      console.log("Login successful");
      this.router.navigate(['/dashboard'])
    }
  }

  protected readonly numberQuestions: number = 3000;

  protected readonly apiVersion: string = "v1.0.0-stable"
}

function validateLogin(values: LoginFormValues): boolean {
  if (values.username === "admin" && values.password === "123456") {
    return true;
  }
  return false;
}
