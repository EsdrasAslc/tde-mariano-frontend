import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import {
  ApiMessageResult,
  CalendarMonthResponse,
  DailyGoalUpdateResponse,
  GoalsSummaryResponse,
  LeaderboardEntryResponse,
  UpdateDailyTargetPayload,
} from './goals.models';

@Service()
export class GoalsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/api/goals';

  readonly summary = signal<GoalsSummaryResponse | null>(null);

  getMyGoals(): Observable<GoalsSummaryResponse> {
    return this.http
      .get<GoalsSummaryResponse>(`${this.apiUrl}/me`)
      .pipe(tap((data) => this.summary.set(data)));
  }

  getMonthlyCalendar(year?: number, month?: number): Observable<CalendarMonthResponse> {
    let params = new HttpParams();
    if (year !== undefined) {
      params = params.set('year', String(year));
    }
    if (month !== undefined) {
      params = params.set('month', String(month));
    }
    return this.http.get<CalendarMonthResponse>(`${this.apiUrl}/calendar`, { params });
  }

  getLeaderboard(limit = 5): Observable<LeaderboardEntryResponse[]> {
    const params = new HttpParams().set('limit', String(limit));
    return this.http.get<LeaderboardEntryResponse[]>(`${this.apiUrl}/leaderboard`, { params });
  }

  updateDailyTarget(payload: UpdateDailyTargetPayload): Observable<DailyGoalUpdateResponse> {
    return this.http.put<DailyGoalUpdateResponse>(`${this.apiUrl}/me/daily-target`, payload);
  }

  freezeToday(): Observable<ApiMessageResult> {
    return this.http.post<ApiMessageResult>(`${this.apiUrl}/me/freeze`, {});
  }
}
