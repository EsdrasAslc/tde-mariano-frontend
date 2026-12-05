import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import {
  QuestionDraftSummary,
  QuestionStudioPayload,
  QuestionTemplateItem,
  StudioSubject,
  StudioSubtopic,
} from './question-studio.models';

interface SpringPage<T> {
  readonly content: readonly T[];
  readonly totalElements: number;
}

export interface MediaUploadResponse {
  readonly key: string;
  readonly url: string;
  readonly fileName: string;
  readonly contentType: string;
  readonly size: number;
}

export interface CreateQuestionTemplateRequest {
  readonly name: string;
  readonly category?: string;
  readonly description?: string;
  readonly body: string;
}

@Injectable({ providedIn: 'root' })
export class QuestionStudioService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = '/api';

  getAllSubjects(): Observable<readonly StudioSubject[]> {
    const params = new HttpParams().set('size', '200').set('sort', 'name,asc');
    return this.http
      .get<SpringPage<StudioSubject>>(`${this.apiBase}/subjects`, { params })
      .pipe(map((page) => page.content ?? []));
  }

  getAllSubtopics(): Observable<readonly StudioSubtopic[]> {
    return this.http.get<readonly StudioSubtopic[]>(`${this.apiBase}/subtopics`);
  }

  createSubtopic(name: string): Observable<StudioSubtopic> {
    return this.http.post<StudioSubtopic>(`${this.apiBase}/subtopics`, { name });
  }

  getQuestionTemplates(): Observable<readonly QuestionTemplateItem[]> {
    return this.http.get<readonly QuestionTemplateItem[]>(`${this.apiBase}/question-templates`);
  }

  createQuestionTemplate(payload: CreateQuestionTemplateRequest): Observable<QuestionTemplateItem> {
    return this.http.post<QuestionTemplateItem>(`${this.apiBase}/question-templates`, payload);
  }

  deleteQuestionTemplate(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiBase}/question-templates/${id}`);
  }

  uploadMedia(file: File): Observable<MediaUploadResponse> {
    const formData = new FormData();
    formData.append('file', file, file.name);
    return this.http.post<MediaUploadResponse>(`${this.apiBase}/media/upload`, formData);
  }

  deleteMedia(key: string): Observable<void> {
    const params = new HttpParams().set('key', key);
    return this.http.delete<void>(`${this.apiBase}/media/file`, { params });
  }

  getMyDrafts(): Observable<readonly QuestionDraftSummary[]> {
    return this.http.get<readonly QuestionDraftSummary[]>(`${this.apiBase}/questions/my-drafts`);
  }

  getStudioQuestion(id: number): Observable<QuestionStudioPayload> {
    return this.http.get<QuestionStudioPayload>(`${this.apiBase}/questions/studio/${id}`);
  }

  saveDraft(payload: QuestionStudioPayload, questionId: number | null): Observable<QuestionStudioPayload> {
    if (questionId !== null) {
      return this.http.put<QuestionStudioPayload>(`${this.apiBase}/questions/${questionId}/draft`, payload);
    }
    return this.http.post<QuestionStudioPayload>(`${this.apiBase}/questions/draft`, payload);
  }

  submitQuestion(
    payload: QuestionStudioPayload,
    questionId: number | null,
  ): Observable<QuestionStudioPayload> {
    if (questionId !== null) {
      return this.http.put<QuestionStudioPayload>(`${this.apiBase}/questions/${questionId}/submit`, payload);
    }
    return this.http.post<QuestionStudioPayload>(`${this.apiBase}/questions/submit`, payload);
  }

  deleteDraft(questionId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiBase}/questions/${questionId}/draft`);
  }
}
