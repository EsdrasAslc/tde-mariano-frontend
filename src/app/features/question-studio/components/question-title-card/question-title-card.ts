import { Component, input, model } from '@angular/core';

@Component({
  selector: 'app-question-title-card',
  templateUrl: './question-title-card.html',
  styleUrl: './question-title-card.css',
})
export class QuestionTitleCard {
  readonly title = model.required<string>();
  readonly uid = input.required<string>();
  readonly domainLabel = input.required<string>();
  readonly formatBadge = input.required<string>();

  protected onTitleInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.title.set(target.value);
    }
  }
}

