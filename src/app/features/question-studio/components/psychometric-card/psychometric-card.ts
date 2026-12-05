import { Component, input } from '@angular/core';
import { PsychometricEstimate } from '../../question-studio.models';

@Component({
  selector: 'app-psychometric-card',
  templateUrl: './psychometric-card.html',
  styleUrl: './psychometric-card.css',
})
export class PsychometricCard {
  readonly estimate = input<PsychometricEstimate | null>(null);
  readonly courseCode = input('');
}
