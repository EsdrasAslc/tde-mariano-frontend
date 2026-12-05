import { isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, inject, PLATFORM_ID, signal } from '@angular/core';
import { Footer } from '../../components/footer/footer';
import { Header } from '../../components/header/header';
import { AlternativesBuilder } from './components/alternatives-builder/alternatives-builder';
import { GuidelinesCard } from './components/guidelines-card/guidelines-card';
import { PsychometricCard } from './components/psychometric-card/psychometric-card';
import { QuestionTitleCard } from './components/question-title-card/question-title-card';
import { StemEditor } from './components/stem-editor/stem-editor';
import { StudioActionBar } from './components/studio-action-bar/studio-action-bar';
import { StudioBreadcrumb } from './components/studio-breadcrumb/studio-breadcrumb';
import { TaxonomyPanel } from './components/taxonomy-panel/taxonomy-panel';
import { ValidationBanner } from './components/validation-banner/validation-banner';
import { computeDeterministicHash, validateKatexTexts } from './markdown-latex.util';
import {
  AttachedFile,
  createInitialDraft,
  DepartmentCatalogItem,
  FORMAT_OPTIONS,
  FreeProofAnswer,
  GuidelineItem,
  NumericalAnswer,
  PsychometricEstimate,
  QuestionDraftState,
  TaxonomyState,
  ValidationSummary,
} from './question-studio.models';

const DRAFT_STORAGE_KEY = 'academiabank:question-studio:draft:v2';

interface ToastFeedback {
  readonly kind: 'success' | 'info' | 'danger';
  readonly message: string;
}

@Component({
  selector: 'app-question-studio',
  imports: [
    Header,
    Footer,
    StudioBreadcrumb,
    QuestionTitleCard,
    StemEditor,
    AlternativesBuilder,
    ValidationBanner,
    TaxonomyPanel,
    PsychometricCard,
    GuidelinesCard,
    StudioActionBar,
  ],
  templateUrl: './question-studio.html',
  styleUrl: './question-studio.css',
})
export class QuestionStudio {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private toastTimeoutId: ReturnType<typeof setTimeout> | null = null;

  protected readonly draft = signal<QuestionDraftState>(this.loadInitialDraft());
  protected readonly departments = signal<readonly DepartmentCatalogItem[]>([]);
  protected readonly psychometricEstimate = signal<PsychometricEstimate | null>(null);
  protected readonly toast = signal<ToastFeedback | null>(null);

  protected readonly selectedDepartment = computed<DepartmentCatalogItem | null>(() => {
    const id = this.draft().taxonomy.departmentId;
    if (!id) {
      return null;
    }
    return this.departments().find((dept) => dept.id === id) ?? null;
  });

  protected readonly formatBadgeLabel = computed(() => {
    const format = this.draft().taxonomy.format;
    return FORMAT_OPTIONS.find((item) => item.value === format)?.badgeLabel ?? 'Múltipla Escolha';
  });

  protected readonly validation = computed<ValidationSummary>(() => {
    const state = this.draft();
    const textsToCheck: string[] = [state.title, state.stem];
    const missing: string[] = [];

    if (!state.title.trim()) {
      missing.push('Informe o título da questão.');
    }
    if (!state.stem.trim()) {
      missing.push('Escreva o enunciado da questão.');
    }

    switch (state.taxonomy.format) {
      case 'single-choice':
      case 'multi-select': {
        for (const alt of state.alternatives) {
          textsToCheck.push(alt.expression, alt.rationale);
        }
        const emptyAlts = state.alternatives.filter((alt) => !alt.expression.trim());
        if (emptyAlts.length > 0) {
          missing.push(`Preencha o conteúdo de todas as 5 alternativas (${emptyAlts.length} vazia(s)).`);
        }
        const correctCount = state.alternatives.filter((alt) => alt.isCorrect).length;
        if (state.taxonomy.format === 'single-choice' && correctCount !== 1) {
          missing.push('Selecione exatamente 1 alternativa como gabarito oficial.');
        }
        if (state.taxonomy.format === 'multi-select' && correctCount < 1) {
          missing.push('Selecione pelo menos 1 alternativa correta.');
        }
        break;
      }
      case 'free-proof':
        textsToCheck.push(state.freeProof.expectedSolution, state.freeProof.gradingRubric);
        if (!state.freeProof.expectedSolution.trim()) {
          missing.push('Informe a solução esperada para a questão discursiva.');
        }
        break;
      case 'numerical':
        if (!state.numerical.expectedValue.trim()) {
          missing.push('Informe o valor numérico esperado.');
        }
        break;
    }

    const katexErrors = validateKatexTexts(textsToCheck);
    const hashPayload = JSON.stringify({
      title: state.title,
      stem: state.stem,
      format: state.taxonomy.format,
      alternatives: state.alternatives,
      freeProof: state.freeProof,
      numerical: state.numerical,
    });

    return {
      isValid: katexErrors.length === 0 && missing.length === 0,
      katexErrors,
      missingRequirements: missing,
      contentHash: computeDeterministicHash(hashPayload),
    };
  });

