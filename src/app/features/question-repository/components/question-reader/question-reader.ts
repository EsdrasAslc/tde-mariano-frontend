import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { Footer } from '../../../../components/footer/footer';
import { Header } from '../../../../components/header/header';
import { AuthService, ROLE_IDS } from '../../../../core/auth/auth.service';
import { renderMarkdownWithKatex } from '../../../question-studio/markdown-latex.util';
import { RepositoryQuestionItem } from '../../question-repository.models';
import { QuestionRepositoryStore } from '../../question-repository.store';

@Component({
  selector: 'app-question-reader',
  imports: [Header, Footer, RouterLink],
  templateUrl: './question-reader.html',
  styleUrl: './question-reader.css',
})
export class QuestionReader {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly store = inject(QuestionRepositoryStore);
  private readonly authService = inject(AuthService);
  private readonly sanitizer = inject(DomSanitizer);

  protected readonly showAnswerKey = signal(true);
  protected readonly commentDraft = signal('');
  protected readonly reviewNote = signal('');
  protected readonly feedbackMessage = signal<string | null>(null);

  private readonly questionId = toSignal(
    this.route.paramMap.pipe(map((params) => Number(params.get('id')))),
    { initialValue: Number(this.route.snapshot.paramMap.get('id')) },
  );

  private readonly folderQuery = toSignal(
    this.route.queryParamMap.pipe(
      map((params) => ({
        courseId: params.get('course'),
        subjectId: params.get('subject'),
        subtopicId: params.get('subtopic'),
      })),
    ),
    {
      initialValue: {
        courseId: this.route.snapshot.queryParamMap.get('course'),
        subjectId: this.route.snapshot.queryParamMap.get('subject'),
        subtopicId: this.route.snapshot.queryParamMap.get('subtopic'),
      },
    },
  );

  protected readonly question = computed<RepositoryQuestionItem | null>(() => {
    const id = this.questionId();
    if (!Number.isFinite(id)) {
      return null;
    }
    return this.store.getQuestionById(id);
  });

  protected readonly course = computed(() => {
    const q = this.question();
    return q ? (this.store.courses().find((c) => c.id === q.courseId) ?? null) : null;
  });

  protected readonly subject = computed(() => {
    const q = this.question();
    return q ? (this.store.subjects().find((s) => s.id === q.subjectId) ?? null) : null;
  });

  protected readonly subtopic = computed(() => {
    const q = this.question();
    return q ? (this.store.subtopics().find((st) => st.id === q.subtopicId) ?? null) : null;
  });

  protected readonly siblingQuestions = computed<readonly RepositoryQuestionItem[]>(() => {
    const { courseId, subjectId, subtopicId } = this.folderQuery();
    let list = this.store.questions();
    if (courseId) list = list.filter((q) => q.courseId === courseId);
    if (subjectId) list = list.filter((q) => q.subjectId === subjectId);
    if (subtopicId) list = list.filter((q) => q.subtopicId === subtopicId);
    return list;
  });

  protected readonly previousQuestionId = computed<number | null>(() => {
    const q = this.question();
    if (!q) return null;
    const list = this.siblingQuestions();
    const idx = list.findIndex((item) => item.id === q.id);
    return idx > 0 ? list[idx - 1].id : null;
  });

  protected readonly nextQuestionId = computed<number | null>(() => {
    const q = this.question();
    if (!q) return null;
    const list = this.siblingQuestions();
    const idx = list.findIndex((item) => item.id === q.id);
    return idx >= 0 && idx < list.length - 1 ? list[idx + 1].id : null;
  });

  protected readonly stemHtml = computed<SafeHtml>(() => {
    const q = this.question();
    return this.sanitizer.bypassSecurityTrustHtml(renderMarkdownWithKatex(q?.stem ?? ''));
  });

  protected readonly figureSvgHtml = computed<SafeHtml | null>(() => {
    const svg = this.question()?.figure?.svgMarkup;
    return svg ? this.sanitizer.bypassSecurityTrustHtml(svg) : null;
  });

