import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { catchError, forkJoin, map, of } from 'rxjs';
import {
  AlternativeLabel,
  AssessmentFormat,
  DifficultyLevel,
} from '../question-studio/question-studio.models';
import {
  RepositoryCourseFolder,
  RepositoryQuestionAlternative,
  RepositoryQuestionComment,
  RepositoryQuestionItem,
  RepositoryQuestionStatus,
  RepositorySubjectFolder,
  RepositorySubtopicFolder,
} from './question-repository.models';

interface SpringPage<T> {
  readonly content: readonly T[];
}

interface ApiCourse {
  readonly id: number;
  readonly name: string;
}

interface ApiSubject {
  readonly id: number;
  readonly name: string;
}

interface ApiSubtopic {
  readonly id: number;
  readonly name: string;
}

interface ApiQuestionAlternative {
  readonly id?: number;
  readonly content: string;
  readonly correct: boolean;
}

interface ApiQuestion {
  readonly id: number;
  readonly authorName: string | null;
  readonly subjectId: number;
  readonly subtopicIds?: readonly number[];
  readonly questionType: string;
  readonly enunciation: string;
  readonly questionStatus: string;
  readonly questionDifficulty: string;
  readonly alternatives?: readonly ApiQuestionAlternative[];
}

const LABELS: readonly AlternativeLabel[] = ['A', 'B', 'C', 'D', 'E'];

