import { Component } from '@angular/core';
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
  protected readonly assessments: readonly AssessmentMetric[] = [
    { label: 'Em Revisão', count: 4, tone: 'tertiary' },
    { label: 'Aprovadas', count: 12, tone: 'secondary' },
    { label: 'Rejeitadas', count: 1, tone: 'error' },
    { label: 'Rascunho', count: 2, tone: 'muted' },
  ];

  protected readonly approvedQuestions = 38;
  protected readonly needsRevisionQuestions = 3;
  protected readonly approvedPercent = Math.round(
    (this.approvedQuestions / (this.approvedQuestions + this.needsRevisionQuestions)) * 100,
  );
  protected readonly revisionPercent = 100 - this.approvedPercent;
}

