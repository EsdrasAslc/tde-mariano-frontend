import { Component, computed, inject, input, output } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { renderMarkdownWithKatex } from '../../markdown-latex.util';
import {
  AssessmentFormat,
  FreeProofAnswer,
  NumericalAnswer,
  QuestionAlternative,
} from '../../question-studio.models';

@Component({
  selector: 'app-alternatives-builder',
  templateUrl: './alternatives-builder.html',
  styleUrl: './alternatives-builder.css',
})
export class AlternativesBuilder {
  private readonly sanitizer = inject(DomSanitizer);

  readonly format = input.required<AssessmentFormat>();
  readonly alternatives = input.required<readonly QuestionAlternative[]>();
  readonly freeProof = input.required<FreeProofAnswer>();
  readonly numerical = input.required<NumericalAnswer>();

  readonly selectSingleKey = output<string>();
  readonly toggleMultiKey = output<string>();
  readonly updateAlternative = output<{
    readonly id: string;
    readonly field: 'expression' | 'rationale';
    readonly value: string;
  }>();
  readonly updateFreeProof = output<Partial<FreeProofAnswer>>();
  readonly updateNumerical = output<Partial<NumericalAnswer>>();

  protected readonly selectedKeysCount = computed(
    () => this.alternatives().filter((alt) => alt.isCorrect).length,
  );

  protected readonly headerTitle = computed(() => {
    switch (this.format()) {
      case 'single-choice':
        return 'Mesa de Alternativas — Múltipla Escolha [A–E]';
      case 'multi-select':
        return 'Mesa de Alternativas — Múltipla Seleção [A–E]';
      case 'free-proof':
        return 'Resposta Esperada e Rubrica de Correção';
      case 'numerical':
        return 'Gabarito Numérico com Tolerância';
    }
  });

  protected readonly headerSubtitle = computed(() => {
    switch (this.format()) {
      case 'single-choice':
        return 'Especifique 5 alternativas distintas e marque exatamente 1 gabarito oficial verificado.';
      case 'multi-select':
        return 'Especifique 5 alternativas e marque todas as opções válidas como gabarito oficial.';
      case 'free-proof':
        return 'Defina a derivação simbólica esperada (Markdown/LaTeX) e os critérios de pontuação.';
      case 'numerical':
        return 'Informe o valor numérico de referência, a margem de tolerância aceita e a unidade física.';
    }
  });

  protected readonly statusBadgeLabel = computed(() => {
    switch (this.format()) {
      case 'single-choice':
      case 'multi-select': {
        const count = this.selectedKeysCount();
        if (count === 0) {
          return 'Nenhum gabarito selecionado';
        }
        return count === 1 ? '1 Gabarito Selecionado' : `${count} Gabaritos Selecionados`;
      }
      case 'free-proof':
        return this.freeProof().expectedSolution.trim()
          ? 'Rubrica Preenchida'
          : 'Rubrica Pendente';
      case 'numerical':
        return this.numerical().expectedValue.trim()
          ? `Alvo: ${this.numerical().expectedValue} ± ${this.numerical().tolerance || '0'}`
          : 'Valor Pendente';
    }
  });

  protected readonly isStatusHealthy = computed(() => {
    switch (this.format()) {
      case 'single-choice':
        return this.selectedKeysCount() === 1;
      case 'multi-select':
        return this.selectedKeysCount() >= 1;
      case 'free-proof':
        return this.freeProof().expectedSolution.trim().length > 0;
      case 'numerical':
        return this.numerical().expectedValue.trim().length > 0;
    }
  });

  protected renderPreview(expression: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(renderMarkdownWithKatex(expression));
  }

  protected onAlternativeField(
    id: string,
    field: 'expression' | 'rationale',
    event: Event,
  ): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.updateAlternative.emit({ id, field, value: target.value });
    }
  }

  protected onFreeProofField(field: keyof FreeProofAnswer, event: Event): void {
    const target = event.target;
    if (target instanceof HTMLTextAreaElement) {
      this.updateFreeProof.emit({ [field]: target.value });
    }
  }

  protected onNumericalField(field: keyof NumericalAnswer, event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.updateNumerical.emit({ [field]: target.value });
    }
  }
}

