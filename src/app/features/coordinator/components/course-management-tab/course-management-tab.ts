import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  linkedSignal,
  OnInit,
  output,
  PLATFORM_ID,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, forkJoin, Subscription } from 'rxjs';
import {
  CoordinatorCourse,
  CoordinatorProfessor,
  CourseSubject,
  FacultyInviteLink,
  formatClassFormatLabel,
  formatShiftLabel,
  getInitials,
  SubjectShift,
} from '../../coordinator.models';
import { CoordinatorService } from '../../coordinator.service';

@Component({
  selector: 'app-course-management-tab',
  host: {
    '(document:click)': 'onDocumentClick($event)',
  },
  templateUrl: './course-management-tab.html',
  styleUrl: './course-management-tab.css',
})
export class CourseManagementTab implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly coordinatorService = inject(CoordinatorService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly comboboxRef = viewChild<ElementRef<HTMLElement>>('professorCombobox');
  private courseLoadSub: Subscription | null = null;

  readonly course = input<CoordinatorCourse | null>(null);
  readonly coursesLoading = input(false);
  readonly notify = output<{
    readonly kind: 'success' | 'info' | 'danger';
    readonly message: string;
  }>();

  protected readonly skeletonRows = [1, 2, 3] as const;
  protected readonly formatClassFormat = formatClassFormatLabel;
  protected readonly formatShift = formatShiftLabel;
  protected readonly getInitials = getInitials;

  // Remote data signals
  protected readonly subjects = signal<readonly CourseSubject[]>([]);
  protected readonly allocatedProfessors = signal<readonly CoordinatorProfessor[]>([]);
  protected readonly availableProfessors = signal<readonly CoordinatorProfessor[]>([]);
  protected readonly invites = signal<readonly FacultyInviteLink[]>([]);

  // Loading & busy states
  protected readonly isLoadingCourseData = signal(false);
  protected readonly isLoadingAvailableProfessors = signal(true);
  protected readonly isSubmittingSubject = signal(false);
  protected readonly isAllocating = signal(false);
  protected readonly isGeneratingInvite = signal(false);

  protected readonly showSkeleton = computed(
    () => this.coursesLoading() || this.isLoadingCourseData(),
  );

  // Section 1: Subject creation
  protected readonly showSubjectForm = signal(true);
  protected readonly subjectName = signal('');
  protected readonly subjectWorkload = signal('60');
  protected readonly subjectShift = signal<SubjectShift>('NOTURNO');
  protected readonly shiftOptions: readonly { readonly value: SubjectShift; readonly label: string }[] = [
    { value: 'VESPERTINO', label: 'Vespertino' },
    { value: 'NOTURNO', label: 'Noturno' },
  ];

  // Section 2: Searchable Professor Select (local filter over general list)
  protected readonly professorSearchQuery = signal('');
  protected readonly isProfessorDropdownOpen = signal(false);
  protected readonly selectedProfessor = signal<CoordinatorProfessor | null>(null);

  protected readonly filteredAvailableProfessors = computed(() => {
    const query = this.professorSearchQuery().trim().toLowerCase();
    const list = this.availableProfessors();
    if (!query) {
      return list;
    }
    return list.filter(
      (prof) =>
        prof.name.toLowerCase().includes(query) || prof.email.toLowerCase().includes(query),
    );
  });

  protected readonly selectedSubjectId = linkedSignal<number | null>(
    () => this.subjects()[0]?.id ?? null,
  );

  // Section 3: Invite link generator (backend-backed, single-use + expiration)
  protected readonly inviteSubjectId = linkedSignal<number | null>(() => null);
  protected readonly inviteExpirationDays = signal<number>(7);
  protected readonly expirationOptions: readonly { readonly days: number; readonly label: string }[] = [
    { days: 1, label: '24 horas (1 dia)' },
    { days: 7, label: '7 dias' },
    { days: 30, label: '30 dias' },
  ];
  protected readonly generatedInviteUrl = linkedSignal<string>(() => {
    const firstToken = this.invites()[0]?.token;
    return firstToken ? this.buildInviteUrl(firstToken) : '';
  });
  protected readonly copied = signal(false);

  protected readonly professorsBySubjectId = computed(() => {
    const map = new Map<number, readonly CoordinatorProfessor[]>();
    for (const subj of this.subjects()) {
      const assigned = this.allocatedProfessors().filter((prof) =>
        prof.subjectIds.includes(subj.id),
      );
      map.set(subj.id, assigned);
    }
    return map;
  });

  constructor() {
    effect(() => {
      const activeCourse = this.course();
      this.courseLoadSub?.unsubscribe();

      if (!activeCourse || !isPlatformBrowser(this.platformId)) {
        this.subjects.set([]);
        this.allocatedProfessors.set([]);
        this.invites.set([]);
        this.isLoadingCourseData.set(false);
        return;
      }

      this.isLoadingCourseData.set(true);
      this.courseLoadSub = forkJoin({
        subjects: this.coordinatorService.getCourseSubjects(activeCourse.id),
        professors: this.coordinatorService.getAllocatedProfessors(activeCourse.id),
        invites: this.coordinatorService.getCourseInvites(activeCourse.id),
      })
        .pipe(finalize(() => this.isLoadingCourseData.set(false)))
        .subscribe({
          next: ({ subjects, professors, invites }) => {
            this.subjects.set(subjects);
            this.allocatedProfessors.set(professors);
            this.invites.set(invites);
          },
          error: () => {
            this.subjects.set([]);
            this.allocatedProfessors.set([]);
            this.invites.set([]);
            this.notify.emit({
              kind: 'danger',
              message: 'Não foi possível carregar disciplinas, professores e convites deste curso.',
            });
          },
        });
    });

    this.destroyRef.onDestroy(() => {
      this.courseLoadSub?.unsubscribe();
    });
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      this.isLoadingAvailableProfessors.set(false);
      return;
    }

    this.coordinatorService
      .getAvailableProfessors()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoadingAvailableProfessors.set(false)),
      )
      .subscribe({
        next: (professors) => {
          this.availableProfessors.set(professors);
        },
        error: () => {
          this.notify.emit({
            kind: 'danger',
            message: 'Não foi possível carregar a lista de professores disponíveis.',
          });
        },
      });
  }

  protected allocatedProfessorsFor(subjectId: number): readonly CoordinatorProfessor[] {
    return this.professorsBySubjectId().get(subjectId) ?? [];
  }

  protected toggleSubjectForm(): void {
    this.showSubjectForm.update((open) => !open);
  }

  protected onSubjectNameInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.subjectName.set(target.value);
    }
  }

  protected onSubjectWorkloadInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.subjectWorkload.set(target.value);
    }
  }

  protected onSubjectShiftChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.subjectShift.set(target.value as SubjectShift);
    }
  }

  protected onSaveSubject(): void {
    const activeCourse = this.course();
    if (!activeCourse) {
      this.notify.emit({ kind: 'danger', message: 'Selecione um curso antes de adicionar disciplinas.' });
      return;
    }

    const name = this.subjectName().trim();
    const workload = Number(this.subjectWorkload());
    if (!name || !Number.isFinite(workload) || workload <= 0) {
      this.notify.emit({
        kind: 'danger',
        message: 'Informe o nome da disciplina e uma carga horária válida.',
      });
      return;
    }

    this.isSubmittingSubject.set(true);
    this.coordinatorService
      .addSubjectToCourse(activeCourse.id, {
        name,
        workload: Math.round(workload),
        shift: this.subjectShift(),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSubmittingSubject.set(false)),
      )
      .subscribe({
        next: (created) => {
          this.subjects.update((list) =>
            list.some((item) => item.id === created.id)
              ? list.map((item) => (item.id === created.id ? created : item))
              : [...list, created].sort((a, b) => a.name.localeCompare(b.name)),
          );
          this.subjectName.set('');
          this.subjectWorkload.set('60');
          this.notify.emit({
            kind: 'success',
            message: `Disciplina "${created.name}" vinculada ao curso.`,
          });
        },
        error: () => {
          this.notify.emit({
            kind: 'danger',
            message: 'Erro ao cadastrar ou vincular a disciplina ao curso.',
          });
        },
      });
  }

  protected onDeleteSubject(subject: CourseSubject): void {
    const activeCourse = this.course();
    if (!activeCourse) {
      return;
    }

    this.coordinatorService
      .removeSubjectFromCourse(activeCourse.id, subject.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.subjects.update((list) => list.filter((item) => item.id !== subject.id));
          this.allocatedProfessors.update((profs) =>
            profs.map((prof) => {
              const nextIndices = prof.subjectIds
                .map((id, idx) => (id !== subject.id ? idx : -1))
                .filter((idx) => idx >= 0);
              return {
                ...prof,
                subjectIds: nextIndices.map((idx) => prof.subjectIds[idx]),
                subjectNames: nextIndices.map((idx) => prof.subjectNames[idx]),
              };
            }),
          );
          this.notify.emit({
            kind: 'info',
            message: `Disciplina "${subject.name}" removida do curso.`,
          });
        },
        error: () => {
          this.notify.emit({
            kind: 'danger',
            message: 'Não foi possível remover a disciplina do curso.',
          });
        },
      });
  }

  // Searchable Professor Combobox handlers
  protected onProfessorSearchInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.professorSearchQuery.set(target.value);
      this.selectedProfessor.set(null);
      this.isProfessorDropdownOpen.set(true);
    }
  }

  protected onProfessorInputFocus(): void {
    this.isProfessorDropdownOpen.set(true);
  }

  protected onProfessorSearchKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.isProfessorDropdownOpen.set(false);
      return;
    }
    if (event.key === 'Enter') {
      const first = this.filteredAvailableProfessors()[0];
      if (first) {
        event.preventDefault();
        this.selectProfessor(first);
      }
    }
  }

  protected selectProfessor(prof: CoordinatorProfessor): void {
    this.selectedProfessor.set(prof);
    this.professorSearchQuery.set(`${prof.name} (${prof.email})`);
    this.isProfessorDropdownOpen.set(false);
  }

  protected clearProfessorSelection(): void {
    this.selectedProfessor.set(null);
    this.professorSearchQuery.set('');
    this.isProfessorDropdownOpen.set(true);
  }

  protected onDocumentClick(event: MouseEvent): void {
    const hostEl = this.comboboxRef()?.nativeElement;
    if (hostEl && event.target instanceof Node && !hostEl.contains(event.target)) {
      this.isProfessorDropdownOpen.set(false);
    }
  }

  protected onSelectSubjectAssign(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      const parsed = Number(target.value);
      this.selectedSubjectId.set(Number.isFinite(parsed) && parsed > 0 ? parsed : null);
    }
  }

  protected onAssignSubject(): void {
    const activeCourse = this.course();
    const prof = this.selectedProfessor();
    const subjectId = this.selectedSubjectId();

    if (!activeCourse) {
      return;
    }
    if (!prof) {
      this.notify.emit({
        kind: 'danger',
        message: 'Busque e selecione um professor na lista antes de alocar.',
      });
      return;
    }
    if (subjectId == null) {
      this.notify.emit({
        kind: 'danger',
        message: 'Selecione uma disciplina do curso para alocar o professor.',
      });
      return;
    }

    this.isAllocating.set(true);
    this.coordinatorService
      .allocateProfessorToSubject(activeCourse.id, prof.id, subjectId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isAllocating.set(false)),
      )
      .subscribe({
        next: (updatedProf) => {
          this.allocatedProfessors.update((list) =>
            list.some((item) => item.id === updatedProf.id)
              ? list.map((item) => (item.id === updatedProf.id ? updatedProf : item))
              : [...list, updatedProf].sort((a, b) => a.name.localeCompare(b.name)),
          );
          this.notify.emit({
            kind: 'success',
            message: `${updatedProf.name} alocado(a) com sucesso.`,
          });
        },
        error: () => {
          this.notify.emit({
            kind: 'danger',
            message: 'Não foi possível alocar o professor à disciplina.',
          });
        },
      });
  }

  protected onUnassignSubject(prof: CoordinatorProfessor, subjectId: number): void {
    const activeCourse = this.course();
    if (!activeCourse) {
      return;
    }

    this.coordinatorService
      .unallocateProfessorFromSubject(activeCourse.id, prof.id, subjectId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.allocatedProfessors.update((list) =>
            list.map((item) => {
              if (item.id !== prof.id) {
                return item;
              }
              const keptIndices = item.subjectIds
                .map((id, idx) => (id !== subjectId ? idx : -1))
                .filter((idx) => idx >= 0);
              return {
                ...item,
                subjectIds: keptIndices.map((idx) => item.subjectIds[idx]),
                subjectNames: keptIndices.map((idx) => item.subjectNames[idx]),
              };
            }),
          );
          this.notify.emit({ kind: 'info', message: `Disciplina desalocada de ${prof.name}.` });
        },
        error: () => {
          this.notify.emit({ kind: 'danger', message: 'Erro ao desalocar disciplina.' });
        },
      });
  }

  protected onRemoveProfessor(prof: CoordinatorProfessor): void {
    const activeCourse = this.course();
    if (!activeCourse) {
      return;
    }

    this.coordinatorService
      .removeProfessorFromCourse(activeCourse.id, prof.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.allocatedProfessors.update((list) => list.filter((item) => item.id !== prof.id));
          this.notify.emit({ kind: 'info', message: `${prof.name} removido(a) do curso.` });
        },
        error: () => {
          this.notify.emit({ kind: 'danger', message: 'Erro ao remover professor do curso.' });
        },
      });
  }

  // Section 3: Invite link helpers
  protected onInviteSubjectChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      const parsed = Number(target.value);
      this.inviteSubjectId.set(Number.isFinite(parsed) && parsed > 0 ? parsed : null);
    }
  }

  protected onInviteExpirationChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      const parsed = Number(target.value);
      if (Number.isFinite(parsed) && parsed > 0) {
        this.inviteExpirationDays.set(parsed);
      }
    }
  }

  protected onGenerateInvite(): void {
    const activeCourse = this.course();
    if (!activeCourse) {
      this.notify.emit({
        kind: 'danger',
        message: 'Selecione um curso antes de gerar um link de convite.',
      });
      return;
    }

    this.isGeneratingInvite.set(true);
    this.coordinatorService
      .createCourseInvite(activeCourse.id, {
        subjectId: this.inviteSubjectId(),
        expirationDays: this.inviteExpirationDays(),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isGeneratingInvite.set(false)),
      )
      .subscribe({
        next: (created) => {
          this.invites.update((list) => [created, ...list]);
          this.generatedInviteUrl.set(this.buildInviteUrl(created.token));
          this.copied.set(false);
          const subjectLabel = created.subjectName ?? 'apenas curso';
          this.notify.emit({
            kind: 'success',
            message: `Link de convite único gerado (${subjectLabel}).`,
          });
        },
        error: () => {
          this.notify.emit({
            kind: 'danger',
            message: 'Não foi possível gerar o link de convite.',
          });
        },
      });
  }

  protected onCopyInvite(): void {
    const url = this.generatedInviteUrl();
    if (!url) {
      return;
    }
    if (isPlatformBrowser(this.platformId) && navigator.clipboard) {
      void navigator.clipboard.writeText(url);
    }
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1800);
  }

  protected onRevokeInvite(inviteId: number): void {
    const activeCourse = this.course();
    if (!activeCourse) {
      return;
    }

    this.coordinatorService
      .revokeCourseInvite(activeCourse.id, inviteId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.invites.update((list) => list.filter((item) => item.id !== inviteId));
          this.notify.emit({ kind: 'info', message: 'Link de convite revogado.' });
        },
        error: () => {
          this.notify.emit({ kind: 'danger', message: 'Erro ao revogar o link de convite.' });
        },
      });
  }

  protected formatInviteDate(iso: string): string {
    try {
      return new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  }

  private buildInviteUrl(token: string): string {
    if (isPlatformBrowser(this.platformId)) {
      return `${window.location.origin}/invite/${token}`;
    }
    return `/invite/${token}`;
  }
}
