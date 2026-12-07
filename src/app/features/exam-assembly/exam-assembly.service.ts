import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ExamAssemblyPayload,
  ExamCatalogItem,
  ExamDeadlineOption,
  ExamSummaryItem,
  VaultQuestion,
} from './exam-assembly.models';

@Injectable({ providedIn: 'root' })
export class ExamAssemblyService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = '/api/exams';

  getCatalog(): Observable<readonly ExamCatalogItem[]> {
    return this.http.get<readonly ExamCatalogItem[]>(`${this.apiBase}/catalog`);
  }

  getActiveDeadlines(courseId: number | null): Observable<readonly ExamDeadlineOption[]> {
    let params = new HttpParams();
    if (courseId !== null) {
      params = params.set('courseId', String(courseId));
    }
    return this.http.get<readonly ExamDeadlineOption[]>(`${this.apiBase}/deadlines`, { params });
  }

  getVaultQuestions(subjectId: number | null): Observable<readonly VaultQuestion[]> {
    let params = new HttpParams();
    if (subjectId !== null) {
      params = params.set('subjectId', String(subjectId));
    }
    return this.http.get<readonly VaultQuestion[]>(`${this.apiBase}/vault`, { params });
  }

  listMyExams(): Observable<readonly ExamSummaryItem[]> {
    return this.http.get<readonly ExamSummaryItem[]>(`${this.apiBase}/my-exams`);
  }

  getAssemblyById(examId: number): Observable<ExamAssemblyPayload> {
    return this.http.get<ExamAssemblyPayload>(`${this.apiBase}/assembly/${examId}`);
  }

  saveOrSubmitAssembly(
    payload: ExamAssemblyPayload,
    examId: number | null,
  ): Observable<ExamAssemblyPayload> {
    if (examId !== null) {
      return this.http.put<ExamAssemblyPayload>(`${this.apiBase}/assembly/${examId}`, payload);
    }
    return this.http.post<ExamAssemblyPayload>(`${this.apiBase}/assembly`, payload);
  }

  deleteExam(examId: number): Observable<unknown> {
    return this.http.delete(`${this.apiBase}/${examId}`);
  }
}
