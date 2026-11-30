import { TestBed } from '@angular/core/testing';
import { Login } from './login';

describe('Login', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
    }).compileComponents();
  });

  it('should create the login component', () => {
    const fixture = TestBed.createComponent(Login);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render the AcademiaBank sign-in heading and toggle password visibility', async () => {
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Sign in to AcademiaBank');

    const passwordInput = compiled.querySelector('#faculty-password') as HTMLInputElement;
    const toggleBtn = compiled.querySelector('.password-toggle') as HTMLButtonElement;

    expect(passwordInput.type).toBe('password');
    toggleBtn.click();
    fixture.detectChanges();
    expect(passwordInput.type).toBe('text');
  });
});

