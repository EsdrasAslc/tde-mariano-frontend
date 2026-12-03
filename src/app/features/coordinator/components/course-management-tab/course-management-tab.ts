import { isPlatformBrowser } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, output, PLATFORM_ID, signal } from '@angular/core';
import {
  CoordinatorCourse,
  CourseProfessor,
  CourseSubject,
  FacultyInviteLink,
  INITIAL_INVITES,
  INITIAL_PROFESSORS,
  INITIAL_SUBJECTS,
  InviteExpiration,
} from '../../coordinator.models';

@Component({
  selector: 'app-course-management-tab',
  templateUrl: './course-management-tab.html',
  styleUrl: './course-management-tab.css',
})
export class CourseManagementTab {
  private readonly platformId = inject(PLATFORM_ID);

  readonly course = input.required<CoordinatorCourse>();
  readonly notify = output<{
    readonly kind: 'success' | 'info' | 'danger';
    readonly message: string;
  }>();

  protected readonly allSubjects = signal<readonly CourseSubject[]>(INITIAL_SUBJECTS);
  protected readonly allProfessors = signal<readonly CourseProfessor[]>(INITIAL_PROFESSORS);
  protected readonly allInvites = signal<readonly FacultyInviteLink[]>(INITIAL_INVITES);

  protected readonly subjects = computed(() => {
    const courseId = this.course().id;
    return this.allSubjects().filter((item) => item.courseId === courseId);
  });

  protected readonly professors = computed(() => {
    const courseId = this.course().id;
    return this.allProfessors().filter((item) => item.courseId === courseId);
  });

  protected readonly invites = computed(() => {
    const courseId = this.course().id;
    return this.allInvites().filter((item) => item.courseId === courseId);
  });

  // Section 1: Subject creation / edit
  protected readonly showSubjectForm = signal(true);
  protected readonly editingSubjectId = signal<string | null>(null);
  protected readonly subjectCode = signal('');
  protected readonly subjectName = signal('');
  protected readonly subjectPeriod = signal('2026.1');
  protected readonly periodOptions = ['2026.1', '2026.2', '2027.1'] as const;

  // Section 2: Allocation bar (auto-resets when switching course)
  protected readonly selectedProfessorId = linkedSignal<string>(
    () => this.professors()[0]?.id ?? '',
  );
  protected readonly selectedSubjectCode = linkedSignal<string>(
    () => this.subjects()[0]?.code ?? '',
  );

  // Section 3: Invite link generator
  protected readonly inviteSubjectCode = linkedSignal<string>(
    () => this.subjects()[0]?.code ?? '',
  );
  protected readonly inviteExpiration = signal<InviteExpiration>('7 dias');
  protected readonly expirationOptions: readonly InviteExpiration[] = [
    '7 dias',
    '30 dias',
    'Uso único',
  ];
  protected readonly generatedInviteUrl = linkedSignal<string>(() => {
    const firstToken = this.invites()[0]?.token ?? 'tk_98a7bc41f09e';
    return `https://academiabank.edu.br/invite/${firstToken}`;
  });
  protected readonly copied = signal(false);

  protected readonly professorsBySubject = computed(() => {
    const map = new Map<string, readonly CourseProfessor[]>();
    for (const subj of this.subjects()) {
      const assigned = this.professors().filter((prof) => prof.subjectCodes.includes(subj.code));
      map.set(subj.code, assigned);
    }
    return map;
  });

  protected allocatedProfessorsFor(subjectCode: string): readonly CourseProfessor[] {
    return this.professorsBySubject().get(subjectCode) ?? [];
  }

  protected toggleSubjectForm(): void {
    this.showSubjectForm.update((open) => !open);
    if (!this.showSubjectForm()) {
      this.editingSubjectId.set(null);
    }
  }

