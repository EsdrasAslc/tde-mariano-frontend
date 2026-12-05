import { Component, computed, input, output, signal } from '@angular/core';
import {
  AssessmentFormat,
  BLOOM_OPTIONS,
  BloomLevel,
  DIFFICULTY_OPTIONS,
  DifficultyLevel,
  FORMAT_OPTIONS,
  StudioSubject,
  StudioSubtopic,
  TaxonomyState,
} from '../../question-studio.models';

@Component({
  selector: 'app-taxonomy-panel',
  templateUrl: './taxonomy-panel.html',
  styleUrl: './taxonomy-panel.css',
})
export class TaxonomyPanel {
  readonly taxonomy = input.required<TaxonomyState>();
  readonly subjects = input<readonly StudioSubject[]>([]);
  readonly subtopics = input<readonly StudioSubtopic[]>([]);
  readonly isLoadingCatalog = input(false);
  readonly isCreatingSubtopic = input(false);

  readonly taxonomyChange = output<Partial<TaxonomyState>>();
  readonly createSubtopic = output<string>();

  protected readonly bloomOptions = BLOOM_OPTIONS;
  protected readonly difficultyOptions = DIFFICULTY_OPTIONS;
  protected readonly formatOptions = FORMAT_OPTIONS;

  // Subject searchable combobox state
  protected readonly subjectSearch = signal('');
  protected readonly subjectDropdownOpen = signal(false);

  // Subtopics multi-select combobox state
  protected readonly subtopicSearch = signal('');
  protected readonly subtopicDropdownOpen = signal(false);

  protected readonly selectedSubject = computed<StudioSubject | null>(() => {
    const id = this.taxonomy().subjectId;
    if (id === null) {
      return null;
    }
    return this.subjects().find((item) => item.id === id) ?? null;
  });

  protected readonly filteredSubjects = computed<readonly StudioSubject[]>(() => {
    const term = this.subjectSearch().trim().toLowerCase();
    const all = this.subjects();
    if (!term) {
      return all;
    }
    return all.filter((item) => item.name.toLowerCase().includes(term));
  });

  protected readonly selectedSubtopics = computed<readonly StudioSubtopic[]>(() => {
    const selectedSet = new Set(this.taxonomy().subtopicIds);
    return this.subtopics().filter((item) => selectedSet.has(item.id));
  });

  protected readonly filteredSubtopics = computed<readonly StudioSubtopic[]>(() => {
    const term = this.subtopicSearch().trim().toLowerCase();
    const all = this.subtopics();
    if (!term) {
      return all;
    }
    return all.filter((item) => item.name.toLowerCase().includes(term));
  });

  protected readonly canCreateSubtopicFromQuery = computed(() => {
    const term = this.subtopicSearch().trim();
    if (term.length < 2) {
      return false;
    }
    const lower = term.toLowerCase();
    return !this.subtopics().some((item) => item.name.toLowerCase() === lower);
  });

  protected onSubjectFocus(): void {
    this.subjectDropdownOpen.set(true);
  }

  protected onSubjectBlur(): void {
    setTimeout(() => {
      this.subjectDropdownOpen.set(false);
      this.subjectSearch.set('');
    }, 150);
  }

  protected onSubjectInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.subjectSearch.set(target.value);
      this.subjectDropdownOpen.set(true);
    }
  }

  protected selectSubject(subject: StudioSubject): void {
    this.taxonomyChange.emit({ subjectId: subject.id });
    this.subjectSearch.set('');
    this.subjectDropdownOpen.set(false);
  }

  protected clearSubject(): void {
    this.taxonomyChange.emit({ subjectId: null });
    this.subjectSearch.set('');
  }

  protected onSubtopicFocus(): void {
    this.subtopicDropdownOpen.set(true);
  }

  protected onSubtopicBlur(): void {
    setTimeout(() => {
      this.subtopicDropdownOpen.set(false);
    }, 180);
  }

  protected onSubtopicInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.subtopicSearch.set(target.value);
      this.subtopicDropdownOpen.set(true);
    }
  }

  protected onSubtopicKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      const term = this.subtopicSearch().trim();
      if (!term) {
        return;
      }
      const exact = this.subtopics().find((item) => item.name.toLowerCase() === term.toLowerCase());
      if (exact) {
        this.toggleSubtopic(exact.id);
        this.subtopicSearch.set('');
      } else if (this.canCreateSubtopicFromQuery()) {
        this.triggerCreateSubtopic();
      }
    } else if (event.key === 'Escape') {
      this.subtopicDropdownOpen.set(false);
    }
  }

  protected isSubtopicSelected(id: number): boolean {
    return this.taxonomy().subtopicIds.includes(id);
  }

  protected toggleSubtopic(id: number): void {
    const current = this.taxonomy().subtopicIds;
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    this.taxonomyChange.emit({ subtopicIds: next });
  }

  protected removeSubtopic(id: number): void {
    const next = this.taxonomy().subtopicIds.filter((item) => item !== id);
    this.taxonomyChange.emit({ subtopicIds: next });
  }

  protected triggerCreateSubtopic(): void {
    const term = this.subtopicSearch().trim();
    if (term.length < 2 || this.isCreatingSubtopic()) {
      return;
    }
    this.createSubtopic.emit(term);
    this.subtopicSearch.set('');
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
