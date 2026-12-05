import { Component, computed, signal } from '@angular/core';
import {
  ACHIEVEMENT_BADGES,
  BadgeFilter,
  CALENDAR_MONTHS,
  DAILY_QUESTS,
  LEADERBOARD_ENTRIES,
  StreakSubTab,
  WEEKLY_QUESTS,
} from './streak-section.models';

@Component({
  selector: 'app-streak-section',
  templateUrl: './streak-section.html',
  styleUrl: './streak-section.css',
})
export class StreakSection {
  protected readonly activeSubTab = signal<StreakSubTab>('quests');
  protected readonly badgeFilter = signal<BadgeFilter>('all');
  protected readonly monthIndex = signal(CALENDAR_MONTHS.length - 1);

  protected readonly dailyQuests = DAILY_QUESTS;
  protected readonly weeklyQuests = WEEKLY_QUESTS;
  protected readonly leaderboard = LEADERBOARD_ENTRIES;
  protected readonly allBadges = ACHIEVEMENT_BADGES;
  protected readonly weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;

  protected readonly currentMonth = computed(() => CALENDAR_MONTHS[this.monthIndex()]);
  protected readonly canGoPrevMonth = computed(() => this.monthIndex() > 0);
  protected readonly canGoNextMonth = computed(() => this.monthIndex() < CALENDAR_MONTHS.length - 1);

  protected readonly unlockedCount = computed(
    () => this.allBadges.filter((b) => b.status === 'unlocked').length,
  );

  protected readonly inProgressCount = computed(
    () => this.allBadges.filter((b) => b.status === 'in-progress').length,
  );

  protected readonly filteredBadges = computed(() => {
    const filter = this.badgeFilter();
    if (filter === 'all') {
      return this.allBadges;
    }
    return this.allBadges.filter((b) => b.status === filter);
  });

  protected selectSubTab(tab: StreakSubTab): void {
    this.activeSubTab.set(tab);
  }

  protected selectBadgeFilter(filter: BadgeFilter): void {
    this.badgeFilter.set(filter);
  }

  protected prevMonth(): void {
    if (this.canGoPrevMonth()) {
      this.monthIndex.update((i) => i - 1);
    }
  }

  protected nextMonth(): void {
    if (this.canGoNextMonth()) {
      this.monthIndex.update((i) => i + 1);
    }
  }

  protected progressPercent(current: number, target: number): number {
    if (target <= 0) {
      return 0;
    }
    return Math.min(100, Math.round((current / target) * 1000) / 10);
  }
}
