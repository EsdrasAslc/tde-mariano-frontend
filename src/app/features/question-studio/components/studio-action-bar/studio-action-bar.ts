import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-studio-action-bar',
  templateUrl: './studio-action-bar.html',
  styleUrl: './studio-action-bar.css',
})
export class StudioActionBar {
  readonly savedAtLabel = input.required<string>();
  readonly sessionId = input.required<string>();
  readonly canSubmit = input(true);
  readonly isBusy = input(false);
  readonly busyLabel = input('');

  readonly discard = output<void>();
  readonly saveDraft = output<void>();
  readonly submitForReview = output<void>();
}
