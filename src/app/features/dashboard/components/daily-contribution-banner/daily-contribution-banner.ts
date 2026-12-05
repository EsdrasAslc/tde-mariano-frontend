import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-daily-contribution-banner',
  imports: [RouterLink],
  templateUrl: './daily-contribution-banner.html',
  styleUrl: './daily-contribution-banner.css',
})
export class DailyContributionBanner {
  readonly missionText = input('Carregando meta diária...');
  readonly streakDays = input(0);
  readonly completed = input(false);

  protected readonly streakLabel = computed(() => {
    const days = this.streakDays();
    if (days <= 0) {
      return 'Comece sua sequência hoje';
    }
    return days === 1 ? 'Sequência ativa de 1 dia 🔥' : `Sequência ativa de ${days} dias 🔥`;
  });
}
