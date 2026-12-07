export type NotificationType =
  | 'EXAM_SUBMITTED'
  | 'EXAM_RESUBMITTED'
  | 'EXAM_RETURNED'
  | 'EXAM_APPROVED'
  | 'DEADLINE_CREATED';

export type NotificationFilterTab = 'all' | 'unread' | 'exams' | 'deadlines';

export interface NotificationItem {
  readonly id: number;
  readonly type: NotificationType;
  readonly title: string;
  readonly message: string;
  readonly actionUrl: string | null;
  readonly referenceId: number | null;
  readonly actorName: string;
  readonly read: boolean;
  readonly readAt: string | null;
  readonly createdAt: string | null;
}

export function getNotificationIcon(type: NotificationType): string {
  switch (type) {
    case 'EXAM_RETURNED':
      return 'assignment_return';
    case 'EXAM_APPROVED':
      return 'verified';
    case 'EXAM_RESUBMITTED':
      return 'published_with_changes';
    case 'EXAM_SUBMITTED':
      return 'fact_check';
    case 'DEADLINE_CREATED':
      return 'event_available';
  }
}

export function getNotificationTypeLabel(type: NotificationType): string {
  switch (type) {
    case 'EXAM_RETURNED':
      return 'Retorno p/ Correção';
    case 'EXAM_APPROVED':
      return 'Prova Aprovada';
    case 'EXAM_RESUBMITTED':
      return 'Prova Reenviada';
    case 'EXAM_SUBMITTED':
      return 'Nova Prova Enviada';
    case 'DEADLINE_CREATED':
      return 'Novo Prazo';
  }
}

export function getNotificationActionLabel(type: NotificationType): string {
  switch (type) {
    case 'EXAM_RETURNED':
      return 'Corrigir e Reenviar Prova';
    case 'EXAM_APPROVED':
      return 'Abrir Prova Aprovada';
    case 'EXAM_RESUBMITTED':
    case 'EXAM_SUBMITTED':
      return 'Revisar Prova';
    case 'DEADLINE_CREATED':
      return 'Ir para Montagem de Provas';
  }
}

export function formatNotificationRelativeTime(iso: string | null): string {
  if (!iso) {
    return 'agora';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return 'recentemente';
  }
  const diffMin = Math.max(0, Math.round((Date.now() - date.getTime()) / 60000));
  if (diffMin < 1) return 'agora mesmo';
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffHours = Math.round(diffMin / 60);
  if (diffHours < 24) return `há ${diffHours}h`;
  const diffDays = Math.round(diffHours / 24);
  if (diffDays === 1) return 'ontem';
  if (diffDays < 7) return `há ${diffDays} dias`;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}
