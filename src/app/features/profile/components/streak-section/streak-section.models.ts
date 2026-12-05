export type BadgeFilter = 'all' | 'unlocked' | 'in-progress';
export type CalendarDayStatus = 'done' | 'frozen' | 'today' | 'empty';

export interface QuestItem {
  readonly id: string;
  readonly icon: string;
  readonly iconTheme: 'green' | 'blue' | 'gold';
  readonly title: string;
  readonly current: number;
  readonly target: number;
  readonly completed: boolean;
  readonly rewardLabel?: string;
  readonly progressTheme: 'green' | 'gold' | 'blue';
  readonly actionRoute: string;
  readonly actionQueryParams?: Readonly<Record<string, string>>;
  readonly actionLabel: string;
}

export interface CalendarDayCell {
  readonly day: number | null;
  readonly status: CalendarDayStatus;
  readonly tooltip?: string;
}

export interface CalendarMonthData {
  readonly label: string;
  readonly cells: readonly CalendarDayCell[];
}

export interface LeaderboardEntry {
  readonly rank: number;
  readonly handle: string;
  readonly department: string;
  readonly initials: string;
  readonly avatarBg: string;
  readonly avatarFg: string;
  readonly streakDays: number;
  readonly isCurrentUser?: boolean;
}

export interface AchievementBadge {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly icon: string;
  readonly iconColor: string;
  readonly circleBg: string;
  readonly circleBorder: string;
  readonly status: 'unlocked' | 'in-progress';
  readonly statusLabel: string;
  readonly current: number;
  readonly target: number;
  readonly progressTheme: 'green' | 'blue';
}
