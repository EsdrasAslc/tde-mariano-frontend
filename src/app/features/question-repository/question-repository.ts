import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { Footer } from '../../components/footer/footer';
import { Header } from '../../components/header/header';
import {
  DirectoryBreadcrumbItem,
  DirectoryRowView,
  RepositoryFeedTab,
  RepositoryQuestionItem,
  RepositorySortOption,
} from './question-repository.models';
import { QuestionRepositoryStore } from './question-repository.store';

@Component({
  selector: 'app-question-repository',
  imports: [Header, Footer, RouterLink],
  templateUrl: './question-repository.html',
  styleUrl: './question-repository.css',
})
export class QuestionRepository {
  private readonly store = inject(QuestionRepositoryStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly semesters = ['2026.2', '2026.1', '2025.2'] as const;
  protected readonly selectedSemester = signal<string>('2026.2');
  protected readonly filterQuery = signal('');
  protected readonly activeFeedTab = signal<RepositoryFeedTab>('pending');
  protected readonly sortBy = signal<RepositorySortOption>('latest');

  protected readonly createFolderOpen = signal(false);
  protected readonly newFolderName = signal('');

  private readonly pathState = toSignal(
    this.route.queryParamMap.pipe(
      map((params) => ({
        courseId: params.get('course'),
        subjectId: params.get('subject'),
        subtopicId: params.get('subtopic'),
      })),
    ),
    {
      initialValue: {
        courseId: this.route.snapshot.queryParamMap.get('course'),
        subjectId: this.route.snapshot.queryParamMap.get('subject'),
        subtopicId: this.route.snapshot.queryParamMap.get('subtopic'),
      },
    },
  );

  protected readonly currentCourse = computed(() => {
    const id = this.pathState().courseId;
    return id ? (this.store.courses().find((c) => c.id === id) ?? null) : null;
  });

  protected readonly currentSubject = computed(() => {
    const id = this.pathState().subjectId;
    return id ? (this.store.subjects().find((s) => s.id === id) ?? null) : null;
  });

  protected readonly currentSubtopic = computed(() => {
    const id = this.pathState().subtopicId;
    return id ? (this.store.subtopics().find((st) => st.id === id) ?? null) : null;
  });

  protected readonly currentLevel = computed<'root' | 'course' | 'subject' | 'subtopic'>(() => {
    if (this.currentSubtopic()) return 'subtopic';
    if (this.currentSubject()) return 'subject';
    if (this.currentCourse()) return 'course';
    return 'root';
  });

  protected readonly breadcrumbs = computed<readonly DirectoryBreadcrumbItem[]>(() => {
    const items: DirectoryBreadcrumbItem[] = [{ label: 'banco-de-questoes', level: 'root' }];
    const course = this.currentCourse();
    const subject = this.currentSubject();
    const subtopic = this.currentSubtopic();

    if (course) {
      items.push({ label: course.slug, level: 'course', id: course.id });
    }
    if (subject) {
      items.push({ label: subject.slug, level: 'subject', id: subject.id });
    }
    if (subtopic) {
      items.push({ label: subtopic.slug, level: 'subtopic', id: subtopic.id });
    }
    return items;
  });

  protected readonly directoryRows = computed<readonly DirectoryRowView[]>(() => {
    const level = this.currentLevel();
    const questions = this.store.questions();
    const query = this.filterQuery().trim().toLowerCase();

    let rows: DirectoryRowView[] = [];

    if (level === 'root') {
      rows = this.store.courses().map((course) => {
        const scoped = questions.filter((q) => q.courseId === course.id);
        const latest = scoped[0] ?? null;
        return {
          id: course.id,
          slug: `${course.slug}/`,
          name: course.name,
          code: course.code,
          level: 'course',
          latestQuestionId: latest?.id ?? null,
          latestQuestionLabel: latest ? `${latest.uid} ${latest.title}` : 'Nenhuma questão ainda',
          pendingCount: scoped.filter((q) => q.status !== 'approved').length,
          approvedCount: scoped.filter((q) => q.status === 'approved').length,
          updatedLabel: course.updatedLabel,
        };
      });
    } else if (level === 'course') {
      const courseId = this.currentCourse()!.id;
      rows = this.store
        .subjects()
        .filter((s) => s.courseId === courseId)
        .map((subject) => {
          const scoped = questions.filter((q) => q.subjectId === subject.id);
          const latest = scoped[0] ?? null;
          return {
            id: subject.id,
            slug: `${subject.slug}/`,
            name: subject.name,
            code: subject.code,
            level: 'subject',
            latestQuestionId: latest?.id ?? null,
            latestQuestionLabel: latest ? `${latest.uid} ${latest.title}` : 'Nenhuma questão ainda',
            pendingCount: scoped.filter((q) => q.status !== 'approved').length,
            approvedCount: scoped.filter((q) => q.status === 'approved').length,
            updatedLabel: subject.updatedLabel,
          };
        });
    } else if (level === 'subject') {
      const subjectId = this.currentSubject()!.id;
      rows = this.store
        .subtopics()
        .filter((st) => st.subjectId === subjectId)
        .map((subtopic) => {
          const scoped = questions.filter((q) => q.subtopicId === subtopic.id);
          const latest = scoped[0] ?? null;
          return {
            id: subtopic.id,
            slug: `${subtopic.slug}/`,
            name: subtopic.name,
            level: 'subtopic',
            latestQuestionId: latest?.id ?? null,
            latestQuestionLabel: latest ? `${latest.uid} ${latest.title}` : 'Pasta vazia',
            pendingCount: scoped.filter((q) => q.status !== 'approved').length,
            approvedCount: scoped.filter((q) => q.status === 'approved').length,
            updatedLabel: subtopic.updatedLabel,
          };
        });
    }

    if (!query) {
      return rows;
    }

    return rows.filter(
      (r) =>
        r.slug.toLowerCase().includes(query) ||
        r.name.toLowerCase().includes(query) ||
        (r.code?.toLowerCase().includes(query) ?? false),
    );
  });

  protected readonly scopedQuestions = computed<readonly RepositoryQuestionItem[]>(() => {
    const { courseId, subjectId, subtopicId } = this.pathState();
    let list = this.store.questions();

    if (courseId) {
      list = list.filter((q) => q.courseId === courseId);
    }
    if (subjectId) {
      list = list.filter((q) => q.subjectId === subjectId);
    }
    if (subtopicId) {
      list = list.filter((q) => q.subtopicId === subtopicId);
    }

    const query = this.filterQuery().trim().toLowerCase();
    if (query) {
      list = list.filter(
        (q) =>
          q.title.toLowerCase().includes(query) ||
          q.uid.toLowerCase().includes(query) ||
          q.authorHandle.toLowerCase().includes(query),
      );
    }

    return list;
  });

  protected readonly pendingQuestions = computed(() =>
    this.scopedQuestions().filter((q) => q.status !== 'approved'),
  );

  protected readonly approvedQuestions = computed(() =>
    this.scopedQuestions().filter((q) => q.status === 'approved'),
  );

  protected readonly displayedFeedQuestions = computed<readonly RepositoryQuestionItem[]>(() => {
    const base =
      this.activeFeedTab() === 'pending' ? this.pendingQuestions() : this.approvedQuestions();
    const sort = this.sortBy();

    return [...base].sort((a, b) => {
      if (sort === 'most-voted') {
        return b.upvotes - a.upvotes;
      }
      if (sort === 'most-commented') {
        return b.comments.length - a.comments.length;
      }
      return b.id - a.id;
    });
  });

  protected readonly currentQueryParams = computed(() => {
    const { courseId, subjectId, subtopicId } = this.pathState();
    const params: Record<string, string> = {};
    if (courseId) params['course'] = courseId;
    if (subjectId) params['subject'] = subjectId;
    if (subtopicId) params['subtopic'] = subtopicId;
    return params;
  });

  protected navigateToBreadcrumb(item: DirectoryBreadcrumbItem): void {
    const { courseId, subjectId } = this.pathState();
    if (item.level === 'root') {
      void this.router.navigate(['/question-repository']);
      return;
    }
    if (item.level === 'course' && item.id) {
      void this.router.navigate(['/question-repository'], {
        queryParams: { course: item.id },
      });
      return;
    }
    if (item.level === 'subject' && item.id) {
      void this.router.navigate(['/question-repository'], {
        queryParams: { course: courseId, subject: item.id },
      });
      return;
    }
    if (item.level === 'subtopic' && item.id) {
      void this.router.navigate(['/question-repository'], {
        queryParams: { course: courseId, subject: subjectId, subtopic: item.id },
      });
    }
  }

  protected navigateUp(): void {
    const level = this.currentLevel();
    const { courseId, subjectId } = this.pathState();
    if (level === 'subtopic') {
      void this.router.navigate(['/question-repository'], {
        queryParams: { course: courseId, subject: subjectId },
      });
    } else if (level === 'subject') {
      void this.router.navigate(['/question-repository'], {
        queryParams: { course: courseId },
      });
    } else if (level === 'course') {
      void this.router.navigate(['/question-repository']);
    }
  }

  protected openDirectory(row: DirectoryRowView): void {
    const { courseId, subjectId } = this.pathState();
    if (row.level === 'course') {
      void this.router.navigate(['/question-repository'], {
        queryParams: { course: row.id },
      });
    } else if (row.level === 'subject') {
      void this.router.navigate(['/question-repository'], {
        queryParams: { course: courseId, subject: row.id },
      });
    } else if (row.level === 'subtopic') {
      void this.router.navigate(['/question-repository'], {
        queryParams: { course: courseId, subject: subjectId, subtopic: row.id },
      });
    }
  }

  protected openQuestion(questionId: number): void {
    void this.router.navigate(['/question-repository/question', questionId], {
      queryParams: this.currentQueryParams(),
    });
  }

  protected onFilterInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.filterQuery.set(target.value);
    }
  }

  protected onSemesterChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.selectedSemester.set(target.value);
    }
  }

  protected onSortChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.sortBy.set(target.value as RepositorySortOption);
    }
  }

  protected onHeaderSearch(term: string): void {
    this.filterQuery.set(term);
  }

  protected toggleUpvote(questionId: number, event: Event): void {
    event.stopPropagation();
    this.store.toggleUpvote(questionId);
  }

  protected toggleCreateFolder(): void {
    this.createFolderOpen.update((open) => !open);
    this.newFolderName.set('');
  }

  protected onNewFolderInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.newFolderName.set(target.value);
    }
  }

  protected submitNewFolder(event: Event): void {
    event.preventDefault();
    const subject = this.currentSubject();
    if (!subject) {
      return;
    }
    const created = this.store.createSubtopicFolder(subject.id, this.newFolderName());
    if (created) {
      this.newFolderName.set('');
      this.createFolderOpen.set(false);
    }
  }

  protected getSubjectCode(subjectId: string): string {
    return this.store.subjects().find((s) => s.id === subjectId)?.code ?? 'DISC';
  }

  protected difficultyLabel(difficulty: RepositoryQuestionItem['difficulty']): string {
    switch (difficulty) {
      case 'easy':
        return 'Fácil';
      case 'medium':
        return 'Média';
      case 'hard':
        return 'Difícil';
      case 'challenging':
        return 'Desafiadora';
    }
  }

  protected formatLabel(format: RepositoryQuestionItem['format']): string {
    switch (format) {
      case 'single-choice':
        return 'Múltipla Escolha';
      case 'multi-select':
        return 'Múltipla Seleção';
      case 'free-proof':
        return 'Discursiva';
      case 'numerical':
        return 'Numérica';
    }
  }

  protected statusLabel(status: RepositoryQuestionItem['status']): string {
    switch (status) {
      case 'approved':
        return 'Aprovada';
      case 'await_revision':
        return 'Aguardando Revisão';
      case 'revision_requested':
        return 'Revisão Solicitada';
    }
  }
}
