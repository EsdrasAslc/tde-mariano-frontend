import { Component, computed, input, model } from '@angular/core';

@Component({
  selector: 'app-feed-pagination',
  templateUrl: './feed-pagination.html',
  styleUrl: './feed-pagination.css',
})
export class FeedPagination {
  readonly currentPage = model(1);
  readonly totalItems = input(28);
  readonly pageSize = input(5);

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.totalItems() / this.pageSize())),
  );

  protected readonly pages = computed(() =>
    Array.from({ length: Math.min(this.totalPages(), 3) }, (_, index) => index + 1),
  );

  protected readonly rangeStart = computed(() =>
    this.totalItems() === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1,
  );

  protected readonly rangeEnd = computed(() =>
    Math.min(this.currentPage() * this.pageSize(), this.totalItems()),
  );

  protected goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }
}

