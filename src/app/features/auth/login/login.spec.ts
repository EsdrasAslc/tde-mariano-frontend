import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Login } from './login';

describe('Login', () => {
  let httpTesting: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should create the login component', () => {
    const fixture = TestBed.createComponent(Login);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render the AcademiaBank sign-in heading and toggle password visibility', async () => {
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    httpTesting.expectOne('/api/auth/refresh').flush({}, { status: 401, statusText: 'Unauthorized' });
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Acesse o AcademiaBank');

    const passwordInput = compiled.querySelector('#faculty-password') as HTMLInputElement;
    const toggleBtn = compiled.querySelector('.password-toggle') as HTMLButtonElement;

    expect(passwordInput.type).toBe('password');
    toggleBtn.click();
    fixture.detectChanges();
    expect(passwordInput.type).toBe('text');
  });

  it('should verify JWT via /api/auth/me and redirect ADMIN (roleId=1) to /admin/courses', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    httpTesting.expectOne('/api/auth/refresh').flush({}, { status: 401, statusText: 'Unauthorized' });

    const compiled = fixture.nativeElement as HTMLElement;
    const usernameInput = compiled.querySelector('#faculty-id') as HTMLInputElement;
    const passwordInput = compiled.querySelector('#faculty-password') as HTMLInputElement;
    const form = compiled.querySelector('form') as HTMLFormElement;

    usernameInput.value = 'Admin@Teste.com';
    passwordInput.value = 'admin123';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();

    const loginReq = httpTesting.expectOne('/api/auth/login');
    expect(loginReq.request.method).toBe('POST');
    loginReq.flush({ token: 'jwt-admin-token' });

    const meReq = httpTesting.expectOne('/api/auth/me');
    expect(meReq.request.method).toBe('GET');
    meReq.flush({
      id: 1,
      name: 'Admin User',
      email: 'admin@teste.com',
      roleId: 1,
      roleName: 'ADMIN',
      courseIds: [],
    });

    expect(navigateSpy).toHaveBeenCalledWith(['/admin/courses']);
    expect(localStorage.getItem('academiabank_auth_token')).toBe('jwt-admin-token');
  });

  it('should redirect PROFESSOR (roleId=3) to /dashboard after verifying JWT', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    httpTesting.expectOne('/api/auth/refresh').flush({}, { status: 401, statusText: 'Unauthorized' });

    const compiled = fixture.nativeElement as HTMLElement;
    const usernameInput = compiled.querySelector('#faculty-id') as HTMLInputElement;
    const passwordInput = compiled.querySelector('#faculty-password') as HTMLInputElement;
    const form = compiled.querySelector('form') as HTMLFormElement;

    usernameInput.value = 'prof@teste.com';
    passwordInput.value = 'prof123';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();

    httpTesting.expectOne('/api/auth/login').flush({ token: 'jwt-prof-token' });
    httpTesting.expectOne('/api/auth/me').flush({
      id: 3,
      name: 'Prof User',
      email: 'prof@teste.com',
      roleId: 3,
      roleName: 'PROFESSOR',
      courseIds: [],
    });

    expect(navigateSpy).toHaveBeenCalledWith(['/dashboard']);
  });

  it('should show an error message when authentication fails', () => {
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    httpTesting.expectOne('/api/auth/refresh').flush({}, { status: 401, statusText: 'Unauthorized' });

    const compiled = fixture.nativeElement as HTMLElement;
    const usernameInput = compiled.querySelector('#faculty-id') as HTMLInputElement;
    const passwordInput = compiled.querySelector('#faculty-password') as HTMLInputElement;
    const form = compiled.querySelector('form') as HTMLFormElement;

    usernameInput.value = 'admin@teste.com';
    passwordInput.value = 'wrong-password';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();

    const req = httpTesting.expectOne('/api/auth/login');
    req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();

    const errorEl = compiled.querySelector('[role="alert"]');
    expect(errorEl?.textContent).toContain('Credenciais inválidas');
  });
});
