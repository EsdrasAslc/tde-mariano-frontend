import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

export type QuestionStatus = 'needs-review' | 'approved' | 'revision-req';

export interface QuestionSummary {
  id: string;
  code: string;
  title: string;
  authorHandle: string;
  openedAgo: string;
  subject: string;
  department: string;
  difficulty: 'Fácil' | 'Média' | 'Difícil';
  upvotes: number;
  comments: number;
  status: QuestionStatus;
  upvoted?: boolean;
}

@Component({
  selector: 'app-question-list-item',
  imports: [RouterLink],
  templateUrl: './question-list-item.html',
  styleUrl: './question-list-item.css',
})
export class QuestionListItem {
  readonly question = input.required<QuestionSummary>();
  readonly upvote = output<string>();

  protected readonly statusLabel = computed(() => {
    switch (this.question().status) {
      case 'approved':
        return 'Aprovada';
      case 'revision-req':
        return 'Revisão Solicitada';
      case 'needs-review':
        return 'Em Revisão';
    }
  });

  protected readonly statusIcon = computed(() =>
    this.question().status === 'approved' ? 'check_circle' : 'help_center',
  );

  protected onUpvoteClick(): void {
    this.upvote.emit(this.question().id);
  }
}
