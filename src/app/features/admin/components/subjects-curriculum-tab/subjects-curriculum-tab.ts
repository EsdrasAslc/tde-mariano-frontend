import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import {
  AdminSubject,
  AdminToast,
  SHIFT_LABELS,
  SubjectShift,
} from '../../admin.models';
import { AdminService } from '../../admin.service';

@Component({
  selector: 'app-subjects-curriculum-tab',
  templateUrl: './subjects-curriculum-tab.html',
  styleUrl: './subjects-curriculum-tab.css',
})
export class SubjectsCurriculumTab {
  private readonly adminService = inject(AdminService);
  private readonly destroyRef = inject(DestroyRef);

  readonly subjects = input<readonly AdminSubject[]>([]);
  readonly isLoading = input(false);

  readonly dataChanged = output<void>();
  readonly notify = output<AdminToast>();

  protected readonly shiftLabels = SHIFT_LABELS;
  protected readonly shiftOptions: readonly SubjectShift[] = ['VESPERTINO', 'NOTURNO'];

  protected readonly searchTerm = signal('');
  protected readonly shiftFilter = signal<'ALL' | SubjectShift>('ALL');

  protected readonly editingSubjectId = signal<number | null>(null);
  protected readonly subjectName = signal('');
  protected readonly subjectWorkload = signal('80');
  protected readonly subjectShift = signal<SubjectShift>('NOTURNO');
  protected readonly subjectDescription = signal('');
  protected readonly isSaving = signal(false);
  protected readonly deletingId = signal<number | null>(null);

  protected readonly filteredSubjects = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const shift = this.shiftFilter();

    return this.subjects().filter((subject) => {
      const matchesShift = shift === 'ALL' || subject.shift === shift;
      const matchesQuery =
        !query ||
        subject.name.toLowerCase().includes(query) ||
        (subject.description ?? '').toLowerCase().includes(query) ||
        this.formatSubjectCode(subject.id).toLowerCase().includes(query);
      return matchesShift && matchesQuery;
    });
  });

  protected formatSubjectCode(id: number): string {
    return `DSC-${String(id).padStart(3, '0')}`;
  }

  protected onSearchChange(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.searchTerm.set(event.target.value);
    }
  }

  protected onShiftFilterChange(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.shiftFilter.set(event.target.value as 'ALL' | SubjectShift);
    }
  }

  protected onNameInput(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.subjectName.set(event.target.value);
    }
  }

  protected onWorkloadInput(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.subjectWorkload.set(event.target.value);
    }
  }

  protected onShiftChange(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.subjectShift.set(event.target.value as SubjectShift);
    }
  }

  protected onDescriptionInput(event: Event): void {
    if (event.target instanceof HTMLTextAreaElement) {
      this.subjectDescription.set(event.target.value);
    }
  }

  protected startEdit(subject: AdminSubject): void {
    this.editingSubjectId.set(subject.id);
    this.subjectName.set(subject.name);
    this.subjectWorkload.set(String(subject.workload));
    this.subjectShift.set(subject.shift);
    this.subjectDescription.set(subject.description ?? '');
  }

  protected cancelEdit(): void {
    this.editingSubjectId.set(null);
    this.subjectName.set('');
    this.subjectWorkload.set('80');
    this.subjectShift.set('NOTURNO');
    this.subjectDescription.set('');
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    if (this.isSaving()) {
      return;
    }

    const name = this.subjectName().trim();
    const workload = Number(this.subjectWorkload());

    if (!name || !Number.isFinite(workload) || workload <= 0) {
      this.notify.emit({
        kind: 'danger',
        message: 'Informe um título válido e uma carga horária maior que zero.',
      });
      return;
    }

    this.isSaving.set(true);
    const payload = {
      name,
      workload,
      shift: this.subjectShift(),
      description: this.subjectDescription().trim(),
    };

    const editingId = this.editingSubjectId();
    const request$ =
      editingId !== null
        ? this.adminService.updateSubject(editingId, payload)
        : this.adminService.createSubject(payload);

    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (saved) => {
          this.notify.emit({
            kind: 'success',
            message:
              editingId !== null
                ? `Disciplina "${saved.name}" atualizada com sucesso.`
                : `Disciplina "${saved.name}" cadastrada com sucesso.`,
          });
          this.cancelEdit();
          this.dataChanged.emit();
        },
        error: () => {
          this.notify.emit({
            kind: 'danger',
            message: 'Não foi possível salvar a disciplina. Verifique se o nome já existe.',
          });
        },
      });
  }

  protected onDeleteSubject(subject: AdminSubject): void {
    if (this.deletingId() !== null) {
      return;
    }

    this.deletingId.set(subject.id);
    this.adminService
      .deleteSubject(subject.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.deletingId.set(null)),
      )
      .subscribe({
        next: () => {
          this.notify.emit({
            kind: 'success',
            message: `Disciplina "${subject.name}" removida com sucesso.`,
          });
          if (this.editingSubjectId() === subject.id) {
            this.cancelEdit();
          }
          this.dataChanged.emit();
        },
        error: (err: unknown) => {
          const detail =
            err instanceof HttpErrorResponse && err.status >= 400
              ? 'Não é possível excluir uma disciplina vinculada a questões, provas ou docentes.'
              : 'Erro ao excluir disciplina.';
          this.notify.emit({ kind: 'danger', message: detail });
        },
      });
  }
}
