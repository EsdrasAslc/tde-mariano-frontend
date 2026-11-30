import { Component, input } from '@angular/core';

@Component({
  selector: 'app-daily-contribution-banner',
  templateUrl: './daily-contribution-banner.html',
  styleUrl: './daily-contribution-banner.css',
})
export class DailyContributionBanner {
  readonly missionText = input('Revise 2 questões em Banco de Dados (1/2 concluídas)');
  readonly streakDays = input(5);
}

