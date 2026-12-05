import { isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { Footer } from '../../components/footer/footer';
import { Header } from '../../components/header/header';
import {
  QuestionListItem,
  QuestionSummary,
} from '../../components/question-list-item/question-list-item';
import { GoalsSummaryResponse } from '../../core/goals/goals.models';
import { GoalsService } from '../../core/goals/goals.service';
import { DailyContributionBanner } from './components/daily-contribution-banner/daily-contribution-banner';
import {
  FeedFilterBar,
  FeedFilterTab,
  FeedSortOption,
} from './components/feed-filter-bar/feed-filter-bar';
import { FeedPagination } from './components/feed-pagination/feed-pagination';
import { MetricsSummary } from './components/metrics-summary/metrics-summary';

const INITIAL_QUESTIONS: readonly QuestionSummary[] = [
  {
    id: 'q-1042',
    code: '#Q-1042',
    title: 'Avaliação da integral imprópria ∫₀^∞ (ln(x) / (1 + x²)) dx via teorema dos resíduos',
    authorHandle: '@prof_silva',
    openedAgo: 'há 3 horas',
    subject: 'Cálculo II',
    department: 'Matemática',
    difficulty: 'Difícil',
    upvotes: 14,
    comments: 5,
    status: 'needs-review',
  },
  {
    id: 'q-1039',
    code: '#Q-1039',
    title: 'Derivação da eficiência térmica termodinâmica em ciclo Brayton modificado com regenerador',
    authorHandle: '@dr_carnot',
    openedAgo: 'há 5 horas',
    subject: 'Termodinâmica',
    department: 'Física',
    difficulty: 'Média',
    upvotes: 22,
    comments: 8,
    status: 'approved',
  },
  {
    id: 'q-1035',
    code: '#Q-1035',
    title: 'Análise de complexidade média do Quickselect aleatorizado com particionamento mediana de três',
    authorHandle: '@prof_dijkstra',
    openedAgo: 'há 7 horas',
    subject: 'Algoritmos e Dados',
    department: 'Computação',
    difficulty: 'Difícil',
    upvotes: 31,
    comments: 12,
    status: 'revision-req',
  },
  {
    id: 'q-1028',
    code: '#Q-1028',
    title: 'Cálculo do momento de dipolo elétrico em uma distribuição discreta arbitrária de cargas',
    authorHandle: '@dr_faraday',
    openedAgo: 'há 11 horas',
    subject: 'Eletromagnetismo',
    department: 'Física',
    difficulty: 'Fácil',
    upvotes: 9,
    comments: 2,
    status: 'approved',
  },
  {
    id: 'q-1014',
    code: '#Q-1014',
    title: 'Demonstração do teorema de Cayley-Hamilton aplicado a matrizes nilpotentes 3×3 não diagonalizáveis',
    authorHandle: '@prof_galois',
    openedAgo: 'há 1 dia',
    subject: 'Álgebra Linear',
    department: 'Matemática',
    difficulty: 'Média',
    upvotes: 18,
    comments: 4,
    status: 'approved',
  },
];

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

  protected readonly questions = signal<readonly QuestionSummary[]>(INITIAL_QUESTIONS);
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
}

