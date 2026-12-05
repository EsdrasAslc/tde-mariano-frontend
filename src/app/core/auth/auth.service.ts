import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { inject, PLATFORM_ID, Service, signal } from '@angular/core';
import {
  BehaviorSubject,
  catchError,
  finalize,
  map,
  Observable,
  of,
  shareReplay,
  switchMap,
  tap,
  throwError,
} from 'rxjs';

export const ROLE_IDS = {
  ADMIN: 1,
  COORDENADOR: 2,
  PROFESSOR: 3,
} as const;

export type UserRoleName = 'ADMIN' | 'COORDENADOR' | 'PROFESSOR';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  roleId: number;
  roleName: UserRoleName;
  courseIds?: number[];
  profilePicture?: string | null;
}

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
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
  private readonly currentUserSubject = new BehaviorSubject<AuthUser | null>(null);
  private refreshInFlight$: Observable<LoginResponse> | null = null;
  private verifyInFlight$: Observable<AuthUser> | null = null;

  readonly token$: Observable<string | null> = this.tokenSubject.asObservable();
  readonly currentUser$: Observable<AuthUser | null> = this.currentUserSubject.asObservable();
  readonly currentUser = signal<AuthUser | null>(null);

  readonly isAuthenticated$: Observable<boolean> = this.token$.pipe(map((token) => Boolean(token)));

  login(credentials: LoginRequest, remember = false): Observable<LoginResponse> {
    const payload: LoginRequest = {
      ...credentials,
      rememberMe: remember,
    };

    return this.http
      .post<LoginResponse>(`${this.apiUrl}/login`, payload, { withCredentials: true })
      .pipe(
        tap((response) => {
          if (response.token) {
            this.persistToken(response.token, remember);
            this.setCurrentUser(null);
          }
        }),
        catchError((error: unknown) => throwError(() => error)),
      );
  }

  /**
   * Valida criptograficamente o JWT no back-end (GET /api/auth/me) e busca o roleId oficial do usuário.
   */
  verifySessionAndLoadUser(): Observable<AuthUser> {
    if (!this.getToken()) {
      return throwError(() => new Error('Token JWT ausente'));
    }

    if (this.verifyInFlight$) {
      return this.verifyInFlight$;
    }

    this.verifyInFlight$ = this.http.get<AuthUser>(`${this.apiUrl}/me`).pipe(
      tap((user) => {
        this.setCurrentUser(user);
      }),
      catchError((error: unknown) => {
        this.clearLocalToken();
        return throwError(() => error);
      }),
      finalize(() => {
        this.verifyInFlight$ = null;
      }),
      shareReplay(1),
    );

    return this.verifyInFlight$;
  }

  /**
   * Garante uma sessão válida em memória (reutiliza usuário já verificado ou consulta /auth/me com fallback para refresh).
   */
  ensureVerifiedUser(): Observable<AuthUser | null> {
    const cached = this.currentUserSubject.value;
    if (cached && this.getToken()) {
      return of(cached);
    }

    if (this.getToken()) {
      return this.verifySessionAndLoadUser().pipe(
        catchError(() =>
          this.refreshSession().pipe(
            switchMap(() => this.verifySessionAndLoadUser()),
            catchError(() => of(null)),
          ),
        ),
      );
    }

    if (!isPlatformBrowser(this.platformId)) {
      return of(null);
    }

    return this.refreshSession().pipe(
      switchMap(() => this.verifySessionAndLoadUser()),
      catchError(() => of(null)),
    );
  }

  getDefaultRouteForRole(roleId: number | null | undefined): string {
    switch (roleId) {
      case ROLE_IDS.ADMIN:
        return '/admin/courses';
      case ROLE_IDS.COORDENADOR:
        return '/coordinator/exams-review';
      case ROLE_IDS.PROFESSOR:
      default:
        return '/dashboard';
    }
  }

  isAdminUser(user: AuthUser | null = this.currentUserSubject.value): boolean {
    return user?.roleId === ROLE_IDS.ADMIN;
  }

  isCoordinatorUser(user: AuthUser | null = this.currentUserSubject.value): boolean {
    return user?.roleId === ROLE_IDS.COORDENADOR || user?.roleName === 'COORDENADOR';
  }

  refreshSession(): Observable<LoginResponse> {
    if (this.refreshInFlight$) {
      return this.refreshInFlight$;
    }

    this.refreshInFlight$ = this.http
      .post<LoginResponse>(`${this.apiUrl}/refresh`, {}, { withCredentials: true })
      .pipe(
        tap((response) => {
          if (response.token) {
            this.persistToken(response.token, true);
          }
        }),
        catchError((error: unknown) => {
          this.clearLocalToken();
          return throwError(() => error);
        }),
        finalize(() => {
          this.refreshInFlight$ = null;
        }),
        shareReplay(1),
      );

    return this.refreshInFlight$;
  }

  logout(onComplete?: () => void): void {
    this.clearLocalToken();
    if (isPlatformBrowser(this.platformId)) {
      this.http
        .post<void>(`${this.apiUrl}/logout`, {}, { withCredentials: true })
        .pipe(finalize(() => onComplete?.()))
        .subscribe({ error: () => undefined });
      return;
    }
    onComplete?.();
  }

  getToken(): string | null {
    return this.tokenSubject.value;
  }

  getCurrentUser(): AuthUser | null {
    return this.currentUserSubject.value;
  }

  private setCurrentUser(user: AuthUser | null): void {
    this.currentUserSubject.next(user);
    this.currentUser.set(user);
  }

  private clearLocalToken(): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem(this.tokenStorageKey);
      sessionStorage.removeItem(this.tokenStorageKey);
    }
    this.tokenSubject.next(null);
    this.setCurrentUser(null);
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
