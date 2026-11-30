import { Component, input, model } from '@angular/core';

export type FeedFilterTab = 'all' | 'needs-review' | 'coordinator-queue';
export type FeedSortOption = 'newest' | 'most-upvoted' | 'most-discussed';

@Component({
  selector: 'app-feed-filter-bar',
  templateUrl: './feed-filter-bar.html',
  styleUrl: './feed-filter-bar.css',
})
export class FeedFilterBar {
  readonly activeFilter = model<FeedFilterTab>('needs-review');
  readonly sortBy = model<FeedSortOption>('newest');
  readonly selectedDepartment = model<string>('all');
  readonly departments = input<readonly string[]>([]);
  readonly openQueueCount = input(28);

  protected selectFilter(filter: FeedFilterTab): void {
    this.activeFilter.set(filter);
  }

  protected onSortChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.sortBy.set(target.value as FeedSortOption);
    }
  }

  protected onDepartmentChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.selectedDepartment.set(target.value);
    }
  }
}

