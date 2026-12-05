export type GoalActionType = 'REVIEW_QUESTION' | 'CREATE_QUESTION' | 'CREATE_EXAM';
export type GoalPeriod = 'DAILY' | 'WEEKLY';

export interface GoalItemResponse {
  readonly id: number;
  readonly title: string;
  readonly missionText: string;
  readonly actionType: GoalActionType;
  readonly period: GoalPeriod;
  readonly subjectId: number | null;
  readonly subjectName: string | null;
  readonly currentCount: number;
  readonly targetCount: number;
  readonly progressPercent: number;
  readonly completed: boolean;
  readonly goalDate: string;
  readonly completedAt: string | null;
}

export interface StreakSummaryResponse {
  readonly currentDays: number;
  readonly longestDays: number;
  readonly completedToday: boolean;
  readonly lastCompletedDate: string | null;
  readonly currentStreakStartDate: string | null;
  readonly longestStreakStartDate: string | null;
  readonly longestStreakEndDate: string | null;
  readonly totalDailyGoalsCompleted: number;
  readonly totalContributions: number;
  readonly weeklyActionsCount: number;
  readonly activeDaysThisMonth: number;
}

export interface DailyHistoryItemResponse {
  readonly date: string;
  readonly completed: boolean;
  readonly contributionsCount: number;
}

export interface MilestoneResponse {
  readonly code: string;
  readonly title: string;
  readonly description: string;
  readonly current: number;
  readonly target: number;
  readonly progressPercent: number;
  readonly unlocked: boolean;
}

export interface GoalsSummaryResponse {
  readonly dailyGoal: GoalItemResponse | null;
  readonly dailyGoals: readonly GoalItemResponse[];
  readonly weeklyGoals: readonly GoalItemResponse[];
  readonly streak: StreakSummaryResponse;
  readonly last7Days: readonly DailyHistoryItemResponse[];
  readonly milestones: readonly MilestoneResponse[];
}

export type CalendarDayApiStatus = 'done' | 'frozen' | 'today' | 'empty';

export interface CalendarDayResponse {
  readonly day: number;
  readonly date: string;
  readonly status: CalendarDayApiStatus;
  readonly contributionsCount: number;
  readonly tooltip: string | null;
}

export interface CalendarMonthResponse {
  readonly year: number;
  readonly month: number;
  readonly label: string;
  readonly firstDayOfWeek: number;
  readonly days: readonly CalendarDayResponse[];
}

export interface LeaderboardEntryResponse {
  readonly rank: number;
  readonly userId: number;
  readonly name: string;
  readonly handle: string;
  readonly department: string;
  readonly initials: string;
  readonly streakDays: number;
  readonly isCurrentUser: boolean;
}

export interface UpdateDailyTargetPayload {
  readonly targetCount: number;
  readonly actionType?: GoalActionType;
  readonly subjectId?: number;
}

export interface DailyGoalUpdateResponse {
  readonly message: string;
  readonly dailyGoal: GoalItemResponse;
}

export interface ApiMessageResult {
  readonly message: string;
  readonly id?: unknown;
  readonly timestamp?: string;
}
