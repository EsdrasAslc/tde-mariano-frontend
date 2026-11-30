import { NgOptimizedImage } from '@angular/common';
import { Component, signal } from '@angular/core';
import { Footer } from '../../../components/footer/footer';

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
  }

  protected readonly numberQuestions: number = 3000;

  protected readonly apiVersion: string = "v1.0.0-stable"
}

