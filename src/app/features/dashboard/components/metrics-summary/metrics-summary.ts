import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { CardBox } from '../../../../components/card-box/card-box';
import {
  formatNotificationRelativeTime,
  NotificationItem,
} from '../../../../core/notifications/notifications.models';
import { NotificationsService } from '../../../../core/notifications/notifications.service';
import { DashboardDeadlineDTO, DashboardExamSummaryDTO } from '../../dashboard.service';

interface AssessmentMetric {
  label: string;
  count: number;
  tone: 'tertiary' | 'secondary' | 'error' | 'muted';
}

interface CoordinatorCardView {
  readonly mode: 'notification' | 'deadline' | 'empty';
  readonly notificationId?: number;
  readonly kicker: string;
  readonly badgeLabel: string;
  readonly badgeTone: 'danger' | 'success' | 'tertiary' | 'neutral';
  readonly headline: string;
  readonly description: string;
  readonly metaText: string;
  readonly metaIcon: string;
  readonly actionUrl: string;
  readonly actionLabel: string;
  readonly unreadTotal: number;
}

const MONTHS_PT = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
  'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
];

@Component({
  selector: 'app-metrics-summary',
  imports: [CardBox],
  templateUrl: './metrics-summary.html',
  styleUrl: './metrics-summary.css',
})
export class MetricsSummary {
  private readonly router = inject(Router);
  private readonly notificationsService = inject(NotificationsService);
  readonly approvedQuestions = input(0);
  readonly needsRevisionQuestions = input(0);
  readonly rejectedQuestions = input(0);
  readonly draftQuestions = input(0);
  readonly myExams = input<readonly DashboardExamSummaryDTO[]>([]);
  readonly deadlines = input<readonly DashboardDeadlineDTO[]>([]);
  readonly notifications = input<readonly NotificationItem[]>([]);

  protected readonly assessments = computed<readonly AssessmentMetric[]>(() => {
    const exams = this.myExams();
    const submitted = exams.filter((e) => e.status === 'SUBMITTED').length;
    const approved = exams.filter((e) => e.status === 'APPROVED').length;
    const rejected = exams.filter((e) => e.status === 'REJECTED').length;
    const draft = exams.filter((e) => e.status === 'DRAFT').length;

    return [
      { label: 'Em Revisão', count: submitted, tone: 'tertiary' },
      { label: 'Aprovadas', count: approved, tone: 'secondary' },
      { label: 'Retornadas', count: rejected, tone: 'error' },
      { label: 'Rascunho', count: draft, tone: 'muted' },
    ];
  });

  protected readonly vaultQueueCount = computed(
    () => this.needsRevisionQuestions() + this.rejectedQuestions(),
  );

  protected readonly approvedPercent = computed(() => {
    const total = this.approvedQuestions() + this.vaultQueueCount();
    if (total === 0) {
      return 0;
    }
    return Math.round((this.approvedQuestions() / total) * 100);
  });

  protected readonly revisionPercent = computed(() => {
    const total = this.approvedQuestions() + this.vaultQueueCount();
    if (total === 0) {
      return 0;
    }
    return 100 - this.approvedPercent();
  });

  protected readonly coordinatorCard = computed<CoordinatorCardView>(() => {
    const notifs = this.notifications();
    const unread = notifs.filter((n) => !n.read);
    const unreadTotal = unread.length;

    // 1. Priorizar retorno de prova não lido ou notificação não lida mais recente
    const priorityNotif =
      unread.find((n) => n.type === 'EXAM_RETURNED') ??
      unread[0] ??
      null;

    if (priorityNotif) {
      const isReturned = priorityNotif.type === 'EXAM_RETURNED';
      const isApproved = priorityNotif.type === 'EXAM_APPROVED';
      return {
        mode: 'notification',
        notificationId: priorityNotif.id,
        kicker: isReturned
          ? 'RETORNO DA COORDENAÇÃO'
          : isApproved
            ? 'PROVA APROVADA'
            : 'AVISO DO COORDENADOR',
        badgeLabel: unreadTotal > 1 ? `${unreadTotal} novas` : 'Nova',
        badgeTone: isReturned ? 'danger' : isApproved ? 'success' : 'tertiary',
        headline: priorityNotif.title,
        description: priorityNotif.message,
        metaText: `${priorityNotif.actorName} • ${formatNotificationRelativeTime(priorityNotif.createdAt)}`,
        metaIcon: isReturned ? 'assignment_return' : isApproved ? 'verified' : 'notifications_active',
        actionUrl: priorityNotif.actionUrl || '/notifications',
        actionLabel: isReturned ? 'Corrigir prova' : 'Abrir aviso',
        unreadTotal,
      };
    }

    // 2. Próximo prazo real cadastrado pelo coordenador
    const list = this.deadlines();
    if (list.length > 0) {
      const now = Date.now();
      const sorted = [...list].sort(
        (a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime(),
      );
      const nextDl = sorted.find((d) => new Date(d.dueAt).getTime() >= now) ?? sorted[sorted.length - 1];
      const due = new Date(nextDl.dueAt);
      const diffHours = (due.getTime() - now) / (1000 * 60 * 60);

      let badgeLabel = 'Agendado';
      let badgeTone: 'danger' | 'success' | 'tertiary' | 'neutral' = 'tertiary';
      if (diffHours < 0) {
        badgeLabel = 'Encerrado';
        badgeTone = 'danger';
      } else if (diffHours <= 24) {
        badgeLabel = 'Vence hoje';
        badgeTone = 'danger';
      } else {
        const days = Math.ceil(diffHours / 24);
        badgeLabel = `Faltam ${days}d`;
        badgeTone = days <= 3 ? 'danger' : 'tertiary';
      }

      const pad = (n: number) => String(n).padStart(2, '0');
      const dateStr = `${pad(due.getDate())} ${MONTHS_PT[due.getMonth()]}, ${due.getFullYear()}`;
      const timeStr = `${pad(due.getHours())}:${pad(due.getMinutes())}`;

      return {
        mode: 'deadline',
        kicker: 'PRÓXIMA ENTREGA',
        badgeLabel,
        badgeTone,
        headline: dateStr,
        description: `${nextDl.title} — ${nextDl.courseName}`,
        metaText: `Limite às ${timeStr} • ${nextDl.shiftScope}`,
        metaIcon: 'schedule',
        actionUrl: '/exam-assembly',
        actionLabel: 'Montar prova',
        unreadTotal,
      };
    }

    // 3. Estado vazio limpo
    return {
      mode: 'empty',
      kicker: 'COORDENAÇÃO',
      badgeLabel: 'Em dia',
      badgeTone: 'success',
      headline: 'Sem pendências',
      description: 'Nenhum prazo ativo ou aviso pendente da coordenação no momento.',
      metaText: 'Todas as notificações lidas',
      metaIcon: 'check_circle',
      actionUrl: '/notifications',
      actionLabel: 'Ver central',
      unreadTotal: 0,
    };
  });

  protected onCardAction(card: CoordinatorCardView): void {
    if (card.notificationId) {
      this.notificationsService.markAsRead(card.notificationId).subscribe();
    }
    void this.router.navigateByUrl(card.actionUrl);
  }
}
