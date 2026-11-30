import { NgOptimizedImage } from '@angular/common';
import { Component, signal } from '@angular/core';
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
      username: String(formData.get('username').toString().toLocaleLowerCase() ?? ''),
      password: String(formData.get('password') ?? ''),
      remember: formData.has('remember'),
    };

    console.log(validateLogin(values));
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