@Injectable({ providedIn: 'root' })
export class QuestionRepositoryStore {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);

  readonly courses = signal<readonly RepositoryCourseFolder[]>([]);
  readonly subjects = signal<readonly RepositorySubjectFolder[]>([]);
  readonly subtopics = signal<readonly RepositorySubtopicFolder[]>([]);
  readonly questions = signal<readonly RepositoryQuestionItem[]>([]);

  constructor() {
    this.loadFromApi();
  }

  loadFromApi(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const pageParams = new HttpParams().set('size', '200');

    forkJoin({
      courses: this.http.get<SpringPage<ApiCourse>>('/api/courses', { params: pageParams }).pipe(
        map((p) => p.content ?? []),
        catchError(() => of<ApiCourse[]>([])),
      ),
      subjects: this.http.get<SpringPage<ApiSubject>>('/api/subjects', { params: pageParams }).pipe(
        map((p) => p.content ?? []),
        catchError(() => of<ApiSubject[]>([])),
      ),
      subtopics: this.http
        .get<readonly ApiSubtopic[]>('/api/subtopics')
        .pipe(catchError(() => of<ApiSubtopic[]>([]))),
      questions: this.http
        .get<SpringPage<ApiQuestion>>('/api/questions', { params: pageParams })
        .pipe(
          map((p) => p.content ?? []),
          catchError(() => of<ApiQuestion[]>([])),
        ),
    }).subscribe(({ courses, subjects, subtopics, questions }) => {
      const mappedCourses: RepositoryCourseFolder[] = courses.map((c) => ({
        id: `course-${c.id}`,
        slug: this.toSlug(c.name),
        name: c.name,
        code: `CRS-${String(c.id).padStart(3, '0')}`,
        updatedLabel: 'Atualizado',
      }));

      const defaultCourseId = mappedCourses[0]?.id ?? 'course-geral';
      if (mappedCourses.length === 0) {
        mappedCourses.push({
          id: defaultCourseId,
          slug: 'geral',
          name: 'Geral',
          code: 'CRS-000',
          updatedLabel: 'Atualizado',
        });
      }

      const mappedSubjects: RepositorySubjectFolder[] = subjects.map((s) => ({
        id: `subj-${s.id}`,
        courseId: defaultCourseId,
        slug: this.toSlug(s.name),
        name: s.name,
        code: `DSC-${String(s.id).padStart(3, '0')}`,
        updatedLabel: 'Atualizado',
      }));

      const defaultSubjectId = mappedSubjects[0]?.id ?? 'subj-0';
      const mappedSubtopics: RepositorySubtopicFolder[] = subtopics.map((st) => ({
        id: `sub-${st.id}`,
        subjectId: defaultSubjectId,
        slug: this.toSlug(st.name),
        name: st.name,
        updatedLabel: 'Atualizado',
      }));

      const mappedQuestions: RepositoryQuestionItem[] = questions
        .filter((q) => q.questionStatus !== 'DRAFT')
        .map((q) => this.mapQuestion(q, defaultCourseId));

      this.courses.set(mappedCourses);
      this.subjects.set(mappedSubjects);
      this.subtopics.set(mappedSubtopics);
      this.questions.set(mappedQuestions);
    });
  }

  getQuestionById(id: number): RepositoryQuestionItem | null {
    return this.questions().find((q) => q.id === id) ?? null;
  }

  toggleUpvote(questionId: number): void {
    this.questions.update((list) =>
      list.map((q) => {
        if (q.id !== questionId) {
          return q;
        }
        const nextVoted = !q.upvotedByMe;
        return {
          ...q,
          upvotedByMe: nextVoted,
          upvotes: nextVoted ? q.upvotes + 1 : Math.max(0, q.upvotes - 1),
        };
      }),
    );
  }

  addComment(
    questionId: number,
    payload: {
      readonly authorName: string;
      readonly authorHandle: string;
      readonly content: string;
    },
  ): void {
    const trimmed = payload.content.trim();
    if (!trimmed) {
      return;
    }
    const initials =
      payload.authorName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('') || 'PR';

    const newComment: RepositoryQuestionComment = {
      id: `c-${questionId}-${Date.now()}`,
      authorName: payload.authorName,
      authorHandle: payload.authorHandle,
      authorInitials: initials,
      avatarBg: '#D8E2FF',
      avatarFg: '#004493',
      createdAtLabel: 'agora mesmo',
      content: trimmed,
    };

    this.questions.update((list) =>
      list.map((q) =>
        q.id === questionId
          ? {
              ...q,
              comments: [...q.comments, newComment],
            }
          : q,
      ),
    );
  }

  reviewQuestion(
    questionId: number,
    decision: 'approve' | 'request_revision',
    reviewerName: string,
    reviewerHandle: string,
    note?: string,
  ): void {
    const apiStatus = decision === 'approve' ? 'APPROVED' : 'REJECT';
    const nextStatus: RepositoryQuestionStatus =
      decision === 'approve' ? 'approved' : 'revision_requested';
    const reviewedByLabel =
      decision === 'approve'
        ? `Aprovada por ${reviewerName}`
        : `Revisão solicitada por ${reviewerName}`;

    this.http.patch(`/api/questions/${questionId}/review`, { status: apiStatus }).subscribe({
      next: () => {
        this.questions.update((list) =>
          list.map((q) =>
            q.id === questionId
              ? {
                  ...q,
                  status: nextStatus,
                  reviewedByLabel,
                  updatedLabel: 'agora mesmo',
                }
              : q,
          ),
        );
        if (note && note.trim()) {
          const prefix = decision === 'approve' ? '[Aprovada] ' : '[Revisão solicitada] ';
          this.addComment(questionId, {
            authorName: reviewerName,
            authorHandle: reviewerHandle,
            content: `${prefix}${note.trim()}`,
          });
        }
      },
    });
  }

  createSubtopicFolder(subjectId: string, name: string): RepositorySubtopicFolder | null {
    const trimmed = name.trim();
    if (!trimmed) {
      return null;
    }

    const tempFolder: RepositorySubtopicFolder = {
      id: `sub-${Date.now()}`,
      subjectId,
      slug: this.toSlug(trimmed) || `pasta-${Date.now()}`,
      name: trimmed,
      updatedLabel: 'agora mesmo',
    };

    this.http.post<ApiSubtopic>('/api/subtopics', { name: trimmed }).subscribe({
      next: (created) => {
        const persisted: RepositorySubtopicFolder = {
          id: `sub-${created.id}`,
          subjectId,
          slug: this.toSlug(created.name),
          name: created.name,
          updatedLabel: 'agora mesmo',
        };
        this.subtopics.update((list) => [...list, persisted]);
      },
    });

    return tempFolder;
  }

  private mapQuestion(dto: ApiQuestion, courseId: string): RepositoryQuestionItem {
    const authorName = dto.authorName || 'Docente';
    const initials =
      authorName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? '')
        .join('') || 'DC';

    const status: RepositoryQuestionStatus =
      dto.questionStatus === 'APPROVED'
        ? 'approved'
        : dto.questionStatus === 'REJECT'
          ? 'revision_requested'
          : 'await_revision';

    const difficulty: DifficultyLevel =
      dto.questionDifficulty === 'EASY'
        ? 'easy'
        : dto.questionDifficulty === 'HARD' || dto.questionDifficulty === 'CHALLENGING'
          ? 'hard'
          : 'medium';

    const format: AssessmentFormat =
      dto.questionType === 'PARAGRAPH'
        ? 'free-proof'
        : dto.questionType === 'NUMERICAL'
          ? 'numerical'
          : dto.questionType === 'MULTIPLE_ANSWER'
            ? 'multi-select'
            : 'single-choice';

    const alternatives: RepositoryQuestionAlternative[] = (dto.alternatives ?? []).map(
      (alt, idx) => ({
        label: LABELS[idx] ?? 'A',
        expression: alt.content,
        rationale: '',
        isCorrect: alt.correct,
      }),
    );

    const firstSubtopicId = dto.subtopicIds?.[0];

    return {
      id: dto.id,
      uid: `#Q-${dto.id}`,
      courseId,
      subjectId: `subj-${dto.subjectId}`,
      subtopicId: firstSubtopicId ? `sub-${firstSubtopicId}` : '',
      title: dto.enunciation.slice(0, 140),
      stem: dto.enunciation,
      format,
      difficulty,
      bloomLevel: 'understand',
      status,
      usedInExamsCount: 0,
      authorName,
      authorHandle: `@${this.toSlug(authorName)}`,
      authorEmail: '',
      authorInitials: initials,
      updatedLabel: 'No banco',
      activitySummary: `Cadastrada por ${authorName}`,
      upvotes: 0,
      upvotedByMe: false,
      alternatives,
      teachingNotes: '',
      comments: [],
    };
  }

  private toSlug(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
}