  protected readonly guidelines = computed<readonly GuidelineItem[]>(() => {
    const state = this.draft();
    const isChoice =
      state.taxonomy.format === 'single-choice' || state.taxonomy.format === 'multi-select';

    const allDistractorsHaveRationale = isChoice
      ? state.alternatives.every((alt) => alt.rationale.trim().length > 0)
      : state.taxonomy.format === 'free-proof'
        ? state.freeProof.gradingRubric.trim().length > 0
        : state.numerical.tolerance.trim().length > 0;

    return [
      {
        id: 'guide-rationale',
        text: isChoice
          ? 'Todos os distratores devem possuir justificativa pedagógica identificável.'
          : 'Critérios de correção ou tolerância devem estar explicitados.',
        passed: allDistractorsHaveRationale,
      },
      {
        id: 'guide-katex',
        text: 'Restrições matemáticas e fórmulas LaTeX válidas sem erros de delimitador.',
        passed: this.validation().katexErrors.length === 0 && state.stem.trim().length > 0,
      },
      {
        id: 'guide-attachment',
        text: 'Anexos técnicos ou diagramas vinculados quando aplicável ao enunciado.',
        passed: state.attachments.length > 0,
      },
    ];
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.toastTimeoutId !== null) {
        clearTimeout(this.toastTimeoutId);
      }
    });
  }

  protected onTitleChange(title: string): void {
    this.draft.update((state) => ({ ...state, title }));
  }

  protected onStemChange(stem: string): void {
    this.draft.update((state) => ({ ...state, stem }));
  }

  protected onAddFiles(files: readonly File[]): void {
    const nextAttachments: AttachedFile[] = files.map((file, idx) => ({
      id: `att-${file.name}-${file.size}-${idx}`,
      name: file.name,
      sizeLabel: this.formatFileSize(file.size),
      status: 'staged',
    }));

    this.draft.update((state) => ({
      ...state,
      attachments: [...state.attachments, ...nextAttachments],
    }));

    this.showToast('info', `${files.length} arquivo(s) anexado(s) ao rascunho.`);
  }

  protected onRemoveAttachment(attachmentId: string): void {
    this.draft.update((state) => ({
      ...state,
      attachments: state.attachments.filter((item) => item.id !== attachmentId),
    }));
  }

  protected onSelectSingleKey(optionId: string): void {
    this.draft.update((state) => ({
      ...state,
      alternatives: state.alternatives.map((alt) => ({
        ...alt,
        isCorrect: alt.id === optionId,
      })),
    }));
  }

  protected onToggleMultiKey(optionId: string): void {
    this.draft.update((state) => ({
      ...state,
      alternatives: state.alternatives.map((alt) =>
        alt.id === optionId ? { ...alt, isCorrect: !alt.isCorrect } : alt,
      ),
    }));
  }

  protected onUpdateAlternative(payload: {
    readonly id: string;
    readonly field: 'expression' | 'rationale';
    readonly value: string;
  }): void {
    this.draft.update((state) => ({
      ...state,
      alternatives: state.alternatives.map((alt) =>
        alt.id === payload.id ? { ...alt, [payload.field]: payload.value } : alt,
      ),
    }));
  }

  protected onUpdateFreeProof(patch: Partial<FreeProofAnswer>): void {
    this.draft.update((state) => ({
      ...state,
      freeProof: { ...state.freeProof, ...patch },
    }));
  }

  protected onUpdateNumerical(patch: Partial<NumericalAnswer>): void {
    this.draft.update((state) => ({
      ...state,
      numerical: { ...state.numerical, ...patch },
    }));
  }

  protected onTaxonomyChange(patch: Partial<TaxonomyState>): void {
    this.draft.update((state) => {
      const nextTaxonomy = { ...state.taxonomy, ...patch };
      let nextAlternatives = state.alternatives;

      // Ensure single-choice never retains more than one selected key when switching back from multi-select
      if (patch.format === 'single-choice') {
        let seenCorrect = false;
        nextAlternatives = state.alternatives.map((alt) => {
          if (alt.isCorrect && !seenCorrect) {
            seenCorrect = true;
            return alt;
          }
          return { ...alt, isCorrect: false };
        });
      }

      return {
        ...state,
        taxonomy: nextTaxonomy,
        alternatives: nextAlternatives,
      };
    });
  }

  protected onSaveDraft(): void {
    const savedAtLabel = this.buildSavedLabel();
    const updatedState: QuestionDraftState = {
      ...this.draft(),
      savedAtLabel,
    };

    this.draft.set(updatedState);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(updatedState));
    }

    const shortHash = this.validation().contentHash.slice(0, 8);
    this.showToast('success', `Rascunho salvo localmente (Hash: ${shortHash}...).`);
  }

  protected onDiscard(): void {
    if (isPlatformBrowser(this.platformId)) {
      const confirmed = window.confirm(
        'Descartar todas as alterações não enviadas e restaurar o modelo inicial?',
      );
      if (!confirmed) {
        return;
      }
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    }

    this.draft.set(createInitialDraft());
    this.showToast('info', 'Rascunho descartado e restaurado para o estado inicial.');
  }

  protected onSubmitForReview(): void {
    if (!this.validation().isValid) {
      this.showToast('danger', 'Corrija os erros indicados no banner de validação antes de enviar.');
      return;
    }

    this.onSaveDraft();
    const label = this.draft().uid || this.draft().title || 'Nova questão';
    this.showToast(
      'success',
      `Questão "${label}" validada e pronta para envio à fila de moderação acadêmica.`,
    );
  }

  private loadInitialDraft(): QuestionDraftState {
    if (!isPlatformBrowser(this.platformId)) {
      return createInitialDraft();
    }

    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) {
        return createInitialDraft();
      }
      const parsed = JSON.parse(raw) as Partial<QuestionDraftState>;
      const fallback = createInitialDraft();
      return {
        ...fallback,
        ...parsed,
        taxonomy: { ...fallback.taxonomy, ...(parsed.taxonomy ?? {}) },
        freeProof: { ...fallback.freeProof, ...(parsed.freeProof ?? {}) },
        numerical: { ...fallback.numerical, ...(parsed.numerical ?? {}) },
      };
    } catch {
      return createInitialDraft();
    }
  }

  private buildSavedLabel(): string {
    if (!isPlatformBrowser(this.platformId)) {
      return 'Rascunho salvo';
    }
    const formatter = new Intl.DateTimeFormat('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `Rascunho salvo às ${formatter.format(Date.now())}`;
  }

  private formatFileSize(bytes: number): string {
    if (bytes < 1024) {
      return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
      return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  private showToast(kind: ToastFeedback['kind'], message: string): void {
    this.toast.set({ kind, message });
    if (this.toastTimeoutId !== null) {
      clearTimeout(this.toastTimeoutId);
    }
    this.toastTimeoutId = setTimeout(() => {
      this.toast.set(null);
      this.toastTimeoutId = null;
    }, 3500);
  }
}

