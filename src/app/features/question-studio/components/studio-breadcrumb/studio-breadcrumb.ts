import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-studio-breadcrumb',
  imports: [RouterLink],
  templateUrl: './studio-breadcrumb.html',
  styleUrl: './studio-breadcrumb.css',
})
export class StudioBreadcrumb {
  readonly university = input('Unifan');
  readonly stemId = input.required<string>();
  readonly statusLabel = input('Modo de Autoria Ativo');
  readonly schemaVersion = input('v2.4-strict');
}

