import { isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import {
  CalendarMonthResponse,
  GoalActionType,
  GoalItemResponse,
  GoalsSummaryResponse,
  LeaderboardEntryResponse,
  MilestoneResponse,
} from '../../../../core/goals/goals.models';
import { GoalsService } from '../../../../core/goals/goals.service';
import {
  AchievementBadge,
  BadgeFilter,
  CalendarDayCell,
  CalendarMonthData,
  LeaderboardEntry,
  QuestItem,
} from './streak-section.models';

@Component({
  selector: 'app-streak-section',
  imports: [RouterLink],
  templateUrl: './streak-section.html',
  styleUrl: './streak-section.css',
})
export class StreakSection implements OnInit {
  private readonly goalsService = inject(GoalsService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  private readonly now = new Date();
  private readonly currentYear = this.now.getFullYear();
  private readonly currentMonthNumber = this.now.getMonth() + 1;

  protected readonly badgeFilter = signal<BadgeFilter>('all');
  protected readonly selectedYear = signal(this.currentYear);
  protected readonly selectedMonth = signal(this.currentMonthNumber);

  protected readonly summary = signal<GoalsSummaryResponse | null>(null);
  protected readonly calendarResponse = signal<CalendarMonthResponse | null>(null);
  protected readonly leaderboardResponse = signal<readonly LeaderboardEntryResponse[]>([]);
  protected readonly isLoading = signal(false);
  protected readonly isCalendarLoading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;

  protected readonly semesterLabel = computed(() => {
    const half = this.currentMonthNumber <= 6 ? 1 : 2;
    return `Semestre ${this.currentYear}.${half} Ativo`;
  });

  protected readonly resetCountdownLabel = computed(() => {
    const now = new Date();
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    const diffMinutes = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 60000));
    const hours = Math.floor(diffMinutes / 60);
    const minutes = diffMinutes % 60;
    return `Reinicia em ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m`;
  });

  protected readonly currentStreakDays = computed(() => this.summary()?.streak.currentDays ?? 0);

  protected readonly currentStreakTitle = computed(() => {
    const days = this.currentStreakDays();
    if (days <= 0) {
      return 'Comece sua sequência hoje!';
    }
    return days === 1 ? '1 Dia de Sequência!' : `${days} Dias de Sequência!`;
  });

  protected readonly currentStreakCaption = computed(() => {
    const streak = this.summary()?.streak;
    if (!streak) {
      return 'Carregando dados da sua sequência...';
    }
    if (streak.completedToday) {
      return 'Meta de hoje garantida! Volte amanhã para continuar crescendo.';
    }
    if (streak.currentDays > 0) {
      return 'Você está em chamas! Conclua 1 missão hoje para estender sua sequência.';
    }
    return 'Conclua uma missão diária hoje para iniciar sua sequência.';
  });

  protected readonly longestStreakTitle = computed(() => {
    const days = this.summary()?.streak.longestDays ?? 0;
    if (days <= 0) {
      return 'Sem recorde ainda';
    }
    return days === 1 ? 'Recorde de 1 Dia' : `Recorde de ${days} Dias`;
  });

  protected readonly longestStreakPeriod = computed(() => {
    const streak = this.summary()?.streak;
    if (!streak || streak.longestDays <= 0 || !streak.longestStreakEndDate) {
      return 'Conclua sua primeira meta diária';
    }
    const start = streak.longestStreakStartDate
      ? this.formatDateBr(streak.longestStreakStartDate)
      : this.formatDateBr(streak.longestStreakEndDate);
    const end = this.formatDateBr(streak.longestStreakEndDate);
    return start === end ? end : `${start} – ${end}`;
  });

  protected readonly weeklyActionsTitle = computed(() => {
    const count = this.summary()?.streak.weeklyActionsCount ?? 0;
    return count === 1 ? '1 Ação' : `${count} Ações`;
  });

  protected readonly dailyQuests = computed<readonly QuestItem[]>(() => {
    const data = this.summary();
    if (!data) {
      return [];
    }
    const items = data.dailyGoals?.length ? data.dailyGoals : data.dailyGoal ? [data.dailyGoal] : [];
    return items.map((item) => this.mapGoalToQuest(item));
  });

  protected readonly weeklyQuests = computed<readonly QuestItem[]>(() => {
    const items = this.summary()?.weeklyGoals ?? [];
    return items.map((item) => this.mapGoalToQuest(item));
  });

  protected readonly canGoPrevMonth = computed(() => this.selectedYear() > 2024);

  protected readonly canGoNextMonth = computed(
    () =>
      this.selectedYear() < this.currentYear ||
      (this.selectedYear() === this.currentYear && this.selectedMonth() < this.currentMonthNumber),
  );

  protected readonly currentMonth = computed<CalendarMonthData>(() => {
    const cal = this.calendarResponse();
    if (!cal) {
      return {
        label: this.formatMonthLabel(this.selectedYear(), this.selectedMonth()),
        cells: [],
      };
    }

    const cells: CalendarDayCell[] = [];
    for (let i = 0; i < cal.firstDayOfWeek; i++) {
      cells.push({ day: null, status: 'empty' });
    }
    for (const day of cal.days) {
      cells.push({
        day: day.day,
        status: day.status,
        tooltip: day.tooltip ?? undefined,
      });
    }

    return {
      label: cal.label,
      cells,
    };
  });

  protected readonly leaderboard = computed<readonly LeaderboardEntry[]>(() =>
    this.leaderboardResponse().map((entry) => {
      const colors = this.resolveLeaderboardColors(entry.rank, entry.isCurrentUser);
      return {
        rank: entry.rank,
        handle: entry.handle,
        department: entry.department,
        initials: entry.initials,
        avatarBg: colors.bg,
        avatarFg: colors.fg,
        streakDays: entry.streakDays,
        isCurrentUser: entry.isCurrentUser,
      };
    }),
  );

  protected readonly allBadges = computed<readonly AchievementBadge[]>(() =>
    (this.summary()?.milestones ?? []).map((milestone) => this.mapMilestoneToBadge(milestone)),
  );

  protected readonly unlockedCount = computed(
    () => this.allBadges().filter((b) => b.status === 'unlocked').length,
  );

  protected readonly inProgressCount = computed(
    () => this.allBadges().filter((b) => b.status === 'in-progress').length,
  );

  protected readonly filteredBadges = computed(() => {
    const filter = this.badgeFilter();
    const badges = this.allBadges();
    if (filter === 'all') {
      return badges;
    }
    return badges.filter((b) => b.status === filter);
  });

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadAll();
    }
  }

  protected reload(): void {
    this.loadAll();
  }

  protected selectBadgeFilter(filter: BadgeFilter): void {
    this.badgeFilter.set(filter);
  }

  protected prevMonth(): void {
    if (!this.canGoPrevMonth()) {
      return;
    }
    let year = this.selectedYear();
    let month = this.selectedMonth() - 1;
    if (month < 1) {
      month = 12;
      year -= 1;
    }
    this.selectedYear.set(year);
    this.selectedMonth.set(month);
    this.loadCalendar(year, month);
  }

  protected nextMonth(): void {
    if (!this.canGoNextMonth()) {
      return;
    }
    let year = this.selectedYear();
    let month = this.selectedMonth() + 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
    this.selectedYear.set(year);
    this.selectedMonth.set(month);
    this.loadCalendar(year, month);
  }

  protected progressPercent(current: number, target: number): number {
    if (target <= 0) {
      return 0;
    }
    return Math.min(100, Math.round((current / target) * 1000) / 10);
  }

  private loadAll(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      summary: this.goalsService.getMyGoals(),
      calendar: this.goalsService.getMonthlyCalendar(this.selectedYear(), this.selectedMonth()),
      leaderboard: this.goalsService.getLeaderboard(5).pipe(catchError(() => of([]))),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ summary, calendar, leaderboard }) => {
          this.summary.set(summary);
          this.calendarResponse.set(calendar);
          this.leaderboardResponse.set(leaderboard);
          this.isLoading.set(false);
        },
        error: () => {
          this.errorMessage.set('Não foi possível carregar suas metas e sequência agora.');
          this.isLoading.set(false);
        },
      });
  }

  private loadCalendar(year: number, month: number): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.isCalendarLoading.set(true);
    this.goalsService
      .getMonthlyCalendar(year, month)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (calendar) => {
          this.calendarResponse.set(calendar);
          this.isCalendarLoading.set(false);
        },
        error: () => {
          this.isCalendarLoading.set(false);
        },
      });
  }

  private mapGoalToQuest(item: GoalItemResponse): QuestItem {
    const iconConfig = this.resolveGoalTheme(item.actionType);
    const actionConfig = this.resolveGoalAction(item.actionType);
    return {
      id: `${item.period.toLowerCase()}-${item.id}`,
      icon: item.completed ? 'check' : iconConfig.icon,
      iconTheme: iconConfig.iconTheme,
      title: item.title,
      current: item.currentCount,
      target: item.targetCount,
      completed: item.completed,
      rewardLabel: item.completed && item.period === 'DAILY' ? 'CONCLUÍDA' : undefined,
      progressTheme: item.completed ? 'green' : iconConfig.progressTheme,
      actionRoute: actionConfig.route,
      actionQueryParams: actionConfig.queryParams,
      actionLabel: actionConfig.label,
    };
  }

  private resolveGoalAction(actionType: GoalActionType): {
    route: string;
    queryParams?: Readonly<Record<string, string>>;
    label: string;
  } {
    switch (actionType) {
      case 'CREATE_QUESTION':
        return { route: '/question-studio', label: 'Criar questão' };
      case 'CREATE_EXAM':
        return { route: '/dashboard', label: 'Montar prova' };
      case 'REVIEW_QUESTION':
      default:
        return {
          route: '/dashboard',
          queryParams: { filter: 'needs-review' },
          label: 'Revisar questões',
        };
    }
  }

  private resolveGoalTheme(actionType: GoalActionType): {
    icon: string;
    iconTheme: 'green' | 'blue' | 'gold';
    progressTheme: 'green' | 'gold' | 'blue';
  } {
    switch (actionType) {
      case 'CREATE_QUESTION':
        return { icon: 'menu_book', iconTheme: 'gold', progressTheme: 'gold' };
      case 'CREATE_EXAM':
        return { icon: 'assignment', iconTheme: 'green', progressTheme: 'green' };
      case 'REVIEW_QUESTION':
      default:
        return { icon: 'find_in_page', iconTheme: 'blue', progressTheme: 'green' };
    }
  }

  private resolveLeaderboardColors(
    rank: number,
    isCurrentUser: boolean,
  ): { bg: string; fg: string } {
    if (isCurrentUser) {
      return { bg: '#D8E2FF', fg: '#004493' };
    }
    if (rank === 1) {
      return { bg: '#FFF4E5', fg: '#B85D00' };
    }
    if (rank === 2) {
      return { bg: '#EAECEF', fg: '#24292F' };
    }
    return { bg: '#F0F4FC', fg: '#424753' };
  }

  private mapMilestoneToBadge(milestone: MilestoneResponse): AchievementBadge {
    const style = this.resolveBadgeVisual(milestone.code, milestone.unlocked);
    return {
      id: milestone.code,
      name: milestone.title,
      description: milestone.description,
      icon: style.icon,
      iconColor: style.iconColor,
      circleBg: style.circleBg,
      circleBorder: style.circleBorder,
      status: milestone.unlocked ? 'unlocked' : 'in-progress',
      statusLabel: milestone.unlocked ? 'Conquistada' : 'Em progresso',
      current: milestone.current,
      target: milestone.target,
      progressTheme: milestone.unlocked ? 'green' : 'blue',
    };
  }

  private resolveBadgeVisual(
    code: string,
    unlocked: boolean,
  ): { icon: string; iconColor: string; circleBg: string; circleBorder: string } {
    const icon = (() => {
      switch (code) {
        case 'FIRST_CONTRIBUTION':
          return 'bolt';
        case 'STREAK_3_DAYS':
        case 'STREAK_7_DAYS':
          return 'local_fire_department';
        case 'REVIEW_10_QUESTIONS':
          return 'shield';
        case 'CREATE_10_QUESTIONS':
          return 'history_edu';
        case 'COMPLETE_5_DAILY_GOALS':
        default:
          return 'workspace_premium';
      }
    })();

    if (!unlocked) {
      return {
        icon,
        iconColor: '#AFAFAF',
        circleBg: '#F7F7F7',
        circleBorder: '#E5E5E5',
      };
    }

    switch (code) {
      case 'STREAK_3_DAYS':
      case 'STREAK_7_DAYS':
        return {
          icon,
          iconColor: '#FF9600',
          circleBg: '#FFF4E5',
          circleBorder: '#FF9600',
        };
      case 'REVIEW_10_QUESTIONS':
        return {
          icon,
          iconColor: '#58CC02',
          circleBg: '#FFF8DC',
          circleBorder: '#FFC800',
        };
      default:
        return {
          icon,
          iconColor: '#1A7F37',
          circleBg: '#DAFBE1',
          circleBorder: '#4AC26B',
        };
    }
  }

  private formatDateBr(isoDate: string): string {
    const parts = isoDate.split('-');
    if (parts.length !== 3) {
      return isoDate;
    }
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  private formatMonthLabel(year: number, month: number): string {
    const months = [
      'Jan',
      'Fev',
      'Mar',
      'Abr',
      'Mai',
      'Jun',
      'Jul',
      'Ago',
      'Set',
      'Out',
      'Nov',
      'Dez',
    ];
    return `${months[month - 1] ?? ''} ${year}`;
  }
}
