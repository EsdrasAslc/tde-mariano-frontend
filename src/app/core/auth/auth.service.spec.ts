import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { AuthService, ROLE_IDS } from './auth.service';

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

  it('should verify JWT via /api/auth/me and map roleId to the proper default route', async () => {
    localStorage.setItem('academiabank_auth_token', 'sample-jwt');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpTesting = TestBed.inject(HttpTestingController);

    const userPromise = firstValueFrom(service.verifySessionAndLoadUser());
    const req = httpTesting.expectOne('/api/auth/me');
    expect(req.request.method).toBe('GET');
    req.flush({
      id: 1,
      name: 'Admin',
      email: 'admin@teste.com',
      roleId: ROLE_IDS.ADMIN,
      roleName: 'ADMIN',
      courseIds: [],
    });

    const user = await userPromise;
    expect(user.roleId).toBe(ROLE_IDS.ADMIN);
    expect(service.getDefaultRouteForRole(ROLE_IDS.ADMIN)).toBe('/admin/courses');
    expect(service.getDefaultRouteForRole(ROLE_IDS.COORDENADOR)).toBe('/coordinator/exams-review');
    expect(service.getDefaultRouteForRole(ROLE_IDS.PROFESSOR)).toBe('/dashboard');
  });

  it('should clear token, call /api/auth/logout and emit unauthenticated state on logout', async () => {
    const loginPromise = firstValueFrom(
      service.login({ email: 'admin@teste.com', password: 'admin123' }, false),
    );

    const req = httpTesting.expectOne('/api/auth/login');
    req.flush({ token: 'session-jwt' });
    await loginPromise;

    expect(sessionStorage.getItem('academiabank_auth_token')).toBe('session-jwt');

    service.logout();

    const logoutReq = httpTesting.expectOne('/api/auth/logout');
    expect(logoutReq.request.method).toBe('POST');
    logoutReq.flush(null);

    expect(service.getToken()).toBeNull();
    expect(sessionStorage.getItem('academiabank_auth_token')).toBeNull();
    expect(await firstValueFrom(service.isAuthenticated$)).toBe(false);
  });
});
