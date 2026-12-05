import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CalendarMonthResponse, GoalsSummaryResponse } from '../../../../core/goals/goals.models';
import { StreakSection } from './streak-section';

const MOCK_CALENDAR: CalendarMonthResponse = {
  year: 2026,
  month: 12,
  label: 'Dez 2026',
  firstDayOfWeek: 2,
  days: [
    {
      day: 5,
      date: '2026-12-05',
      status: 'today',
      contributionsCount: 0,
      tooltip: 'Hoje',
    },
  ],
};

function buildSummary(overrides?: Partial<GoalsSummaryResponse>): GoalsSummaryResponse {
  return {
    dailyGoal: null,
    dailyGoals: [
      {
        id: 1,
        title: 'Revise 2 questões no banco acadêmico',
        missionText: 'Revise 2 questões (0/2)',
        actionType: 'REVIEW_QUESTION',
        period: 'DAILY',
        subjectId: null,
        subjectName: null,
        currentCount: 0,
        targetCount: 2,
        progressPercent: 0,
        completed: false,
        goalDate: '2026-12-05',
        completedAt: null,
      },
      {
        id: 2,
        title: 'Crie 1 questão no banco acadêmico',
        missionText: 'Crie 1 questão (0/1)',
        actionType: 'CREATE_QUESTION',
        period: 'DAILY',
        subjectId: null,
        subjectName: null,
        currentCount: 0,
        targetCount: 1,
        progressPercent: 0,
        completed: false,
        goalDate: '2026-12-05',
        completedAt: null,
      },
    ],
    weeklyGoals: [
      {
        id: 3,
        title: 'Revise 5 questões na semana',
        missionText: 'Revise 5 questões na semana (5/5)',
        actionType: 'REVIEW_QUESTION',
        period: 'WEEKLY',
        subjectId: null,
        subjectName: null,
        currentCount: 5,
        targetCount: 5,
        progressPercent: 100,
        completed: true,
        goalDate: '2026-11-30',
        completedAt: '2026-12-05T12:00:00Z',
      },
    ],
    streak: {
      currentDays: 0,
      longestDays: 0,
      completedToday: false,
      lastCompletedDate: null,
      currentStreakStartDate: null,
      longestStreakStartDate: null,
      longestStreakEndDate: null,
      totalDailyGoalsCompleted: 0,
      totalContributions: 0,
      weeklyActionsCount: 5,
      activeDaysThisMonth: 1,
    },
    last7Days: [],
    milestones: [],
    ...overrides,
  };
}

describe('StreakSection', () => {
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StreakSection],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should render redirect buttons for pending missions and CONCLUÍDA for completed ones', async () => {
    const fixture = TestBed.createComponent(StreakSection);
    fixture.detectChanges();

    httpTesting.expectOne('/api/goals/me').flush(buildSummary());
    httpTesting.expectOne((req) => req.url === '/api/goals/calendar').flush(MOCK_CALENDAR);
    httpTesting.expectOne((req) => req.url === '/api/goals/leaderboard').flush([]);

    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const actionLinks = Array.from(compiled.querySelectorAll<HTMLAnchorElement>('a.quest-action-btn'));

    expect(actionLinks.length).toBe(2);

    const reviewLink = actionLinks.find((link) => link.textContent?.includes('Revisar questões'));
    expect(reviewLink).toBeTruthy();
    expect(reviewLink?.getAttribute('href')).toBe('/dashboard?filter=needs-review');

    const createLink = actionLinks.find((link) => link.textContent?.includes('Criar questão'));
    expect(createLink).toBeTruthy();
    expect(createLink?.getAttribute('href')).toBe('/question-studio');

    const weeklyCard = compiled.querySelectorAll('.quest-card')[1];
    expect(weeklyCard?.textContent).toContain('CONCLUÍDA');
    expect(weeklyCard?.querySelectorAll('a.quest-action-btn').length).toBe(0);
  });

  it('should hide redirect button on completed daily quest and show CONCLUÍDA badge', async () => {
    const fixture = TestBed.createComponent(StreakSection);
    fixture.detectChanges();

    httpTesting.expectOne('/api/goals/me').flush(
      buildSummary({
        dailyGoals: [
          {
            id: 10,
            title: 'Crie 1 questão no banco acadêmico',
            missionText: 'Crie 1 questão (1/1)',
            actionType: 'CREATE_QUESTION',
            period: 'DAILY',
            subjectId: null,
            subjectName: null,
            currentCount: 1,
            targetCount: 1,
            progressPercent: 100,
            completed: true,
            goalDate: '2026-12-05',
            completedAt: '2026-12-05T14:00:00Z',
          },
        ],
        weeklyGoals: [],
      }),
    );
    httpTesting.expectOne((req) => req.url === '/api/goals/calendar').flush(MOCK_CALENDAR);
    httpTesting.expectOne((req) => req.url === '/api/goals/leaderboard').flush([]);

    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const dailyCard = compiled.querySelectorAll('.quest-card')[0];
    expect(dailyCard?.textContent).toContain('CONCLUÍDA');
    expect(dailyCard?.querySelectorAll('a.quest-action-btn').length).toBe(0);
  });
});