  protected readonly teachingNotesHtml = computed<SafeHtml>(() => {
    const q = this.question();
    return this.sanitizer.bypassSecurityTrustHtml(renderMarkdownWithKatex(q?.teachingNotes ?? ''));
  });

  // Opção A: PROFESSOR e COORDENADOR podem avaliar, exceto o próprio autor da questão
  protected readonly isOwnQuestion = computed(() => {
    const q = this.question();
    const user = this.authService.currentUser();
    if (!q || !user) {
      return false;
    }
    return user.email.trim().toLowerCase() === q.authorEmail.trim().toLowerCase();
  });

  protected readonly canReviewQuestion = computed(() => {
    const q = this.question();
    if (!q) {
      return false;
    }
    const user = this.authService.currentUser();
    if (!user) {
      return true;
    }
    const isFaculty =
      user.roleId === ROLE_IDS.PROFESSOR || user.roleId === ROLE_IDS.COORDENADOR;
    return isFaculty && !this.isOwnQuestion();
  });

  protected readonly backQueryParams = computed(() => {
    const { courseId, subjectId, subtopicId } = this.folderQuery();
    const params: Record<string, string> = {};
    if (courseId) params['course'] = courseId;
    if (subjectId) params['subject'] = subjectId;
    if (subtopicId) params['subtopic'] = subtopicId;
    return params;
  });

  protected renderInlineHtml(text: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(renderMarkdownWithKatex(text));
  }

  protected goToSibling(targetId: number | null): void {
    if (targetId === null) {
      return;
    }
    this.feedbackMessage.set(null);
    this.reviewNote.set('');
    void this.router.navigate(['/question-repository/question', targetId], {
      queryParams: this.backQueryParams(),
    });
  }

  protected onToggleAnswerKey(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.showAnswerKey.set(target.checked);
    }
  }

  protected onToggleUpvote(): void {
    const q = this.question();
    if (q) {
      this.store.toggleUpvote(q.id);
    }
  }

  protected onReviewNoteInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLTextAreaElement) {
      this.reviewNote.set(target.value);
    }
  }

  protected onSubmitReview(decision: 'approve' | 'request_revision'): void {
    const q = this.question();
    if (!q || !this.canReviewQuestion()) {
      return;
    }

    const user = this.authService.currentUser();
    const reviewerName = user?.name ?? 'Coordenador Acadêmico';
    const reviewerHandle = user?.email
      ? `@${user.email.split('@')[0]}`
      : '@coordenador';

    this.store.reviewQuestion(q.id, decision, reviewerName, reviewerHandle, this.reviewNote());
    this.reviewNote.set('');
    this.feedbackMessage.set(
      decision === 'approve'
        ? 'Questão aprovada com sucesso e publicada no banco oficial!'
        : 'Revisão solicitada! O autor será notificado com suas observações.',
    );
  }

  protected onCommentInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLTextAreaElement) {
      this.commentDraft.set(target.value);
    }
  }

  protected onPostComment(event: Event): void {
    event.preventDefault();
    const q = this.question();
    const text = this.commentDraft().trim();
    if (!q || !text) {
      return;
    }

    const user = this.authService.currentUser();
    const authorName = user?.name ?? 'Professor';
    const authorHandle = user?.email ? `@${user.email.split('@')[0]}` : '@professor';

    this.store.addComment(q.id, {
      authorName,
      authorHandle,
      content: text,
    });
    this.commentDraft.set('');
  }

  protected difficultyLabel(difficulty: RepositoryQuestionItem['difficulty']): string {
    switch (difficulty) {
      case 'easy':
        return 'Fácil';
      case 'medium':
        return 'Média';
      case 'hard':
        return 'Difícil';
      case 'challenging':
        return 'Desafiadora';
    }
  }

  protected statusLabel(status: RepositoryQuestionItem['status']): string {
    switch (status) {
      case 'approved':
        return 'Aprovada';
      case 'await_revision':
        return 'Aguardando Revisão';
      case 'revision_requested':
        return 'Revisão Solicitada';
    }
  }
}
