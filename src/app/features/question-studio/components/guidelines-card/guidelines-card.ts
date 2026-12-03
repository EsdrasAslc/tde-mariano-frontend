import { Component, input } from '@angular/core';
import { GuidelineItem } from '../../question-studio.models';

@Component({
  selector: 'app-guidelines-card',
  templateUrl: './guidelines-card.html',
  styleUrl: './guidelines-card.css',
})
export class GuidelinesCard {
  readonly guidelines = input.required<readonly GuidelineItem[]>();
}

