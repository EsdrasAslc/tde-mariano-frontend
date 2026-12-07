import { isPlatformBrowser } from '@angular/common';
import { Component, computed, effect, inject, input, output, PLATFORM_ID, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { renderMarkdownWithKatex } from '../../../question-studio/markdown-latex.util';
import {
  AnnouncementLogEntry,
  AssessmentDeadline,
  CoordinatorCourse,
  CoordinatorExamDeadline,
  DeadlineShiftScope,
  RecipientScope,
  SaveExamDeadlinePayload,
} from '../../coordinator.models';
import { CoordinatorService } from '../../coordinator.service';

const EXAM_TYPE_SELECT_OPTIONS: readonly { readonly value: string; readonly label: string }[] = [
  { value: '', label: 'Qualquer tipo de avaliação' },
  { value: 'AV1', label: 'AV1 — 1ª Avaliação' },
  { value: 'AV1_SEGUNDA_CHAMADA', label: 'AV1 — 2ª Chamada' },
  { value: 'AV1_ADAPTADA', label: 'AV1 — Adaptada' },
  { value: 'AV2', label: 'AV2 — 2ª Avaliação' },
  { value: 'AV2_SEGUNDA_CHAMADA', label: 'AV2 — 2ª Chamada' },
  { value: 'AV2_ADAPTADA', label: 'AV2 — Adaptada' },
  { value: 'FINAL', label: 'Prova Final' },
  { value: 'FINAL_SEGUNDA_CHAMADA', label: 'Final — 2ª Chamada' },
];

@Component({
  selector: 'app-announcements-deadlines-tab',
  templateUrl: './announcements-deadlines-tab.html',
  styleUrl: './announcements-deadlines-tab.css',
})
export class AnnouncementsDeadlinesTab {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly coordinatorService = inject(CoordinatorService);

  readonly course = input<CoordinatorCourse | null>(null);
  readonly notify = output<{
    readonly kind: 'success' | 'info' | 'danger';
    readonly message: string;
  }>();

  protected readonly recipientScope = signal<RecipientScope>('all');
  protected readonly recipientTokens = signal<readonly string[]>([]);
  protected readonly tokenDraft = signal('');
  protected readonly subject = signal('');
  protected readonly body = signal('');
  protected readonly editorTab = signal<'write' | 'preview'>('write');

  protected readonly sentLog = signal<readonly AnnouncementLogEntry[]>([]);
  protected readonly deadlines = signal<readonly AssessmentDeadline[]>([]);
  protected readonly isLoadingDeadlines = signal(false);
  protected readonly isSavingDeadline = signal(false);

  protected readonly courseSentLog = computed(() => {
    const courseId = this.course()?.id ?? -1;
    return this.sentLog().filter((item) => item.courseId === courseId);
  });

  protected readonly courseDeadlines = computed(() => {
    const courseId = this.course()?.id ?? -1;
    return this.deadlines().filter((item) => item.courseId === courseId);
  });

  protected readonly editingDeadlineId = signal<number | null>(null);
  protected readonly deadlineLabel = signal('');
  protected readonly deadlineDescription = signal('');
  protected readonly deadlineScope = signal<DeadlineShiftScope>('Todos os Turnos');
  protected readonly deadlineExamType = signal('');
  protected readonly deadlineDateTime = signal('');

  protected readonly shiftOptions: readonly DeadlineShiftScope[] = [
    'Todos os Turnos',
    'Matutino',
    'Vespertino',
    'Noturno',
  ];

  protected readonly examTypeOptions = EXAM_TYPE_SELECT_OPTIONS;

  protected readonly previewHtml = computed<SafeHtml>(() =>
    this.sanitizer.bypassSecurityTrustHtml(renderMarkdownWithKatex(this.body())),
  );

  constructor() {
    effect(() => {
      const currentCourse = this.course();
      if (!isPlatformBrowser(this.platformId)) {
        return;
      }
      if (!currentCourse) {
        this.deadlines.set([]);
        return;
      }
      this.onCancelEditDeadline();
      this.loadCourseDeadlines(currentCourse.id);
    });
  }

  private loadCourseDeadlines(courseId: number): void {
    this.isLoadingDeadlines.set(true);
    this.coordinatorService.getCourseDeadlines(courseId).subscribe({
      next: (list) => {
        this.deadlines.set(list.map((item) => this.mapDeadline(item)));
        this.isLoadingDeadlines.set(false);
      },
      error: () => {
        this.deadlines.set([]);
        this.isLoadingDeadlines.set(false);
        this.notify.emit({
          kind: 'danger',
          message: 'Não foi possível carregar os prazos de entrega deste curso.',
        });
      },
    });
  }

  protected onScopeChange(scope: RecipientScope): void {
    this.recipientScope.set(scope);
  }

  protected onTokenInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.tokenDraft.set(target.value);
    }
  }

  protected onTokenKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter' && event.key !== ',') {
      return;
    }
    event.preventDefault();
    const raw = this.tokenDraft().trim().replace(/,$/, '');
    if (!raw) {
      return;
    }
    const normalized = raw.startsWith('@') ? raw : `@${raw}`;
    if (!this.recipientTokens().includes(normalized)) {
      this.recipientTokens.update((list) => [...list, normalized]);
    }
    this.tokenDraft.set('');
  }

  protected removeToken(token: string): void {
    this.recipientTokens.update((list) => list.filter((item) => item !== token));
  }

  protected onSubjectInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.subject.set(target.value);
    }
  }

  protected onBodyInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLTextAreaElement) {
      this.body.set(target.value);
    }
  }

  protected onSendAnnouncement(event: Event): void {
    event.preventDefault();
    const subjectText = this.subject().trim();
    if (!subjectText) {
      this.notify.emit({ kind: 'danger', message: 'Informe o assunto do comunicado.' });
      return;
    }

    const isSpecific = this.recipientScope() === 'specific';
    const count = this.recipientTokens().length;
    if (isSpecific && count === 0) {
      this.notify.emit({
        kind: 'danger',
        message: 'Adicione ao menos um docente destinatário (@usuario).',
      });
      return;
    }

    const audienceLabel = isSpecific
      ? count === 1
        ? '1 Professor'
        : `${count} Professores`
      : 'Todos os Docentes';

    const entry: AnnouncementLogEntry = {
      id: `ann-${Date.now()}`,
      courseId: this.course()?.id ?? -1,
      subject: subjectText,
      audienceLabel,
      isSpecific,
      dateSent: this.formatNow(),
      status: 'Entregue',
    };

    this.sentLog.update((list) => [entry, ...list]);
    this.subject.set('');
    this.body.set('');
    this.notify.emit({
      kind: 'success',
      message: `Comunicado registrado para ${audienceLabel.toLowerCase()}.`,
    });
  }

  protected onDeadlineLabelInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.deadlineLabel.set(target.value);
    }
  }

  protected onDeadlineDescriptionInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.deadlineDescription.set(target.value);
    }
  }

  protected onDeadlineScopeChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.deadlineScope.set(target.value as DeadlineShiftScope);
    }
  }

  protected onDeadlineExamTypeChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.deadlineExamType.set(target.value);
    }
  }

  protected onDeadlineDateTimeInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.deadlineDateTime.set(target.value);
    }
  }

  protected onSaveDeadline(event: Event): void {
    event.preventDefault();
    const currentCourse = this.course();
    if (!currentCourse) {
      this.notify.emit({ kind: 'danger', message: 'Selecione um curso antes de definir um prazo.' });
      return;
    }

    const title = this.deadlineLabel().trim();
    const rawDateTime = this.deadlineDateTime().trim();
    const shiftScope = this.deadlineScope();
    const examType = this.deadlineExamType().trim() || null;
    const description = this.deadlineDescription().trim() || null;

    if (!title || !rawDateTime) {
      this.notify.emit({ kind: 'danger', message: 'Preencha o título do prazo e a data/hora limite.' });
      return;
    }

    const parsedDate = new Date(rawDateTime);
    if (Number.isNaN(parsedDate.getTime())) {
      this.notify.emit({ kind: 'danger', message: 'Data e hora limite inválidas.' });
      return;
    }

    const payload: SaveExamDeadlinePayload = {
      title,
      description,
      shiftScope,
      examType,
      dueAt: parsedDate.toISOString(),
      active: true,
    };

    const editId = this.editingDeadlineId();
    this.isSavingDeadline.set(true);

    const request$ = editId
      ? this.coordinatorService.updateDeadline(editId, payload)
      : this.coordinatorService.createCourseDeadline(currentCourse.id, payload);

    request$.subscribe({
      next: (saved) => {
        const mapped = this.mapDeadline(saved);
        if (editId) {
          this.deadlines.update((list) =>
            list
              .map((item) => (item.id === editId ? mapped : item))
              .sort((a, b) => a.dueAtIso.localeCompare(b.dueAtIso)),
          );
          this.notify.emit({ kind: 'success', message: `Prazo "${mapped.label}" atualizado.` });
        } else {
          this.deadlines.update((list) =>
            [...list, mapped].sort((a, b) => a.dueAtIso.localeCompare(b.dueAtIso)),
          );
          this.notify.emit({ kind: 'success', message: `Prazo "${mapped.label}" criado e disponível para os docentes.` });
        }
        this.onCancelEditDeadline();
        this.isSavingDeadline.set(false);
      },
      error: (err) => {
        this.isSavingDeadline.set(false);
        const msg = err?.error?.message || 'Não foi possível salvar o prazo de entrega.';
        this.notify.emit({ kind: 'danger', message: msg });
      },
    });
  }

  protected onEditDeadline(deadline: AssessmentDeadline): void {
    this.editingDeadlineId.set(deadline.id);
    this.deadlineLabel.set(deadline.label);
    this.deadlineDescription.set(deadline.description ?? '');
    this.deadlineScope.set(deadline.scope);
    this.deadlineExamType.set(deadline.examType ?? '');
    this.deadlineDateTime.set(this.toDateTimeLocalInput(deadline.dueAtIso));
  }

  protected onCancelEditDeadline(): void {
    this.editingDeadlineId.set(null);
    this.deadlineLabel.set('');
    this.deadlineDescription.set('');
    this.deadlineScope.set('Todos os Turnos');
    this.deadlineExamType.set('');
    this.deadlineDateTime.set('');
  }

  protected onRemoveDeadline(id: number): void {
    this.coordinatorService.deleteDeadline(id).subscribe({
      next: () => {
        this.deadlines.update((list) => list.filter((item) => item.id !== id));
        if (this.editingDeadlineId() === id) {
          this.onCancelEditDeadline();
        }
        this.notify.emit({ kind: 'info', message: 'Prazo removido da lista ativa.' });
      },
      error: () => {
        this.notify.emit({ kind: 'danger', message: 'Não foi possível remover o prazo.' });
      },
    });
  }

  private mapDeadline(dto: CoordinatorExamDeadline): AssessmentDeadline {
    const due = new Date(dto.dueAt);
    const now = new Date();
    const diffHours = (due.getTime() - now.getTime()) / (1000 * 60 * 60);

    let badgeLabel = 'Agendado';
    let urgency: 'urgent' | 'soon' | 'normal' = 'normal';

    if (diffHours < 0) {
      badgeLabel = 'Encerrado';
      urgency = 'urgent';
    } else if (diffHours <= 48) {
      const hoursLeft = Math.max(1, Math.round(diffHours));
      badgeLabel = hoursLeft <= 24 ? `Vence em ${hoursLeft}h` : 'Vence amanhã';
      urgency = 'urgent';
    } else if (diffHours <= 24 * 7) {
      const daysLeft = Math.ceil(diffHours / 24);
      badgeLabel = `Em ${daysLeft} dias`;
      urgency = 'soon';
    }

    const validScope: DeadlineShiftScope = this.shiftOptions.includes(dto.shiftScope as DeadlineShiftScope)
      ? (dto.shiftScope as DeadlineShiftScope)
      : 'Todos os Turnos';

    return {
      id: dto.id,
      courseId: dto.courseId,
      label: dto.title,
      description: dto.description,
      scope: validScope,
      examType: dto.examType,
      dueAtIso: dto.dueAt,
      dateTime: this.formatDateTimeBr(due),
      badgeLabel,
      urgency,
      submittedCount: dto.submittedCount ?? 0,
    };
  }

  private formatDateTimeBr(date: Date): string {
    if (Number.isNaN(date.getTime())) {
      return 'Data inválida';
    }
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  private toDateTimeLocalInput(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
      return '';
    }
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  private formatNow(): string {
    if (!isPlatformBrowser(this.platformId)) {
      return 'Agora';
    }
    return this.formatDateTimeBr(new Date());
  }
}
