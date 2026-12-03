import { Component, computed, input } from '@angular/core';
import {
  DifficultyLevel,
  PSYCHOMETRIC_BY_DIFFICULTY,
} from '../../question-studio.models';

@Component({
  selector: 'app-psychometric-card',
  templateUrl: './psychometric-card.html',
  styleUrl: './psychometric-card.css',
})
export class PsychometricCard {
  readonly difficulty = input.required<DifficultyLevel>();
  readonly courseCode = input.required<string>();

  protected readonly estimate = computed(
    () => PSYCHOMETRIC_BY_DIFFICULTY[this.difficulty()],
  );
}

