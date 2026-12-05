import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import {
  AdminCourse,
  AdminToast,
  AdminUser,
  CLASS_FORMAT_LABELS,
  CourseClassFormat,
} from '../../admin.models';
import { AdminService } from '../../admin.service';

@Component({
  selector: 'app-courses-management-tab',
  templateUrl: './courses-management-tab.html',
  styleUrl: './courses-management-tab.css',
})
export class CoursesManagementTab {
  private readonly adminService = inject(AdminService);
  private readonly destroyRef = inject(DestroyRef);

  readonly courses = input<readonly AdminCourse[]>([]);
  readonly users = input<readonly AdminUser[]>([]);
  readonly isLoading = input(false);

  readonly dataChanged = output<void>();
  readonly notify = output<AdminToast>();

  protected readonly formatLabels = CLASS_FORMAT_LABELS;
  protected readonly formatOptions: readonly CourseClassFormat[] = [
    'PRESENCIAL',
    'EAD',
    'SEMI_PRESENCIAL',
  ];

  protected readonly searchTerm = signal('');
  protected readonly formatFilter = signal<'ALL' | CourseClassFormat>('ALL');

  protected readonly editingCourseId = signal<number | null>(null);
  protected readonly courseName = signal('');
  protected readonly courseDescription = signal('');
  protected readonly courseFormat = signal<CourseClassFormat>('PRESENCIAL');
  protected readonly isSaving = signal(false);
  protected readonly deletingId = signal<number | null>(null);

  protected readonly filteredCourses = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const format = this.formatFilter();

    return this.courses().filter((course) => {
      const matchesFormat = format === 'ALL' || course.classFormat === format;
      const matchesQuery =
        !query ||
        course.name.toLowerCase().includes(query) ||
        (course.description ?? '').toLowerCase().includes(query) ||
        this.formatCourseCode(course.id).toLowerCase().includes(query);
      return matchesFormat && matchesQuery;
    });
  });

  protected readonly coordinatorsByCourse = computed(() => {
    const map = new Map<number, string[]>();
    for (const user of this.users()) {
      if (user.roleName !== 'COORDENADOR') {
        continue;
      }
      for (const courseId of user.courseIds ?? []) {
        const list = map.get(courseId) ?? [];
        list.push(user.name);
        map.set(courseId, list);
      }
    }
    return map;
  });

  protected formatCourseCode(id: number): string {
    return `CRS-${String(id).padStart(3, '0')}`;
  }

  protected getCoordinatorsForCourse(courseId: number): string {
    const names = this.coordinatorsByCourse().get(courseId);
    return names && names.length > 0 ? names.join(', ') : 'Não atribuído';
  }

  protected onSearchChange(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.searchTerm.set(event.target.value);
    }
  }

  protected onFormatFilterChange(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.formatFilter.set(event.target.value as 'ALL' | CourseClassFormat);
    }
  }

  protected onNameInput(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.courseName.set(event.target.value);
    }
  }

  protected onDescriptionInput(event: Event): void {
    if (event.target instanceof HTMLTextAreaElement) {
      this.courseDescription.set(event.target.value);
    }
  }

  protected onFormatChange(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.courseFormat.set(event.target.value as CourseClassFormat);
    }
  }

  protected startEdit(course: AdminCourse): void {
    this.editingCourseId.set(course.id);
    this.courseName.set(course.name);
    this.courseDescription.set(course.description ?? '');
    this.courseFormat.set(course.classFormat);
  }

  protected cancelEdit(): void {
    this.editingCourseId.set(null);
    this.courseName.set('');
    this.courseDescription.set('');
    this.courseFormat.set('PRESENCIAL');
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    if (this.isSaving()) {
      return;
    }

    const name = this.courseName().trim();
    if (!name) {
      this.notify.emit({ kind: 'danger', message: 'Informe o nome do curso acadêmico.' });
      return;
    }

    this.isSaving.set(true);
    const payload = {
      name,
      description: this.courseDescription().trim(),
      classFormat: this.courseFormat(),
    };

    const editingId = this.editingCourseId();
    const request$ =
      editingId !== null
        ? this.adminService.updateCourse(editingId, payload)
        : this.adminService.createCourse(payload);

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
                ? `Curso "${saved.name}" atualizado com sucesso.`
                : `Curso "${saved.name}" criado com sucesso.`,
          });
          this.cancelEdit();
          this.dataChanged.emit();
        },
        error: () => {
          this.notify.emit({
            kind: 'danger',
            message: 'Não foi possível salvar o curso. Verifique se o nome já está cadastrado.',
          });
        },
      });
  }

  protected onDeleteCourse(course: AdminCourse): void {
    if (this.deletingId() !== null) {
      return;
    }

    this.deletingId.set(course.id);
    this.adminService
      .deleteCourse(course.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.deletingId.set(null)),
      )
      .subscribe({
        next: () => {
          this.notify.emit({
            kind: 'success',
            message: `Curso "${course.name}" removido com sucesso.`,
          });
          if (this.editingCourseId() === course.id) {
            this.cancelEdit();
          }
          this.dataChanged.emit();
        },
        error: (err: unknown) => {
          const detail =
            err instanceof HttpErrorResponse && err.status >= 400
              ? 'Não é possível excluir um curso que possui disciplinas, provas ou usuários vinculados.'
              : 'Erro ao excluir curso.';
          this.notify.emit({ kind: 'danger', message: detail });
        },
      });
  }
}
