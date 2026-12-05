import { Component, computed, input, output } from '@angular/core';
import {
  AssessmentFormat,
  BLOOM_OPTIONS,
  BloomLevel,
  DepartmentCatalogItem,
  DIFFICULTY_OPTIONS,
  DifficultyLevel,
  FORMAT_OPTIONS,
  TaxonomyState,
} from '../../question-studio.models';

@Component({
  selector: 'app-taxonomy-panel',
  templateUrl: './taxonomy-panel.html',
  styleUrl: './taxonomy-panel.css',
})
export class TaxonomyPanel {
  readonly taxonomy = input.required<TaxonomyState>();
  readonly departments = input<readonly DepartmentCatalogItem[]>([]);
  readonly taxonomyChange = output<Partial<TaxonomyState>>();

  protected readonly bloomOptions = BLOOM_OPTIONS;
  protected readonly difficultyOptions = DIFFICULTY_OPTIONS;
  protected readonly formatOptions = FORMAT_OPTIONS;

  protected readonly currentTopics = computed(() => {
    const dept = this.departments().find((item) => item.id === this.taxonomy().departmentId);
    return dept?.topics ?? [];
  });

  protected onDepartmentChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      const nextDept = this.departments().find((item) => item.id === target.value);
      this.taxonomyChange.emit({
        departmentId: target.value,
        topicId: nextDept?.topics[0]?.id ?? '',
      });
    }
  }

  protected onTopicChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.taxonomyChange.emit({ topicId: target.value });
    }
  }

  protected onBloomChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.taxonomyChange.emit({ bloomLevel: target.value as BloomLevel });
    }
  }

  protected onDifficultyChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.taxonomyChange.emit({ difficulty: target.value as DifficultyLevel });
    }
  }

  protected onFormatChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.taxonomyChange.emit({ format: target.value as AssessmentFormat });
    }
  }
}
