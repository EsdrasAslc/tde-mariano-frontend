import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AuthService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should send login credentials and emit authentication state via RxJS', async () => {
    const loginPromise = firstValueFrom(
      service.login({ email: 'admin@teste.com', password: 'admin123' }, true),
    );

    const req = httpTesting.expectOne('/api/auth/login');
    expect(req.request.method).toBe('POST');
    req.flush({ token: 'sample-jwt' });

    const response = await loginPromise;
    expect(response.token).toBe('sample-jwt');
    expect(service.getToken()).toBe('sample-jwt');
    expect(await firstValueFrom(service.isAuthenticated$)).toBe(true);
  });

  it('should clear token and emit unauthenticated state on logout', async () => {
    const loginPromise = firstValueFrom(
      service.login({ email: 'admin@teste.com', password: 'admin123' }, false),
    );

    const req = httpTesting.expectOne('/api/auth/login');
    req.flush({ token: 'session-jwt' });
    await loginPromise;

    expect(sessionStorage.getItem('academiabank_auth_token')).toBe('session-jwt');

    service.logout();

    expect(service.getToken()).toBeNull();
    expect(sessionStorage.getItem('academiabank_auth_token')).toBeNull();
    expect(await firstValueFrom(service.isAuthenticated$)).toBe(false);
  });
});
