import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';

interface SpringPage<T> {
  readonly content: readonly T[];
}

export interface DashboardQuestionDTO {
  readonly id: number;
  readonly authorId: number | null;
  readonly authorName: string | null;
  readonly subjectId: number;
  readonly enunciation: string;
  readonly questionStatus: 'APPROVED' | 'AWAIT_REVISION' | 'REJECT' | 'OUTDATED' | 'DRAFT';
  readonly questionDifficulty: 'EASY' | 'MEDIUM' | 'HARD';
}

export interface DashboardSubjectDTO {
  readonly id: number;
  readonly name: string;
}

@Service()
export class DashboardService {
  private readonly http = inject(HttpClient);

  getQuestions(size = 100): Observable<readonly DashboardQuestionDTO[]> {
    const params = new HttpParams().set('size', String(size));
    return this.http
      .get<SpringPage<DashboardQuestionDTO>>('/api/questions', { params })
      .pipe(map((page) => page.content ?? []));
  }

  getSubjects(size = 200): Observable<readonly DashboardSubjectDTO[]> {
    const params = new HttpParams().set('size', String(size));
    return this.http
      .get<SpringPage<DashboardSubjectDTO>>('/api/subjects', { params })
      .pipe(map((page) => page.content ?? []));
  }
}
