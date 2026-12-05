import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { renderMarkdownWithKatex } from '../../../question-studio/markdown-latex.util';
import {
  CoordinatorCourse,
  DisciplineExamGroup,
  ExamReviewStatus,
  SubmittedExam,
} from '../../coordinator.models';

type StatusFilter = 'all' | ExamReviewStatus;

@Component({
  selector: 'app-exam-review-tab',
  templateUrl: './exam-review-tab.html',
  styleUrl: './exam-review-tab.css',
})
export class ExamReviewTab {
  private readonly sanitizer = inject(DomSanitizer);

  readonly course = input<CoordinatorCourse | null>(null);
  readonly notify = output<{
    readonly kind: 'success' | 'info' | 'danger';
    readonly message: string;
  }>();

  protected readonly allGroups = signal<readonly DisciplineExamGroup[]>([]);
  protected readonly searchQuery = signal('');
  protected readonly statusFilter = signal<StatusFilter>('all');

  protected readonly courseGroups = computed(() => {
    const courseId = this.course()?.id;
    if (courseId == null) {
      return [];
    }
    return this.allGroups().filter((group) => group.courseId === courseId);
  });

  protected readonly expandedGroupIds = linkedSignal<ReadonlySet<string>>(() => {
    const firstId = this.courseGroups()[0]?.id;
    return firstId ? new Set([firstId]) : new Set<string>();
  });

  protected readonly selectedExamId = linkedSignal<string>(
    () => this.courseGroups()[0]?.exams[0]?.id ?? '',
  );

  protected readonly reviewComment = signal('');
  protected readonly reviewBanner = signal<{
    readonly kind: 'success' | 'error';
    readonly text: string;
  } | null>(null);

  protected readonly statusPills: readonly { readonly value: StatusFilter; readonly label: string }[] = [
    { value: 'all', label: 'Todas' },
    { value: 'pending', label: 'Aguardando Revisão' },
    { value: 'approved', label: 'Aprovadas' },
    { value: 'rejected', label: 'Rejeitadas' },
  ];

  protected readonly pendingCount = computed(() =>
    this.courseGroups().reduce(
      (sum, group) => sum + group.exams.filter((exam) => exam.status === 'pending').length,
      0,
    ),
  );

  protected readonly filteredGroups = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const status = this.statusFilter();

    return this.courseGroups()
      .map((group) => {
        const groupMatches =
          !query ||
          `${group.name} ${group.professorHandle} ${group.shift}`.toLowerCase().includes(query);

        const matchingExams = group.exams.filter((exam) => {
          const examMatchesQuery =
            groupMatches ||
            `${exam.title} ${exam.cohort} ${exam.prCode}`.toLowerCase().includes(query);
          const examMatchesStatus = status === 'all' || exam.status === status;
          return examMatchesQuery && examMatchesStatus;
        });

        return {
          ...group,
          exams: matchingExams,
          pendingInGroup: group.exams.filter((exam) => exam.status === 'pending').length,
        };
      })
      .filter((group) => group.exams.length > 0);
  });

  protected readonly selectedExam = computed<SubmittedExam | null>(() => {
    const id = this.selectedExamId();
    for (const group of this.courseGroups()) {
      const found = group.exams.find((exam) => exam.id === id);
      if (found) {
        return found;
      }
    }
    return this.courseGroups()[0]?.exams[0] ?? null;
  });

  protected onSearchInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.searchQuery.set(target.value);
    }
  }

  protected onCommentInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLTextAreaElement) {
      this.reviewComment.set(target.value);
    }
  }

  protected toggleGroup(groupId: string): void {
    this.expandedGroupIds.update((set) => {
      const next = new Set(set);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  }

  protected isGroupExpanded(groupId: string): boolean {
    return this.expandedGroupIds().has(groupId);
  }

  protected selectExam(examId: string): void {
    this.selectedExamId.set(examId);
    this.reviewBanner.set(null);
    this.reviewComment.set('');
  }

  protected statusLabel(status: ExamReviewStatus): string {
    switch (status) {
      case 'pending':
        return 'Aguardando Revisão';
      case 'approved':
        return 'Aprovada';
      case 'rejected':
        return 'Rejeitada';
    }
  }

  protected renderMath(source: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(renderMarkdownWithKatex(source));
  }

  protected onApproveExam(): void {
    const exam = this.selectedExam();
    if (!exam) {
      return;
    }

    const comment = this.reviewComment().trim();
    this.updateExamStatus(
      exam.id,
      'approved',
      comment || 'Prova aprovada pela coordenação e liberada para impressão.',
    );
    const message = `Prova aprovada! "${exam.fullTitle}" está bloqueada para impressão.`;
    this.reviewBanner.set({ kind: 'success', text: message });
    this.notify.emit({ kind: 'success', message });
  }

  protected onRejectExam(): void {
    const exam = this.selectedExam();
    if (!exam) {
      return;
    }

    const comment = this.reviewComment().trim();
    if (!comment) {
      this.reviewBanner.set({
        kind: 'error',
        text: 'Informe um comentário com as orientações de revisão antes de solicitar alterações ou rejeitar.',
      });
      return;
    }

    this.updateExamStatus(exam.id, 'rejected', comment);
    const message = `Revisão solicitada. O feedback foi enviado para ${exam.professorHandle}.`;
    this.reviewBanner.set({ kind: 'error', text: message });
    this.notify.emit({ kind: 'info', message });
  }

  private updateExamStatus(examId: string, status: ExamReviewStatus, feedback: string): void {
    this.allGroups.update((groups) =>
      groups.map((group) => ({
        ...group,
        exams: group.exams.map((exam) =>
          exam.id === examId ? { ...exam, status, lastFeedback: feedback } : exam,
        ),
      })),
    );
  }
}
