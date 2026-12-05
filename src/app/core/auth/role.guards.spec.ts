import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { firstValueFrom, isObservable } from 'rxjs';
import { adminGuard, nonAdminGuard } from './role.guards';

describe('Role Guards', () => {
  let httpTesting: HttpTestingController;
  let router: Router;
  const dummyRoute = {} as ActivatedRouteSnapshot;
  const dummyState = {} as RouterStateSnapshot;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();

    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });

    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('adminGuard should allow ADMIN (roleId=1)', async () => {
    localStorage.setItem('academiabank_auth_token', 'valid-admin-jwt');

    const result$ = TestBed.runInInjectionContext(() => adminGuard(dummyRoute, dummyState));
    const promise = isObservable(result$) ? firstValueFrom(result$) : Promise.resolve(result$);

    httpTesting.expectOne('/api/auth/me').flush({
      id: 1,
      name: 'Admin',
      email: 'admin@unifan.edu.br',
      roleId: 1,
      roleName: 'ADMIN',
      courseIds: [],
    });

    expect(await promise).toBe(true);
  });

  it('adminGuard should redirect PROFESSOR (roleId=3) to /dashboard', async () => {
    localStorage.setItem('academiabank_auth_token', 'valid-prof-jwt');

    const result$ = TestBed.runInInjectionContext(() => adminGuard(dummyRoute, dummyState));
    const promise = isObservable(result$) ? firstValueFrom(result$) : Promise.resolve(result$);

    httpTesting.expectOne('/api/auth/me').flush({
      id: 3,
      name: 'Professor',
      email: 'prof@unifan.edu.br',
      roleId: 3,
      roleName: 'PROFESSOR',
      courseIds: [],
    });

    const outcome = await promise;
    expect(outcome instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(outcome as UrlTree)).toBe('/dashboard');
  });

  it('nonAdminGuard should block ADMIN (roleId=1) and redirect to /admin/courses', async () => {
    localStorage.setItem('academiabank_auth_token', 'valid-admin-jwt');

    const result$ = TestBed.runInInjectionContext(() => nonAdminGuard(dummyRoute, dummyState));
    const promise = isObservable(result$) ? firstValueFrom(result$) : Promise.resolve(result$);

    httpTesting.expectOne('/api/auth/me').flush({
      id: 1,
      name: 'Admin',
      email: 'admin@unifan.edu.br',
      roleId: 1,
      roleName: 'ADMIN',
      courseIds: [],
    });

    const outcome = await promise;
    expect(outcome instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(outcome as UrlTree)).toBe('/admin/courses');
  });
});
