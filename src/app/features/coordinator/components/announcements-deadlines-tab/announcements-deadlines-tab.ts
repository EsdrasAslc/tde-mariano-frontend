import { isPlatformBrowser } from '@angular/common';
import { Component, computed, inject, input, output, PLATFORM_ID, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { renderMarkdownWithKatex } from '../../../question-studio/markdown-latex.util';
import {
  AnnouncementLogEntry,
  AssessmentDeadline,
  CoordinatorCourse,
  DeadlineShiftScope,
  INITIAL_ANNOUNCEMENTS_LOG,
  INITIAL_DEADLINES,
  RecipientScope,
} from '../../coordinator.models';

@Component({
  selector: 'app-announcements-deadlines-tab',
  templateUrl: './announcements-deadlines-tab.html',
  styleUrl: './announcements-deadlines-tab.css',
})
export class AnnouncementsDeadlinesTab {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly platformId = inject(PLATFORM_ID);

  readonly course = input.required<CoordinatorCourse>();
  readonly notify = output<{ readonly kind: 'success' | 'info' | 'danger'; readonly message: string }>();

  protected readonly recipientScope = signal<RecipientScope>('all');
  protected readonly recipientTokens = signal<readonly string[]>(['@prof_silva', '@prof_santos']);
  protected readonly tokenDraft = signal('');
  protected readonly subject = signal('[Coordenação] Prazo final para envio das provas da N1');
  protected readonly body = signal(
    [
      'Prezados docentes,',
      '',
      'Lembramos que o prazo final para submissão das avaliações da **N1 (2026.2)** no repositório oficial encerra-se no dia `25/10/2026 às 23:59`.',
      '',
      'Por favor, verifiquem:',
      '- Formatação LaTeX e legibilidade das figuras',
      '- Gabarito comentado anexado ao pacote da prova',
      '- Distribuição de pesos conforme plano de ensino',
      '',
      'Atenciosamente,',
      'Coordenação de Curso',
    ].join('\n'),
  );
  protected readonly editorTab = signal<'write' | 'preview'>('write');

  protected readonly sentLog = signal<readonly AnnouncementLogEntry[]>(INITIAL_ANNOUNCEMENTS_LOG);
  protected readonly deadlines = signal<readonly AssessmentDeadline[]>(INITIAL_DEADLINES);

  protected readonly courseSentLog = computed(() => {
    const courseId = this.course().id;
    return this.sentLog().filter((item) => item.courseId === courseId);
  });

  protected readonly courseDeadlines = computed(() => {
    const courseId = this.course().id;
    return this.deadlines().filter((item) => item.courseId === courseId);
  });

  protected readonly editingDeadlineId = signal<string | null>(null);
  protected readonly deadlineLabel = signal('Avaliação N1 - 2026.2');
  protected readonly deadlineScope = signal<DeadlineShiftScope>('Todos os Turnos');
  protected readonly deadlineDateTime = signal('25/10/2026 23:59');

  protected readonly shiftOptions: readonly DeadlineShiftScope[] = [
    'Todos os Turnos',
    'Matutino',
    'Vespertino',
    'Noturno',
  ];

  protected readonly previewHtml = computed<SafeHtml>(() =>
    this.sanitizer.bypassSecurityTrustHtml(renderMarkdownWithKatex(this.body())),
  );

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
      courseId: this.course().id,
      subject: subjectText,
      audienceLabel,
      isSpecific,
      dateSent: this.formatNow(),
      status: 'Entregue',
    };

    this.sentLog.update((list) => [entry, ...list]);
    this.notify.emit({
      kind: 'success',
      message: `Comunicado enviado para ${audienceLabel.toLowerCase()}.`,
    });
  }

  protected onDeadlineLabelInput(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.deadlineLabel.set(target.value);
    }
  }

  protected onDeadlineScopeChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.deadlineScope.set(target.value as DeadlineShiftScope);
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
    const label = this.deadlineLabel().trim();
    const dateTime = this.deadlineDateTime().trim();
    const scope = this.deadlineScope();

    if (!label || !dateTime) {
      this.notify.emit({ kind: 'danger', message: 'Preencha o período e a data/hora do prazo.' });
      return;
    }

    const editId = this.editingDeadlineId();
    if (editId) {
      this.deadlines.update((list) =>
        list.map((item) => (item.id === editId ? { ...item, label, scope, dateTime } : item)),
      );
      this.editingDeadlineId.set(null);
      this.notify.emit({ kind: 'success', message: `Prazo "${label}" atualizado.` });
      return;
    }

    const created: AssessmentDeadline = {
      id: `dl-${Date.now()}`,
      courseId: this.course().id,
      label,
      scope,
      dateTime,
      badgeLabel: 'Agendado',
      urgency: 'urgent',
    };
    this.deadlines.update((list) => [created, ...list]);
    this.notify.emit({ kind: 'success', message: `Prazo "${label}" definido com sucesso.` });
  }

  protected onEditDeadline(deadline: AssessmentDeadline): void {
    this.editingDeadlineId.set(deadline.id);
    this.deadlineLabel.set(deadline.label);
    this.deadlineScope.set(deadline.scope);
    this.deadlineDateTime.set(deadline.dateTime);
  }

  protected onCancelEditDeadline(): void {
    this.editingDeadlineId.set(null);
  }

  protected onRemoveDeadline(id: string): void {
    this.deadlines.update((list) => list.filter((item) => item.id !== id));
    if (this.editingDeadlineId() === id) {
      this.editingDeadlineId.set(null);
    }
    this.notify.emit({ kind: 'info', message: 'Prazo removido da lista ativa.' });
  }

  private formatNow(): string {
    if (!isPlatformBrowser(this.platformId)) {
      return 'Agora';
    }
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  }
}

