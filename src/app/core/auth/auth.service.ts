import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { inject, PLATFORM_ID, Service } from '@angular/core';
import { BehaviorSubject, catchError, map, Observable, tap, throwError } from 'rxjs';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
}

@Service()
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly apiUrl = '/api/auth';
  private readonly tokenStorageKey = 'academiabank_auth_token';

  private readonly tokenSubject = new BehaviorSubject<string | null>(this.readStoredToken());

  readonly token$: Observable<string | null> = this.tokenSubject.asObservable();
  readonly isAuthenticated$: Observable<boolean> = this.token$.pipe(
    map((token) => Boolean(token)),
  );

  login(credentials: LoginRequest, remember = true): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, credentials).pipe(
      tap((response) => {
        if (response.token) {
          this.persistToken(response.token, remember);
        }
      }),
      catchError((error: unknown) => throwError(() => error)),
    );
  }

  logout(): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem(this.tokenStorageKey);
      sessionStorage.removeItem(this.tokenStorageKey);
    }
    this.tokenSubject.next(null);
  }

  getToken(): string | null {
    return this.tokenSubject.value;
  }

  private persistToken(token: string, remember: boolean): void {
    if (isPlatformBrowser(this.platformId)) {
      const targetStorage = remember ? localStorage : sessionStorage;
      const otherStorage = remember ? sessionStorage : localStorage;

      otherStorage.removeItem(this.tokenStorageKey);
      targetStorage.setItem(this.tokenStorageKey, token);
    }
    this.tokenSubject.next(token);
  }

  private readStoredToken(): string | null {
    if (!isPlatformBrowser(this.platformId)) {
      return null;
    }
    return (
      localStorage.getItem(this.tokenStorageKey) ?? sessionStorage.getItem(this.tokenStorageKey)
    );
  }
}