  protected onSubjectCodeInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.subjectCode.set(target.value);
    }
  }

  protected onSubjectNameInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.subjectName.set(target.value);
    }
  }

  protected onSubjectPeriodChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.subjectPeriod.set(target.value);
    }
  }

  protected onSaveSubject(): void {
    const code = this.subjectCode().trim().toUpperCase();
    const name = this.subjectName().trim();
    const period = this.subjectPeriod();

    if (!code || !name) {
      this.notify.emit({
        kind: 'danger',
        message: 'Informe o código e o nome da disciplina.',
      });
      return;
    }

    const editId = this.editingSubjectId();
    if (editId) {
      const previous = this.allSubjects().find((item) => item.id === editId);
      this.allSubjects.update((list) =>
        list.map((item) => (item.id === editId ? { ...item, code, name, period } : item)),
      );
      if (previous && previous.code !== code) {
        this.allProfessors.update((profs) =>
          profs.map((prof) =>
            prof.courseId === this.course().id
              ? {
                  ...prof,
                  subjectCodes: prof.subjectCodes.map((c) => (c === previous.code ? code : c)),
                }
              : prof,
          ),
        );
      }
      this.editingSubjectId.set(null);
      this.subjectCode.set('');
      this.subjectName.set('');
      this.notify.emit({ kind: 'success', message: `Disciplina ${code} atualizada.` });
      return;
    }

    if (this.subjects().some((item) => item.code === code)) {
      this.notify.emit({
        kind: 'danger',
        message: `Já existe uma disciplina com o código ${code} neste curso.`,
      });
      return;
    }

    const created: CourseSubject = {
      id: `subj-${Date.now()}`,
      courseId: this.course().id,
      code,
      name,
      period,
    };
    this.allSubjects.update((list) => [created, ...list]);
    this.subjectCode.set('');
    this.subjectName.set('');
    this.notify.emit({ kind: 'success', message: `Disciplina ${code} adicionada ao curso.` });
  }

  protected onEditSubject(subject: CourseSubject): void {
    this.showSubjectForm.set(true);
    this.editingSubjectId.set(subject.id);
    this.subjectCode.set(subject.code);
    this.subjectName.set(subject.name);
    this.subjectPeriod.set(subject.period);
  }

  protected onDeleteSubject(subject: CourseSubject): void {
    this.allSubjects.update((list) => list.filter((item) => item.id !== subject.id));
    this.allProfessors.update((profs) =>
      profs.map((prof) =>
        prof.courseId === this.course().id
          ? { ...prof, subjectCodes: prof.subjectCodes.filter((code) => code !== subject.code) }
          : prof,
      ),
    );
    this.notify.emit({ kind: 'info', message: `Disciplina ${subject.code} removida.` });
  }

  protected onSelectProfessor(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.selectedProfessorId.set(target.value);
    }
  }

  protected onSelectSubjectAssign(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.selectedSubjectCode.set(target.value);
    }
  }

  protected onAssignSubject(): void {
    const profId = this.selectedProfessorId();
    const code = this.selectedSubjectCode();
    if (!profId || !code) {
      return;
    }

    const prof = this.professors().find((item) => item.id === profId);
    if (!prof) {
      return;
    }
    if (prof.subjectCodes.includes(code)) {
      this.notify.emit({
        kind: 'info',
        message: `${prof.name} já está alocado(a) em ${code}.`,
      });
      return;
    }

    this.allProfessors.update((list) =>
      list.map((item) =>
        item.id === profId ? { ...item, subjectCodes: [...item.subjectCodes, code] } : item,
      ),
    );
    this.notify.emit({
      kind: 'success',
      message: `${prof.name} alocado(a) em ${code}.`,
    });
  }

  protected onUnassignSubject(profId: string, code: string): void {
    this.allProfessors.update((list) =>
      list.map((item) =>
        item.id === profId
          ? { ...item, subjectCodes: item.subjectCodes.filter((c) => c !== code) }
          : item,
      ),
    );
  }

  protected onInviteSubjectChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.inviteSubjectCode.set(target.value);
    }
  }

  protected onInviteExpirationChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.inviteExpiration.set(target.value as InviteExpiration);
    }
  }

  protected onGenerateInvite(): void {
    const subjectCode = this.inviteSubjectCode();
    const expiration = this.inviteExpiration();
    const token = 'tk_' + Math.random().toString(16).slice(2, 14).padEnd(12, '0');
    const url = `https://academiabank.edu.br/invite/${token}`;

    this.generatedInviteUrl.set(url);
    this.copied.set(false);

    const created: FacultyInviteLink = {
      id: `inv-${Date.now()}`,
      courseId: this.course().id,
      token,
      subjectCode,
      expiration,
      createdAt: 'Agora',
    };
    this.allInvites.update((list) => [created, ...list]);
    this.notify.emit({
      kind: 'success',
      message: `Link de convite gerado para ${subjectCode} (${expiration}).`,
    });
  }

  protected onCopyInvite(): void {
    if (isPlatformBrowser(this.platformId) && navigator.clipboard) {
      void navigator.clipboard.writeText(this.generatedInviteUrl());
    }
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1800);
  }

  protected onRevokeInvite(inviteId: string): void {
    this.allInvites.update((list) => list.filter((item) => item.id !== inviteId));
    this.notify.emit({ kind: 'info', message: 'Link de convite revogado.' });
  }

  protected onRemoveProfessor(prof: CourseProfessor): void {
    this.allProfessors.update((list) => list.filter((item) => item.id !== prof.id));
    this.notify.emit({ kind: 'info', message: `${prof.name} removido(a) do curso.` });
  }
}
