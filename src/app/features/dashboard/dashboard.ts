import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { Footer } from '../../components/footer/footer';
import { Header } from '../../components/header/header';
import {
  QuestionListItem,
  QuestionStatus,
  QuestionSummary,
} from '../../components/question-list-item/question-list-item';
import { GoalsSummaryResponse } from '../../core/goals/goals.models';
import { GoalsService } from '../../core/goals/goals.service';
import { NotificationsService } from '../../core/notifications/notifications.service';
import { DailyContributionBanner } from './components/daily-contribution-banner/daily-contribution-banner';
import {
  FeedFilterBar,
  FeedFilterTab,
  FeedSortOption,
} from './components/feed-filter-bar/feed-filter-bar';
import { FeedPagination } from './components/feed-pagination/feed-pagination';
import { MetricsSummary } from './components/metrics-summary/metrics-summary';
import { catchError, forkJoin, of } from 'rxjs';
import {
  DashboardDeadlineDTO,
  DashboardExamSummaryDTO,
  DashboardQuestionDTO,
  DashboardService,
} from './dashboard.service';

@Component({
  selector: 'app-dashboard',
  imports: [
    Header,
    Footer,
    DailyContributionBanner,
    MetricsSummary,
    FeedFilterBar,
    QuestionListItem,
    FeedPagination,
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private readonly goalsService = inject(GoalsService);
  private readonly dashboardService = inject(DashboardService);
  private readonly notificationsService = inject(NotificationsService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);

  protected readonly goalsSummary = signal<GoalsSummaryResponse | null>(null);
  protected readonly goalsLoadFailed = signal(false);

  protected readonly dailyMissionText = computed(() => {
    const summary = this.goalsSummary();
    if (summary?.dailyGoal) {
      return summary.dailyGoal.missionText;
    }
    if (this.goalsLoadFailed()) {
      return 'Acompanhe suas missões diárias no painel de metas';
    }
    return 'Carregando meta diária...';
  });

  protected readonly dailyStreakDays = computed(() => this.goalsSummary()?.streak.currentDays ?? 0);
  protected readonly dailyCompleted = computed(
    () => this.goalsSummary()?.streak.completedToday ?? false,
  );

  protected readonly questions = signal<readonly QuestionSummary[]>([]);
  protected readonly activeDeadlines = signal<readonly DashboardDeadlineDTO[]>([]);
  protected readonly myExams = signal<readonly DashboardExamSummaryDTO[]>([]);
  protected readonly notifications = this.notificationsService.notifications;
  protected readonly openQueueCount = computed(
    () => this.questions().filter((q) => q.status !== 'approved').length,
  );

  protected readonly draftCount = signal(0);

  protected readonly approvedCount = computed(
    () => this.questions().filter((q) => q.status === 'approved').length,
  );

  protected readonly needsRevisionCount = computed(
    () => this.questions().filter((q) => q.status === 'needs-review').length,
  );

  protected readonly rejectedCount = computed(
    () => this.questions().filter((q) => q.status === 'revision-req').length,
  );
  protected readonly searchQuery = signal('');
  protected readonly activeFilter = signal<FeedFilterTab>('all');
  protected readonly sortBy = signal<FeedSortOption>('newest');
  protected readonly selectedDepartment = signal('all');
  protected readonly currentPage = signal(1);

  ngOnInit(): void {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const filter = params.get('filter');
      if (filter === 'all' || filter === 'needs-review' || filter === 'coordinator-queue') {
        this.activeFilter.set(filter);
        this.currentPage.set(1);
      }
    });

    if (isPlatformBrowser(this.platformId)) {
      this.goalsService
        .getMyGoals()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (summary) => {
            this.goalsSummary.set(summary);
          },
          error: () => {
            this.goalsLoadFailed.set(true);
          },
        });

      forkJoin({
        questions: this.dashboardService.getQuestions().pipe(catchError(() => of([]))),
        subjects: this.dashboardService.getSubjects().pipe(catchError(() => of([]))),
        deadlines: this.dashboardService.getActiveDeadlines().pipe(catchError(() => of([]))),
        myExams: this.dashboardService.getMyExams().pipe(catchError(() => of([]))),
      })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(({ questions, subjects, deadlines, myExams }) => {
          const subjectMap = new Map(subjects.map((s) => [s.id, s.name]));
          const mapped = questions
            .filter((q) => q.questionStatus !== 'DRAFT')
            .map((q) => this.mapQuestion(q, subjectMap));
          this.questions.set(mapped);
          this.draftCount.set(questions.filter((q) => q.questionStatus === 'DRAFT').length);
          this.activeDeadlines.set(deadlines);
          this.myExams.set(myExams);
        });

      this.notificationsService
        .loadNotifications(false)
        .pipe(
          takeUntilDestroyed(this.destroyRef),
          catchError(() => of([])),
        )
        .subscribe();
    }
  }
  protected readonly departments = computed(() =>
    Array.from(new Set(this.questions().map((item) => item.department))),
  );

  protected readonly filteredQuestions = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const filter = this.activeFilter();
    const dept = this.selectedDepartment();
    const sort = this.sortBy();

    const list = this.questions().filter((item) => {
      if (filter === 'needs-review' && item.status !== 'needs-review') {
        return false;
      }
      if (filter === 'coordinator-queue' && item.status === 'approved') {
        return false;
      }
      if (dept !== 'all' && item.department !== dept) {
        return false;
      }
      if (query) {
        const haystack =
          `${item.code} ${item.title} ${item.subject} ${item.authorHandle}`.toLowerCase();
        return haystack.includes(query);
      }
      return true;
    });

    if (sort === 'most-upvoted') {
      return [...list].sort((a, b) => b.upvotes - a.upvotes);
    }
    if (sort === 'most-discussed') {
      return [...list].sort((a, b) => b.comments - a.comments);
    }
    return list;
  });

  protected onSearchChange(query: string): void {
    this.searchQuery.set(query);
    this.currentPage.set(1);
  }

  protected onUpvote(questionId: string): void {
    this.questions.update((items) =>
      items.map((item) => {
        if (item.id !== questionId) {
          return item;
        }
        const upvoted = !item.upvoted;
        return {
          ...item,
          upvoted,
          upvotes: item.upvotes + (upvoted ? 1 : -1),
        };
      }),
    );
  }

  private mapQuestion(dto: DashboardQuestionDTO, subjectMap: Map<number, string>): QuestionSummary {
    const subjectName = subjectMap.get(dto.subjectId) ?? `Disciplina #${dto.subjectId}`;
    const status: QuestionStatus =
      dto.questionStatus === 'APPROVED'
        ? 'approved'
        : dto.questionStatus === 'REJECT'
          ? 'revision-req'
          : 'needs-review';

    const difficulty =
      dto.questionDifficulty === 'EASY'
        ? 'Fácil'
        : dto.questionDifficulty === 'HARD'
          ? 'Difícil'
          : 'Média';

    return {
      id: String(dto.id),
      code: `#Q-${dto.id}`,
      title: dto.enunciation,
      authorHandle: dto.authorName || 'Docente',
      openedAgo: 'No banco de questões',
      subject: subjectName,
      department: subjectName,
      difficulty,
      upvotes: 0,
      comments: 0,
      status,
    };
  }
}
