import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { renderMarkdownWithKatex } from '../../../question-studio/markdown-latex.util';
import {
  CoordinatorCourse,
  CoordinatorExamReviewResponse,
  DisciplineExamGroup,
  ExamQuestionAttachment,
  ExamReviewStatus,
  SubmittedExam,
} from '../../coordinator.models';
import { CoordinatorService } from '../../coordinator.service';

type StatusFilter = 'all' | ExamReviewStatus;

@Component({
  selector: 'app-exam-review-tab',
  templateUrl: './exam-review-tab.html',
  styleUrl: './exam-review-tab.css',
})
export class ExamReviewTab {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly coordinatorService = inject(CoordinatorService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly route = inject(ActivatedRoute);

  readonly course = input<CoordinatorCourse | null>(null);
  readonly notify = output<{
    readonly kind: 'success' | 'info' | 'danger';
    readonly message: string;
  }>();

  protected readonly allGroups = signal<readonly DisciplineExamGroup[]>([]);
  protected readonly isLoading = signal(false);
  protected readonly isSubmitting = signal(false);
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

  constructor() {
    effect(() => {
      const currentCourse = this.course();
      if (!isPlatformBrowser(this.platformId) || !currentCourse) {
        return;
      }
      this.loadCourseExams(currentCourse.id);
    });
  }

  private loadCourseExams(courseId: number): void {
    this.isLoading.set(true);
    this.reviewBanner.set(null);

    this.coordinatorService.getCourseSubmittedExams(courseId).subscribe({
      next: (items) => {
        const groups = this.groupExamsBySubject(items);
        this.allGroups.set(groups);

        const requestedExamId = Number(this.route.snapshot.queryParamMap.get('examId'));
        if (Number.isFinite(requestedExamId) && requestedExamId > 0) {
          const targetId = `exam-${requestedExamId}`;
          const targetGroup = groups.find((g) => g.exams.some((e) => e.id === targetId));
          if (targetGroup) {
            this.selectedExamId.set(targetId);
            this.expandedGroupIds.update((set) => {
              const next = new Set(set);
              next.add(targetGroup.id);
              return next;
            });
          }
        } else if (groups.length > 0 && this.expandedGroupIds().size === 0) {
          this.expandedGroupIds.set(new Set([groups[0].id]));
        }

        this.isLoading.set(false);
      },
      error: () => {
        this.allGroups.set([]);
        this.isLoading.set(false);
        this.notify.emit({
          kind: 'danger',
          message: 'Não foi possível carregar as provas enviadas deste curso.',
        });
      },
    });
  }

  private groupExamsBySubject(
    responses: readonly CoordinatorExamReviewResponse[],
  ): readonly DisciplineExamGroup[] {
    const bySubject = new Map<number, { meta: CoordinatorExamReviewResponse; exams: SubmittedExam[] }>();

    for (const res of responses) {
      const mappedExam = this.mapResponseToSubmittedExam(res);
      const existing = bySubject.get(res.subjectId);
      if (existing) {
        existing.exams.push(mappedExam);
      } else {
        bySubject.set(res.subjectId, { meta: res, exams: [mappedExam] });
      }
    }

    return Array.from(bySubject.values()).map(({ meta, exams }) => ({
      id: `subj-${meta.subjectId}`,
      courseId: meta.courseId,
      name: meta.subjectName,
      professorHandle: meta.professorHandle,
      shift: meta.subjectShift === 'VESPERTINO' ? 'Vespertino' : 'Noturno',
      exams,
    }));
  }

  private mapResponseToSubmittedExam(res: CoordinatorExamReviewResponse): SubmittedExam {
    const maxScoreNum = Number(res.maxScore) || 100;
    return {
      id: `exam-${res.id}`,
      examId: res.id,
      prCode: `PROVA-#${res.id}`,
      title: `${res.examType} — ${res.cohort}`,
      fullTitle: `${res.subjectName} • ${res.examType} (${res.cohort})`,
      cohort: res.cohort,
      submittedAgo: this.formatRelativeTime(res.updatedAt),
      status: res.status,
      totalPoints: `${maxScoreNum.toFixed(1)} pts`,
      shift: res.shift,
      professorName: res.professorName,
      professorHandle: res.professorHandle,
      lastFeedback: res.reviewFeedback ?? undefined,
      revisionCount: res.revisionCount ?? 0,
      deadlineId: res.deadlineId ?? null,
      deadlineTitle: res.deadlineTitle ?? null,
      deadlineDueAt: res.deadlineDueAt ? this.formatDeadlineDate(res.deadlineDueAt) : null,
      submittedLate: Boolean(res.submittedLate),
      questions: (res.questions ?? []).map((q) => ({
        code: q.code,
        topic: q.topic,
        format: q.format,
        points: `${(Number(q.points) || 0).toFixed(1)} pts`,
        statement: q.statement,
        attachments: q.attachments ?? [],
        alternatives: q.alternatives ?? [],
      })),
    };
  }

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

  private formatDeadlineDate(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
      return '';
    }
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  protected renderMath(
    source: string,
    attachments: readonly ExamQuestionAttachment[] = [],
  ): SafeHtml {
    const refs = attachments.map((att) => ({
      id: att.clientId,
      name: att.fileName,
      caption: att.caption,
      previewUrl: att.url,
      remoteUrl: att.url,
    }));
    return this.sanitizer.bypassSecurityTrustHtml(renderMarkdownWithKatex(source, refs));
  }

  protected getStandaloneAttachments(
    statement: string,
    attachments: readonly ExamQuestionAttachment[],
  ): readonly ExamQuestionAttachment[] {
    return attachments.filter((att) => !statement.includes(`attachment:${att.clientId}`));
  }

  protected onApproveExam(): void {
    const exam = this.selectedExam();
    if (!exam || this.isSubmitting()) {
      return;
    }

    const comment = this.reviewComment().trim();
    this.isSubmitting.set(true);

    this.coordinatorService
      .reviewSubmittedExam(exam.examId, {
        status: 'APPROVED',
        feedback: comment || 'Prova aprovada pela coordenação e liberada para impressão.',
      })
      .subscribe({
        next: (updated) => {
          this.replaceExamFromServer(updated);
          this.isSubmitting.set(false);
          this.reviewComment.set('');
          const message = `Prova aprovada! "${exam.fullTitle}" está liberada para impressão.`;
          this.reviewBanner.set({ kind: 'success', text: message });
          this.notify.emit({ kind: 'success', message });
        },
        error: () => {
          this.isSubmitting.set(false);
          this.reviewBanner.set({
            kind: 'error',
            text: 'Não foi possível aprovar a prova no servidor. Tente novamente.',
          });
        },
      });
  }

  protected onRejectExam(): void {
    const exam = this.selectedExam();
    if (!exam || this.isSubmitting()) {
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

    this.isSubmitting.set(true);

    this.coordinatorService
      .reviewSubmittedExam(exam.examId, {
        status: 'REJECTED',
        feedback: comment,
      })
      .subscribe({
        next: (updated) => {
          this.replaceExamFromServer(updated);
          this.isSubmitting.set(false);
          this.reviewComment.set('');
          const message = `Revisão solicitada. O feedback foi enviado para ${exam.professorHandle}.`;
          this.reviewBanner.set({ kind: 'error', text: message });
          this.notify.emit({ kind: 'info', message });
        },
        error: () => {
          this.isSubmitting.set(false);
          this.reviewBanner.set({
            kind: 'error',
            text: 'Não foi possível registrar a solicitação de ajuste no servidor.',
          });
        },
      });
  }

  private replaceExamFromServer(updated: CoordinatorExamReviewResponse): void {
    const mapped = this.mapResponseToSubmittedExam(updated);
    this.allGroups.update((groups) =>
      groups.map((group) => ({
        ...group,
        exams: group.exams.map((exam) => (exam.id === mapped.id ? mapped : exam)),
      })),
    );
  }

  private formatRelativeTime(isoDate: string | null): string {
    if (!isoDate) {
      return 'recentemente';
    }
    const diffMs = Math.max(0, Date.now() - new Date(isoDate).getTime());
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'agora mesmo';
    if (mins < 60) return `há ${mins} min`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `há ${hours}h`;
    const days = Math.floor(hours / 24);
    return `há ${days}d`;
  }
}
