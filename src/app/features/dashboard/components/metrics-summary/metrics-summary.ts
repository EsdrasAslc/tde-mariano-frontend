import { Component, computed, input } from '@angular/core';
import { CardBox } from '../../../../components/card-box/card-box';

interface AssessmentMetric {
  label: string;
  count: number;
  tone: 'tertiary' | 'secondary' | 'error' | 'muted';
}

@Component({
  selector: 'app-metrics-summary',
  imports: [CardBox],
  templateUrl: './metrics-summary.html',
  styleUrl: './metrics-summary.css',
})
export class MetricsSummary {
  readonly approvedQuestions = input(0);
  readonly needsRevisionQuestions = input(0);
  readonly rejectedQuestions = input(0);
  readonly draftQuestions = input(0);

  protected readonly assessments = computed<readonly AssessmentMetric[]>(() => [
    { label: 'Em Revisão', count: this.needsRevisionQuestions(), tone: 'tertiary' },
    { label: 'Aprovadas', count: this.approvedQuestions(), tone: 'secondary' },
    { label: 'Rejeitadas', count: this.rejectedQuestions(), tone: 'error' },
    { label: 'Rascunho', count: this.draftQuestions(), tone: 'muted' },
  ]);

  protected readonly vaultQueueCount = computed(
    () => this.needsRevisionQuestions() + this.rejectedQuestions(),
  );

  protected readonly approvedPercent = computed(() => {
    const total = this.approvedQuestions() + this.vaultQueueCount();
    if (total === 0) {
      return 0;
    }
    return Math.round((this.approvedQuestions() / total) * 100);
  });

  protected readonly revisionPercent = computed(() => {
    const total = this.approvedQuestions() + this.vaultQueueCount();
    if (total === 0) {
      return 0;
    }
    return 100 - this.approvedPercent();
  });
}
