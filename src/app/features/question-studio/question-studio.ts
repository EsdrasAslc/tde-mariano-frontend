import { isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { firstValueFrom, forkJoin } from 'rxjs';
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
  AlternativeLabel,
  AttachedFile,
  BloomLevel,
  createEmptyAlternatives,
  createInitialDraft,
  DifficultyLevel,
  FORMAT_OPTIONS,
  FreeProofAnswer,
  GuidelineItem,
  NumericalAnswer,
  PsychometricEstimate,
  QuestionAlternative,
  QuestionDraftState,
  QuestionDraftSummary,
  QuestionStudioPayload,
  QuestionTemplateItem,
  StudioSubject,
  StudioSubtopic,
  TaxonomyState,
  ValidationSummary,
} from './question-studio.models';
import { QuestionStudioService } from './question-studio.service';

const DRAFT_STORAGE_KEY = 'academiabank:question-studio:draft:v3';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/svg+xml',
]);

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
export class QuestionStudio implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly studioService = inject(QuestionStudioService);

  private toastTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private readonly objectUrls = new Set<string>();

  protected readonly draft = signal<QuestionDraftState>(this.loadInitialDraft());
  protected readonly subjects = signal<readonly StudioSubject[]>([]);
  protected readonly subtopics = signal<readonly StudioSubtopic[]>([]);
  protected readonly templates = signal<readonly QuestionTemplateItem[]>([]);
  protected readonly myDrafts = signal<readonly QuestionDraftSummary[]>([]);

  protected readonly isLoadingCatalog = signal(false);
  protected readonly isCreatingSubtopic = signal(false);
  protected readonly isSavingTemplate = signal(false);
  protected readonly isBusy = signal(false);
  protected readonly busyLabel = signal('');
  protected readonly draftsMenuOpen = signal(false);

  protected readonly psychometricEstimate = signal<PsychometricEstimate | null>(null);
  protected readonly toast = signal<ToastFeedback | null>(null);

  protected readonly selectedSubject = computed<StudioSubject | null>(() => {
    const id = this.draft().taxonomy.subjectId;
    if (id === null) {
      return null;
    }
    return this.subjects().find((subj) => subj.id === id) ?? null;
  });

  protected readonly formatBadgeLabel = computed(() => {
    const format = this.draft().taxonomy.format;
    return FORMAT_OPTIONS.find((item) => item.value === format)?.badgeLabel ?? 'Múltipla Escolha';
  });

  protected readonly validation = computed<ValidationSummary>(() => {
    const state = this.draft();
    const textsToCheck: string[] = [state.title, state.stem];
    const missing: string[] = [];

    if (state.taxonomy.subjectId === null) {
      missing.push('Selecione a disciplina da questão na Taxonomia Acadêmica.');
    }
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
      taxonomy: state.taxonomy,
      alternatives: state.alternatives,
      freeProof: state.freeProof,
      numerical: state.numerical,
      attachments: state.attachments.map((a) => ({ id: a.id, caption: a.caption, remoteKey: a.remoteKey })),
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
      for (const url of this.objectUrls) {
        URL.revokeObjectURL(url);
      }
      this.objectUrls.clear();
    });
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.loadInitialCatalog();
  }

  private loadInitialCatalog(): void {
    this.isLoadingCatalog.set(true);
    forkJoin({
      subjects: this.studioService.getAllSubjects(),
      subtopics: this.studioService.getAllSubtopics(),
      templates: this.studioService.getQuestionTemplates(),
      myDrafts: this.studioService.getMyDrafts(),
    }).subscribe({
      next: ({ subjects, subtopics, templates, myDrafts }) => {
        this.subjects.set(subjects);
        this.subtopics.set(subtopics);
        this.templates.set(templates);
        this.myDrafts.set(myDrafts);
        this.isLoadingCatalog.set(false);
      },
      error: () => {
        this.isLoadingCatalog.set(false);
        this.showToast('danger', 'Não foi possível carregar disciplinas, subtópicos ou rascunhos.');
      },
    });
  }

  private refreshMyDrafts(): void {
    this.studioService.getMyDrafts().subscribe({
      next: (drafts) => this.myDrafts.set(drafts),
      error: () => {
        // Non-blocking
      },
    });
  }

  protected toggleDraftsMenu(): void {
    this.draftsMenuOpen.update((open) => !open);
  }

  protected onStartNewQuestion(): void {
    this.draftsMenuOpen.set(false);
    this.draft.set(createInitialDraft());
    this.persistLocalBackup(this.draft());
    this.showToast('info', 'Nova questão em branco iniciada.');
  }

  protected onLoadServerDraft(draftId: number): void {
    this.draftsMenuOpen.set(false);
    this.isBusy.set(true);
    this.busyLabel.set('Carregando rascunho...');

    this.studioService.getStudioQuestion(draftId).subscribe({
      next: (payload) => {
        const restored = this.mapPayloadToDraftState(payload);
        this.draft.set(restored);
        this.persistLocalBackup(restored);
        this.isBusy.set(false);
        this.busyLabel.set('');
        this.showToast('success', `Rascunho Q-${draftId} carregado com todos os dados.`);
      },
      error: () => {
        this.isBusy.set(false);
        this.busyLabel.set('');
        this.showToast('danger', 'Não foi possível carregar este rascunho.');
      },
    });
  }

  protected onDeleteServerDraft(draftId: number): void {
    if (isPlatformBrowser(this.platformId)) {
      const confirmed = window.confirm('Excluir permanentemente este rascunho salvo?');
      if (!confirmed) {
        return;
      }
    }

    this.studioService.deleteDraft(draftId).subscribe({
      next: () => {
        this.myDrafts.update((list) => list.filter((item) => item.id !== draftId));
        if (this.draft().questionId === draftId) {
          const fresh = createInitialDraft();
          this.draft.set(fresh);
          this.persistLocalBackup(fresh);
        }
        this.showToast('info', `Rascunho Q-${draftId} excluído.`);
      },
      error: () => {
        this.showToast('danger', 'Não foi possível excluir o rascunho.');
      },
    });
  }

  protected onTitleChange(title: string): void {
    this.updateDraftAndBackup((state) => ({ ...state, title }));
  }

  protected onStemChange(stem: string): void {
    this.updateDraftAndBackup((state) => ({ ...state, stem }));
  }

  protected onCreateSubtopic(name: string): void {
    this.isCreatingSubtopic.set(true);
    this.studioService.createSubtopic(name).subscribe({
      next: (created) => {
        this.subtopics.update((list) => {
          const exists = list.some((item) => item.id === created.id);
          return exists ? list : [...list, created].sort((a, b) => a.name.localeCompare(b.name));
        });
        this.updateDraftAndBackup((state) => {
          const alreadySelected = state.taxonomy.subtopicIds.includes(created.id);
          return {
            ...state,
            taxonomy: {
              ...state.taxonomy,
              subtopicIds: alreadySelected
                ? state.taxonomy.subtopicIds
                : [...state.taxonomy.subtopicIds, created.id],
            },
          };
        });
        this.isCreatingSubtopic.set(false);
        this.showToast('success', `Subtópico "${created.name}" adicionado.`);
      },
      error: () => {
        this.isCreatingSubtopic.set(false);
        this.showToast('danger', 'Não foi possível criar o subtópico.');
      },
    });
  }

  protected onSaveTemplate(payload: {
    readonly name: string;
    readonly category: string;
    readonly description: string;
    readonly body: string;
  }): void {
    this.isSavingTemplate.set(true);
    this.studioService.createQuestionTemplate(payload).subscribe({
      next: (created) => {
        this.templates.update((list) => [created, ...list]);
        this.isSavingTemplate.set(false);
        this.showToast('success', `Modelo "${created.name}" salvo com sucesso.`);
      },
      error: () => {
        this.isSavingTemplate.set(false);
        this.showToast('danger', 'Não foi possível salvar o modelo.');
      },
    });
  }

  protected onDeleteTemplate(templateId: number): void {
    this.studioService.deleteQuestionTemplate(templateId).subscribe({
      next: () => {
        this.templates.update((list) => list.filter((item) => item.id !== templateId));
        this.showToast('info', 'Modelo removido.');
      },
      error: () => {
        this.showToast('danger', 'Não foi possível excluir o modelo.');
      },
    });
  }

  protected onAddFiles(files: readonly File[]): void {
    const accepted: AttachedFile[] = [];
    const rejectedNames: string[] = [];

    for (const file of files) {
      const mime = this.inferMimeType(file);
      if (!ALLOWED_MIME_TYPES.has(mime) || file.size > MAX_IMAGE_BYTES) {
        rejectedNames.push(file.name);
        continue;
      }

      const previewUrl = isPlatformBrowser(this.platformId) ? URL.createObjectURL(file) : '';
      if (previewUrl) {
        this.objectUrls.add(previewUrl);
      }

      accepted.push({
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        contentType: mime,
        sizeBytes: file.size,
        sizeLabel: this.formatFileSize(file.size),
        status: 'staged',
        caption: '',
        previewUrl,
        file,
      });
    }

    if (accepted.length > 0) {
      this.draft.update((state) => ({
        ...state,
        attachments: [...state.attachments, ...accepted],
      }));
      this.showToast(
        'info',
        `${accepted.length} figura(s) adicionada(s) localmente. O envio ao bucket ocorre ao Salvar ou Enviar.`,
      );
    }

    if (rejectedNames.length > 0) {
      this.showToast(
        'danger',
        `Arquivo(s) ignorado(s) (apenas PNG, JPG, WEBP ou SVG até 5MB): ${rejectedNames.join(', ')}`,
      );
    }
  }

  protected onUpdateAttachmentCaption(payload: {
    readonly id: string;
    readonly caption: string;
  }): void {
    this.updateDraftAndBackup((state) => ({
      ...state,
      attachments: state.attachments.map((att) =>
        att.id === payload.id ? { ...att, caption: payload.caption } : att,
      ),
    }));
  }

  protected onRemoveAttachment(attachmentId: string): void {
    const target = this.draft().attachments.find((item) => item.id === attachmentId);
    if (target) {
      if (target.previewUrl && this.objectUrls.has(target.previewUrl)) {
        URL.revokeObjectURL(target.previewUrl);
        this.objectUrls.delete(target.previewUrl);
      }
      if (target.status === 'uploaded' && target.remoteKey) {
        this.studioService.deleteMedia(target.remoteKey).subscribe({
          error: () => {
            // Best-effort cleanup
          },
        });
      }
    }

    this.updateDraftAndBackup((state) => ({
      ...state,
      attachments: state.attachments.filter((item) => item.id !== attachmentId),
    }));
  }

  protected onSelectSingleKey(optionId: string): void {
    this.updateDraftAndBackup((state) => ({
      ...state,
      alternatives: state.alternatives.map((alt) => ({
        ...alt,
        isCorrect: alt.id === optionId,
      })),
    }));
  }

  protected onToggleMultiKey(optionId: string): void {
    this.updateDraftAndBackup((state) => ({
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
    this.updateDraftAndBackup((state) => ({
      ...state,
      alternatives: state.alternatives.map((alt) =>
        alt.id === payload.id ? { ...alt, [payload.field]: payload.value } : alt,
      ),
    }));
  }

  protected onUpdateFreeProof(patch: Partial<FreeProofAnswer>): void {
    this.updateDraftAndBackup((state) => ({
      ...state,
      freeProof: { ...state.freeProof, ...patch },
    }));
  }

  protected onUpdateNumerical(patch: Partial<NumericalAnswer>): void {
    this.updateDraftAndBackup((state) => ({
      ...state,
      numerical: { ...state.numerical, ...patch },
    }));
  }

  protected onTaxonomyChange(patch: Partial<TaxonomyState>): void {
    this.updateDraftAndBackup((state) => {
      const nextTaxonomy = { ...state.taxonomy, ...patch };
      let nextAlternatives = state.alternatives;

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

  protected async onSaveDraft(): Promise<void> {
    if (this.isBusy()) {
      return;
    }

    this.isBusy.set(true);
    this.busyLabel.set('Enviando figuras ao RustFS e salvando rascunho...');

    try {
      const syncedAttachments = await this.uploadStagedAttachments();
      const current = { ...this.draft(), attachments: syncedAttachments };
      this.draft.set(current);

      const payload = this.buildStudioPayload(current);
      const saved = await firstValueFrom(this.studioService.saveDraft(payload, current.questionId));
      const updatedState = this.mapPayloadToDraftState(saved);

      this.draft.set(updatedState);
      this.persistLocalBackup(updatedState);
      this.refreshMyDrafts();

      this.showToast('success', `Rascunho Q-${saved.id} salvo no servidor com todos os dados.`);
    } catch {
      this.showToast('danger', 'Erro ao salvar rascunho no servidor. Tente novamente.');
    } finally {
      this.isBusy.set(false);
      this.busyLabel.set('');
    }
  }

  protected onDiscard(): void {
    if (isPlatformBrowser(this.platformId)) {
      const confirmed = window.confirm(
        'Limpar o editor atual e descartar alterações locais não salvas?',
      );
      if (!confirmed) {
        return;
      }
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    }

    this.draft.set(createInitialDraft());
    this.showToast('info', 'Editor limpo e restaurado para uma nova questão.');
  }

  protected async onSubmitForReview(): Promise<void> {
    if (this.isBusy()) {
      return;
    }
    if (!this.validation().isValid) {
      this.showToast('danger', 'Corrija os requisitos indicados no banner de validação antes de enviar.');
      return;
    }

    this.isBusy.set(true);
    this.busyLabel.set('Enviando figuras ao RustFS e submetendo para revisão...');

    try {
      const syncedAttachments = await this.uploadStagedAttachments();
      const current = { ...this.draft(), attachments: syncedAttachments };
      this.draft.set(current);

      const payload = this.buildStudioPayload(current);
      const submitted = await firstValueFrom(
        this.studioService.submitQuestion(payload, current.questionId),
      );

      if (isPlatformBrowser(this.platformId)) {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      }

      const fresh = createInitialDraft();
      this.draft.set(fresh);
      this.refreshMyDrafts();

      this.showToast(
        'success',
        `Questão Q-${submitted.id} enviada para revisão com todas as informações preservadas!`,
      );
    } catch {
      this.showToast('danger', 'Não foi possível enviar a questão para revisão. Verifique os campos.');
    } finally {
      this.isBusy.set(false);
      this.busyLabel.set('');
    }
  }

  private async uploadStagedAttachments(): Promise<readonly AttachedFile[]> {
    const currentAttachments = this.draft().attachments;
    const result: AttachedFile[] = [];

    for (const att of currentAttachments) {
      if (att.status === 'staged' && att.file) {
        const uploaded = await firstValueFrom(this.studioService.uploadMedia(att.file));
        if (att.previewUrl && this.objectUrls.has(att.previewUrl)) {
          URL.revokeObjectURL(att.previewUrl);
          this.objectUrls.delete(att.previewUrl);
        }
        result.push({
          id: att.id,
          name: uploaded.fileName,
          contentType: uploaded.contentType,
          sizeBytes: uploaded.size,
          sizeLabel: this.formatFileSize(uploaded.size),
          status: 'uploaded',
          caption: att.caption,
          previewUrl: uploaded.url,
          remoteKey: uploaded.key,
          remoteUrl: uploaded.url,
        });
      } else {
        result.push(att);
      }
    }

    return result;
  }

  private buildStudioPayload(state: QuestionDraftState): QuestionStudioPayload {
    return {
      id: state.questionId,
      title: state.title,
      stem: state.stem,
      subjectId: state.taxonomy.subjectId,
      subtopicIds: [...state.taxonomy.subtopicIds],
      bloomLevel: state.taxonomy.bloomLevel,
      difficulty: state.taxonomy.difficulty,
      format: state.taxonomy.format,
      alternatives: state.alternatives.map((alt) => ({
        label: alt.label,
        expression: alt.expression,
        rationale: alt.rationale,
        isCorrect: alt.isCorrect,
      })),
      freeProof: { ...state.freeProof },
      numerical: { ...state.numerical },
      attachments: state.attachments
        .filter((att) => att.status === 'uploaded' && att.remoteKey && att.remoteUrl)
        .map((att) => ({
          clientId: att.id,
          fileName: att.name,
          contentType: att.contentType,
          sizeBytes: att.sizeBytes,
          caption: att.caption,
          storageKey: att.remoteKey!,
          url: att.remoteUrl!,
        })),
    };
  }

  private mapPayloadToDraftState(payload: QuestionStudioPayload): QuestionDraftState {
    const baseAlts = createEmptyAlternatives();
    const mappedAlts: QuestionAlternative[] = baseAlts.map((emptyAlt, idx) => {
      const incoming = payload.alternatives?.[idx];
      if (!incoming) {
        return emptyAlt;
      }
      const label = (incoming.label || emptyAlt.label) as AlternativeLabel;
      return {
        id: `opt-${label.toLowerCase()}`,
        label,
        expression: incoming.expression ?? '',
        rationale: incoming.rationale ?? '',
        isCorrect: Boolean(incoming.isCorrect),
      };
    });

    const mappedAttachments: AttachedFile[] = (payload.attachments ?? []).map((att) => ({
      id: att.clientId,
      name: att.fileName,
      contentType: att.contentType,
      sizeBytes: att.sizeBytes,
      sizeLabel: this.formatFileSize(att.sizeBytes),
      status: 'uploaded',
      caption: att.caption ?? '',
      previewUrl: att.url,
      remoteKey: att.storageKey,
      remoteUrl: att.url,
    }));

    const uid = payload.id ? `Q-${String(payload.id).padStart(4, '0')}` : '';

    return {
      questionId: payload.id ?? null,
      status: payload.status === 'await_revision' ? 'await_revision' : 'draft',
      stemId: uid,
      uid,
      title: payload.title ?? '',
      stem: payload.stem ?? '',
      attachments: mappedAttachments,
      alternatives: mappedAlts,
      freeProof: {
        expectedSolution: payload.freeProof?.expectedSolution ?? '',
        gradingRubric: payload.freeProof?.gradingRubric ?? '',
      },
      numerical: {
        expectedValue: payload.numerical?.expectedValue ?? '',
        tolerance: payload.numerical?.tolerance ?? '',
        unit: payload.numerical?.unit ?? '',
      },
      taxonomy: {
        subjectId: payload.subjectId ?? null,
        subtopicIds: payload.subtopicIds ?? [],
        bloomLevel: (payload.bloomLevel as BloomLevel) || 'remember',
        difficulty: (payload.difficulty as DifficultyLevel) || 'medium',
        format: payload.format || 'single-choice',
      },
      savedAtLabel: this.buildSavedLabel(payload.updatedAt),
      sessionId: uid ? `Banco • ${uid}` : '',
    };
  }

  private updateDraftAndBackup(updater: (state: QuestionDraftState) => QuestionDraftState): void {
    this.draft.update(updater);
    this.persistLocalBackup(this.draft());
  }

  private persistLocalBackup(state: QuestionDraftState): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    try {
      const serializable: QuestionDraftState = {
        ...state,
        attachments: state.attachments
          .filter((att) => att.status === 'uploaded' && att.remoteUrl)
          .map(({ file: _file, ...rest }) => rest),
      };
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // Ignore quota errors
    }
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
        attachments: (parsed.attachments ?? []).filter((a) => a.status === 'uploaded' && a.remoteUrl),
      };
    } catch {
      return createInitialDraft();
    }
  }

  private buildSavedLabel(isoDate?: string | null): string {
    if (!isPlatformBrowser(this.platformId)) {
      return 'Rascunho salvo';
    }
    const date = isoDate ? new Date(isoDate) : new Date();
    const formatter = new Intl.DateTimeFormat('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `Rascunho salvo às ${formatter.format(date)}`;
  }

  protected formatDraftDate(isoDate: string | null): string {
    if (!isoDate) {
      return 'Recente';
    }
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoDate));
  }

  private inferMimeType(file: File): string {
    if (file.type) {
      return file.type.toLowerCase();
    }
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.svg')) return 'image/svg+xml';
    if (lower.endsWith('.png')) return 'image/png';
    if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
    if (lower.endsWith('.webp')) return 'image/webp';
    return '';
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
    }, 4000);
  }
}
