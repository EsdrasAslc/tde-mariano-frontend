import { isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { firstValueFrom, forkJoin } from 'rxjs';
import { Footer } from '../../components/footer/footer';
import { Header } from '../../components/header/header';
import { computeDeterministicHash } from '../question-studio/markdown-latex.util';
import { AssessmentFormat, BloomLevel, DifficultyLevel } from '../question-studio/question-studio.models';
import {
  EXAM_TYPE_OPTIONS,
  ExamAssemblyPayload,
  ExamCatalogItem,
  ExamConfig,
  ExamStatusValue,
  ExamSummaryItem,
  ExamTypeValue,
  SHIFT_OPTIONS,
  StagedExamQuestion,
  VaultQuestion,
  VaultStatusTab,
} from './exam-assembly.models';
import { ExamAssemblyService } from './exam-assembly.service';

const PAGE_SIZE = 5;

interface ToastFeedback {
  readonly kind: 'success' | 'info' | 'danger';
  readonly message: string;
}

@Component({
  selector: 'app-exam-assembly',
  imports: [Header, Footer],
  templateUrl: './exam-assembly.html',
  styleUrl: './exam-assembly.css',
})
export class ExamAssembly implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly examService = inject(ExamAssemblyService);
  private toastTimeoutId: ReturnType<typeof setTimeout> | null = null;

  protected readonly shiftOptions = SHIFT_OPTIONS;
  protected readonly examTypeOptions = EXAM_TYPE_OPTIONS;

  protected readonly catalog = signal<readonly ExamCatalogItem[]>([]);
  protected readonly vaultQuestions = signal<readonly VaultQuestion[]>([]);
  protected readonly myExams = signal<readonly ExamSummaryItem[]>([]);

  protected readonly isLoadingCatalog = signal(false);
  protected readonly isLoadingVault = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly myExamsOpen = signal(false);

  protected readonly examId = signal<number | null>(null);
  protected readonly examStatus = signal<ExamStatusValue>('DRAFT');
  protected readonly config = signal<ExamConfig>({
    courseId: null,
    subjectId: null,
    cohort: '',
    shift: SHIFT_OPTIONS[0],
    targetDate: '',
    examType: 'AV1',
    maxScore: 100,
  });

  protected readonly stagedItems = signal<readonly StagedExamQuestion[]>([]);

  protected readonly activeVaultTab = signal<VaultStatusTab>('approved');
  protected readonly searchQuery = signal('');
  protected readonly selectedTopic = signal('Todos');
  protected readonly selectedDifficulty = signal<'all' | DifficultyLevel>('all');
  protected readonly currentPage = signal(1);

  protected readonly isDirty = signal(false);
  protected readonly draggedIndex = signal<number | null>(null);
  protected readonly dragOverIndex = signal<number | null>(null);
  protected readonly savedAtLabel = signal('Ainda não salva');
  protected readonly previewModalOpen = signal(false);
  protected readonly toast = signal<ToastFeedback | null>(null);

  protected readonly isLocked = computed(
    () => this.examStatus() === 'SUBMITTED' || this.examStatus() === 'APPROVED',
  );

  protected readonly selectedCatalogItem = computed<ExamCatalogItem | null>(() => {
    const { courseId, subjectId } = this.config();
    if (courseId === null || subjectId === null) {
      return null;
    }
    return (
      this.catalog().find((c) => c.courseId === courseId && c.subjectId === subjectId) ?? null
    );
  });

  protected readonly selectedCatalogKey = computed(() => {
    const { courseId, subjectId } = this.config();
    return courseId !== null && subjectId !== null ? `${courseId}:${subjectId}` : '';
  });

  protected readonly stagedIdsSet = computed(
    () => new Set(this.stagedItems().map((item) => item.question.id)),
  );

  protected readonly topicOptions = computed<readonly string[]>(() => {
    const set = new Set<string>();
    for (const q of this.vaultQuestions()) {
      for (const sub of q.subtopics) {
        set.add(sub);
      }
    }
    return ['Todos', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  });

  protected readonly vaultCounts = computed(() => {
    const all = this.vaultQuestions();
    return {
      approved: all.filter((q) => q.status === 'approved').length,
      reject: all.filter((q) => q.status === 'reject').length,
      await_revision: all.filter((q) => q.status === 'await_revision').length,
    };
  });

  protected readonly filteredVaultQuestions = computed<readonly VaultQuestion[]>(() => {
    const tab = this.activeVaultTab();
    const query = this.searchQuery().trim().toLowerCase();
    const topic = this.selectedTopic();
    const diff = this.selectedDifficulty();

    return this.vaultQuestions().filter((q) => {
      if (q.status !== tab) {
        return false;
      }
      if (topic !== 'Todos' && !q.subtopics.includes(topic)) {
        return false;
      }
      if (diff !== 'all' && q.difficulty !== diff) {
        return false;
      }
      if (query) {
        const haystack = `${q.uid} ${q.title} ${q.summary} ${q.subtopics.join(' ')} ${q.authorName}`.toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredVaultQuestions().length / PAGE_SIZE)),
  );

  protected readonly paginatedVaultQuestions = computed<readonly VaultQuestion[]>(() => {
    const safePage = Math.min(this.currentPage(), this.totalPages());
    const start = (safePage - 1) * PAGE_SIZE;
    return this.filteredVaultQuestions().slice(start, start + PAGE_SIZE);
  });

  protected readonly totalScore = computed(() => {
    const sum = this.stagedItems().reduce((acc, item) => acc + (Number(item.points) || 0), 0);
    return Math.round(sum * 100) / 100;
  });

  protected readonly maxScoreValue = computed(() => {
    const v = Number(this.config().maxScore);
    return Number.isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : 100;
  });

  protected readonly isBalanced = computed(
    () =>
      this.stagedItems().length > 0 &&
      Math.abs(this.totalScore() - this.maxScoreValue()) < 0.01,
  );

  protected readonly uniqueBloomLevelsCount = computed(() => {
    const levels = new Set(this.stagedItems().map((item) => item.question.bloomLevel));
    return levels.size;
  });

  protected readonly difficultyAllocation = computed(() => {
    const items = this.stagedItems();
    const total = this.totalScore();

    let easyPts = 0;
    let mediumPts = 0;
    let hardPts = 0;

    for (const item of items) {
      const pts = Number(item.points) || 0;
      if (item.question.difficulty === 'easy') easyPts += pts;
      else if (item.question.difficulty === 'medium') mediumPts += pts;
      else hardPts += pts;
    }

    const pct = (pts: number) => (total > 0 ? Math.round((pts / total) * 100) : 0);
    return {
      easyPts: Math.round(easyPts * 10) / 10,
      mediumPts: Math.round(mediumPts * 10) / 10,
      hardPts: Math.round(hardPts * 10) / 10,
      easyPct: pct(easyPts),
      mediumPct: pct(mediumPts),
      hardPct: pct(hardPts),
    };
  });

  protected readonly draftHash = computed(() => {
    const payload = JSON.stringify({
      id: this.examId(),
      config: this.config(),
      items: this.stagedItems().map((i) => ({ id: i.question.id, pts: i.points })),
    });
    const full = computeDeterministicHash(payload);
    return `${full.slice(0, 6)}...${full.slice(-4)}`;
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.toastTimeoutId !== null) {
        clearTimeout(this.toastTimeoutId);
      }
    });
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.loadInitialData();
  }

  private loadInitialData(): void {
    this.isLoadingCatalog.set(true);
    forkJoin({
      catalog: this.examService.getCatalog(),
      myExams: this.examService.listMyExams(),
    }).subscribe({
      next: ({ catalog, myExams }) => {
        this.catalog.set(catalog);
        this.myExams.set(myExams);
        this.isLoadingCatalog.set(false);

        if (catalog.length > 0 && this.config().subjectId === null) {
          const first = catalog[0];
          this.config.update((c) => ({
            ...c,
            courseId: first.courseId,
            subjectId: first.subjectId,
          }));
          this.loadVault(first.subjectId);
        } else {
          this.loadVault(this.config().subjectId);
        }
      },
      error: () => {
        this.isLoadingCatalog.set(false);
        this.showToast('danger', 'Não foi possível carregar o catálogo de disciplinas e provas.');
      },
    });
  }

  private loadVault(subjectId: number | null): void {
    this.isLoadingVault.set(true);
    this.examService.getVaultQuestions(subjectId).subscribe({
      next: (questions) => {
        this.vaultQuestions.set(questions);
        this.selectedTopic.set('Todos');
        this.currentPage.set(1);
        this.isLoadingVault.set(false);
      },
      error: () => {
        this.isLoadingVault.set(false);
        this.showToast('danger', 'Erro ao carregar o cofre de questões da disciplina.');
      },
    });
  }

  private refreshMyExams(): void {
    this.examService.listMyExams().subscribe({
      next: (list) => this.myExams.set(list),
      error: () => {
        // Non-blocking
      },
    });
  }

  protected onStartNewExam(): void {
    this.myExamsOpen.set(false);
    const first = this.catalog()[0] ?? null;
    this.examId.set(null);
    this.examStatus.set('DRAFT');
    this.stagedItems.set([]);
    this.config.set({
      courseId: first?.courseId ?? null,
      subjectId: first?.subjectId ?? null,
      cohort: '',
      shift: SHIFT_OPTIONS[0],
      targetDate: '',
      examType: 'AV1',
      maxScore: 100,
    });
    this.isDirty.set(false);
    this.savedAtLabel.set('Ainda não salva');
    this.loadVault(first?.subjectId ?? null);
    this.showToast('info', 'Nova montagem de prova iniciada.');
  }

  protected onLoadSavedExam(id: number): void {
    this.myExamsOpen.set(false);
    this.isSaving.set(true);
    this.examService.getAssemblyById(id).subscribe({
      next: (data) => {
        this.applyAssemblyResponse(data);
        this.loadVault(data.subjectId);
        this.isSaving.set(false);
        this.showToast('success', `Prova #${data.id} carregada com sucesso.`);
      },
      error: () => {
        this.isSaving.set(false);
        this.showToast('danger', 'Não foi possível carregar esta prova.');
      },
    });
  }

  protected onCatalogChange(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement) || !target.value) {
      return;
    }
    const [courseIdStr, subjectIdStr] = target.value.split(':');
    const courseId = Number(courseIdStr);
    const subjectId = Number(subjectIdStr);
    if (!Number.isFinite(courseId) || !Number.isFinite(subjectId)) {
      return;
    }

    this.config.update((c) => ({ ...c, courseId, subjectId }));
    this.markDirty();
    this.loadVault(subjectId);
  }

  protected onCohortInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.config.update((c) => ({ ...c, cohort: target.value }));
      this.markDirty();
    }
  }

  protected onShiftChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.config.update((c) => ({ ...c, shift: target.value }));
      this.markDirty();
    }
  }

  protected onExamTypeChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.config.update((c) => ({ ...c, examType: target.value as ExamTypeValue }));
      this.markDirty();
    }
  }

  protected onDateChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.config.update((c) => ({ ...c, targetDate: target.value }));
      this.markDirty();
    }
  }

  protected onMaxScoreChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      const parsed = Number(target.value);
      const safe = Number.isFinite(parsed) && parsed > 0 ? Math.min(999.99, parsed) : 1;
      this.config.update((c) => ({ ...c, maxScore: safe }));
      this.markDirty();
    }
  }

  protected selectVaultTab(tab: VaultStatusTab): void {
    this.activeVaultTab.set(tab);
    this.currentPage.set(1);
  }

  protected onSearchInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.searchQuery.set(target.value);
      this.currentPage.set(1);
    }
  }

  protected onHeaderSearch(term: string): void {
    this.searchQuery.set(term);
    this.currentPage.set(1);
  }

  protected onTopicChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.selectedTopic.set(target.value);
      this.currentPage.set(1);
    }
  }

  protected onDifficultyChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.selectedDifficulty.set(target.value as 'all' | DifficultyLevel);
      this.currentPage.set(1);
    }
  }

  protected prevPage(): void {
    this.currentPage.update((p) => Math.max(1, p - 1));
  }

  protected nextPage(): void {
    this.currentPage.update((p) => Math.min(this.totalPages(), p + 1));
  }

  protected addToBlueprint(question: VaultQuestion): void {
    if (this.isLocked()) {
      this.showToast('danger', 'Esta prova já foi bloqueada para revisão da coordenação.');
      return;
    }
    if (this.stagedIdsSet().has(question.id)) {
      this.showToast('info', `${question.uid} já está adicionada ao espelho da prova.`);
      return;
    }

    const remaining = Math.max(0, Math.round((this.maxScoreValue() - this.totalScore()) * 10) / 10);
    const suggested = remaining > 0 ? Math.min(remaining, Math.round((this.maxScoreValue() / 5) * 10) / 10) : 0;

    this.stagedItems.update((list) => [...list, { question, points: suggested }]);
    this.markDirty();
    this.showToast('success', `${question.uid} adicionada ao Espelho Oficial da Prova.`);
  }

  protected removeFromBlueprint(questionId: number): void {
    if (this.isLocked()) {
      return;
    }
    this.stagedItems.update((list) => list.filter((item) => item.question.id !== questionId));
    this.markDirty();
  }

  protected onDragStart(index: number, event: DragEvent): void {
    if (this.isLocked()) {
      event.preventDefault();
      return;
    }
    this.draggedIndex.set(index);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', String(index));
    }
  }

  protected onDragOver(index: number, event: DragEvent): void {
    if (this.isLocked() || this.draggedIndex() === null) {
      return;
    }
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
    if (this.dragOverIndex() !== index) {
      this.dragOverIndex.set(index);
    }
  }

  protected onDragLeave(index: number): void {
    if (this.dragOverIndex() === index) {
      this.dragOverIndex.set(null);
    }
  }

  protected onDrop(targetIndex: number, event: DragEvent): void {
    event.preventDefault();
    const fromIndex = this.draggedIndex();
    this.draggedIndex.set(null);
    this.dragOverIndex.set(null);

    if (this.isLocked() || fromIndex === null || fromIndex === targetIndex) {
      return;
    }

    const current = this.stagedItems();
    if (
      fromIndex < 0 ||
      fromIndex >= current.length ||
      targetIndex < 0 ||
      targetIndex >= current.length
    ) {
      return;
    }

    const next = [...current];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(targetIndex, 0, moved);
    this.stagedItems.set(next);
    this.markDirty();
  }

  protected onDragEnd(): void {
    this.draggedIndex.set(null);
    this.dragOverIndex.set(null);
  }

  protected onPointsChange(questionId: number, event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }
    const parsed = Math.max(0, Math.min(999.99, Number(target.value) || 0));
    this.stagedItems.update((list) =>
      list.map((item) => (item.question.id === questionId ? { ...item, points: parsed } : item)),
    );
    this.markDirty();
  }

  protected clearBlueprint(): void {
    if (this.isLocked() || this.stagedItems().length === 0) {
      return;
    }
    if (isPlatformBrowser(this.platformId)) {
      const confirmed = window.confirm(
        'Tem certeza que deseja limpar todas as questões da folha de montagem ativa?',
      );
      if (!confirmed) {
        return;
      }
    }
    this.stagedItems.set([]);
    this.markDirty();
    this.showToast('info', 'Espelho da prova limpo.');
  }

  protected async onSaveDraft(): Promise<void> {
    if (this.isSaving() || this.isLocked()) {
      return;
    }
    const cfg = this.config();
    if (cfg.courseId === null || cfg.subjectId === null) {
      this.showToast('danger', 'Selecione uma disciplina vinculada a um curso antes de salvar.');
      return;
    }

    await this.persistExam('DRAFT');
  }

  protected async onSubmitToCoordinator(): Promise<void> {
    if (this.isSaving() || this.isLocked()) {
      return;
    }
    const cfg = this.config();
    if (cfg.courseId === null || cfg.subjectId === null) {
      this.showToast('danger', 'Selecione uma disciplina antes de enviar.');
      return;
    }
    if (this.stagedItems().length === 0) {
      this.showToast('danger', 'Adicione questões ao espelho antes de enviar à coordenação.');
      return;
    }
    if (!this.isBalanced()) {
      this.showToast(
        'danger',
        `A pontuação total atual é ${this.totalScore().toFixed(1)} pts. Ajuste para fechar exatamente ${this.maxScoreValue().toFixed(1)} pts.`,
      );
      return;
    }

    if (isPlatformBrowser(this.platformId)) {
      const confirmed = window.confirm(
        'Bloquear e enviar o espelho da prova para a Coordenação? Após o envio, alterações exigirão nova aprovação.',
      );
      if (!confirmed) {
        return;
      }
    }

    await this.persistExam('SUBMITTED');
  }

  private async persistExam(targetStatus: 'DRAFT' | 'SUBMITTED'): Promise<void> {
    const cfg = this.config();
    if (cfg.courseId === null || cfg.subjectId === null) {
      return;
    }

    const payload: ExamAssemblyPayload = {
      id: this.examId(),
      courseId: cfg.courseId,
      subjectId: cfg.subjectId,
      cohort: cfg.cohort,
      shift: cfg.shift,
      targetDate: cfg.targetDate,
      semester: 1,
      examType: cfg.examType,
      status: targetStatus,
      maxScore: this.maxScoreValue(),
      items: this.stagedItems().map((item, idx) => ({
        questionId: item.question.id,
        questionOrder: idx + 1,
        score: item.points,
      })),
    };

    this.isSaving.set(true);
    try {
      const saved = await firstValueFrom(
        this.examService.saveOrSubmitAssembly(payload, this.examId()),
      );
      this.applyAssemblyResponse(saved);
      this.refreshMyExams();
      this.showToast(
        'success',
        targetStatus === 'SUBMITTED'
          ? `Prova #${saved.id} enviada à Coordenação para bloqueio institucional!`
          : `Rascunho da prova #${saved.id} salvo no servidor!`,
      );
    } catch {
      this.showToast(
        'danger',
        'Não foi possível salvar a avaliação no servidor. Verifique os dados e tente novamente.',
      );
    } finally {
      this.isSaving.set(false);
    }
  }

  private applyAssemblyResponse(data: ExamAssemblyPayload): void {
    this.examId.set(data.id ?? null);
    this.examStatus.set(data.status ?? 'DRAFT');
    this.config.set({
      courseId: data.courseId,
      subjectId: data.subjectId,
      cohort: data.cohort ?? '',
      shift: data.shift || SHIFT_OPTIONS[0],
      targetDate: data.targetDate ?? '',
      examType: data.examType ?? 'AV1',
      maxScore: Number(data.maxScore) || 100,
    });
    this.stagedItems.set(
      (data.items ?? [])
        .filter((item): item is typeof item & { question: VaultQuestion } => Boolean(item.question))
        .map((item) => ({
          question: item.question,
          points: Number(item.score) || 0,
        })),
    );
    this.isDirty.set(false);
    this.savedAtLabel.set(this.formatSavedLabel(data.updatedAt));
  }

  protected openPreviewModal(): void {
    if (this.stagedItems().length === 0) {
      this.showToast('danger', 'Adicione pelo menos uma questão antes de pré-visualizar o PDF.');
      return;
    }
    this.previewModalOpen.set(true);
  }

  protected closePreviewModal(): void {
    this.previewModalOpen.set(false);
  }

  protected printExamPreview(): void {
    if (isPlatformBrowser(this.platformId)) {
      window.print();
    }
  }

  protected weightPercent(points: number): number {
    const max = this.maxScoreValue();
    if (max <= 0) {
      return 0;
    }
    return Math.round((points / max) * 100);
  }

  protected difficultyLabel(diff: DifficultyLevel): string {
    switch (diff) {
      case 'easy':
        return 'Fácil';
      case 'medium':
        return 'Média';
      case 'hard':
        return 'Difícil';
      case 'challenging':
        return 'Desafiadora';
    }
  }

  protected formatLabel(format: AssessmentFormat): string {
    switch (format) {
      case 'single-choice':
        return 'Múltipla Escolha';
      case 'multi-select':
        return 'Múltipla Seleção';
      case 'free-proof':
        return 'Discursiva';
      case 'numerical':
        return 'Numérica';
    }
  }

  protected bloomLabel(level: BloomLevel): string {
    switch (level) {
      case 'remember':
        return 'Lembrar';
      case 'understand':
        return 'Compreender';
      case 'apply':
        return 'Aplicar';
      case 'analyze':
        return 'Analisar';
      case 'evaluate':
        return 'Avaliar';
      case 'create':
        return 'Criar';
    }
  }

  protected vaultStatusLabel(status: VaultStatusTab): string {
    switch (status) {
      case 'approved':
        return 'Aprovada';
      case 'reject':
        return 'Retorno p/ Correção';
      case 'await_revision':
        return 'A Avaliar';
    }
  }

  protected examStatusLabel(status: ExamStatusValue): string {
    switch (status) {
      case 'DRAFT':
        return 'Rascunho';
      case 'SUBMITTED':
        return 'Enviada';
      case 'APPROVED':
        return 'Aprovada';
      case 'REJECTED':
        return 'Ajuste Solicitado';
    }
  }

  private markDirty(): void {
    this.isDirty.set(true);
  }

  private formatSavedLabel(isoDate?: string | null): string {
    if (!isPlatformBrowser(this.platformId)) {
      return 'Salva no servidor';
    }
    const date = isoDate ? new Date(isoDate) : new Date();
    const time = new Intl.DateTimeFormat('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
    return `Salva às ${time}`;
  }

  private showToast(kind: ToastFeedback['kind'], message: string): void {
    this.toast.set({ kind, message });
    if (this.toastTimeoutId !== null) {
      clearTimeout(this.toastTimeoutId);
    }
    this.toastTimeoutId = setTimeout(() => {
      this.toast.set(null);
      this.toastTimeoutId = null;
    }, 3800);
  }
}
