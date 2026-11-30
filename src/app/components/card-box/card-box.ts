import { Component, input } from '@angular/core';

@Component({
  selector: 'app-card-box',
  templateUrl: './card-box.html',
  styleUrl: './card-box.css',
})
export class CardBox {
  readonly title = input.required<string>();
  readonly icon = input<string>();
}

