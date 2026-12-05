import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Admin } from './admin';
import { ProfilesDeletionTab } from './components/profiles-deletion-tab/profiles-deletion-tab';

describe('Admin', () => {
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Admin, ProfilesDeletionTab],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { data: of({ adminTab: 'courses' }) },
        },
      ],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should load courses, subjects and users and render Portuguese Courses Management tab', () => {
    const fixture = TestBed.createComponent(Admin);
    fixture.detectChanges();

    httpTesting.expectOne('/api/courses?size=100').flush({
      content: [
        {
          id: 1,
          name: 'Engenharia de Software',
          description: 'Bacharelado em TI',
          classFormat: 'PRESENCIAL',
        },
      ],
      totalElements: 1,
      totalPages: 1,
      size: 100,
      number: 0,
    });
    httpTesting.expectOne('/api/subjects?size=200').flush({
      content: [],
      totalElements: 0,
      totalPages: 0,
      size: 200,
      number: 0,
    });
    httpTesting.expectOne('/api/users?size=200').flush({
      content: [],
      totalElements: 0,
      totalPages: 0,
      size: 200,
      number: 0,
    });

    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Gestão de Cursos Acadêmicos');
    expect(compiled.textContent).toContain('Engenharia de Software');
    expect(compiled.textContent).toContain('Coordenadores');
    expect(compiled.textContent).toContain('Disciplinas e Matriz');
    expect(compiled.textContent).toContain('Perfis e Exclusão');
  });

  it('ProfilesDeletionTab should pre-select current role and show summary modal before saving', () => {
    const fixture = TestBed.createComponent(ProfilesDeletionTab);
    fixture.componentRef.setInput('users', [
      {
        id: 2,
        name: 'Maria Professora',
        email: 'maria@unifan.edu.br',
        roleId: 3,
        roleName: 'PROFESSOR',
        courseIds: [],
      },
    ]);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const select = compiled.querySelector('.role-select') as HTMLSelectElement;
    expect(select.value).toBe('3');

    // Altera cargo para Coordenador (roleId = 2)
    select.value = '2';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const saveBtn = compiled.querySelector('.header-save-actions .btn-primary') as HTMLButtonElement;
    expect(saveBtn.disabled).toBe(false);
    expect(saveBtn.textContent).toContain('Salvar lista (1)');

    // Abre o modal de resumo de alterações
    saveBtn.click();
    fixture.detectChanges();

    const modal = compiled.querySelector('[aria-labelledby="save-roles-modal-title"]');
    expect(modal?.textContent).toContain('Maria Professora');
    expect(modal?.textContent).toContain('Professor');
    expect(modal?.textContent).toContain('Coordenador');

    // Confirma o salvamento
    const confirmBtn = modal?.querySelector('.btn-primary') as HTMLButtonElement;
    confirmBtn.click();

    const putReq = httpTesting.expectOne('/api/users/2');
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.body).toEqual({ roleId: 2 });
    putReq.flush({
      id: 2,
      name: 'Maria Professora',
      email: 'maria@unifan.edu.br',
      roleId: 2,
      roleName: 'COORDENADOR',
      courseIds: [],
    });
  });
});
