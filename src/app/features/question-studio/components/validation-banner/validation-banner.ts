import { Component, input } from '@angular/core';
import { ValidationSummary } from '../../question-studio.models';

@Component({
  selector: 'app-validation-banner',
  templateUrl: './validation-banner.html',
  styleUrl: './validation-banner.css',
})
export class ValidationBanner {
  readonly validation = input.required<ValidationSummary>();
}

