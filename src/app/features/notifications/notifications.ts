import { isPlatformBrowser } from '@angular/common';
import { Component, computed, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Footer } from '../../components/footer/footer';
import { Header } from '../../components/header/header';
import {
  formatNotificationRelativeTime,
  getNotificationActionLabel,
  getNotificationIcon,
  getNotificationTypeLabel,
  NotificationFilterTab,
  NotificationItem,
} from '../../core/notifications/notifications.models';
import { NotificationsService } from '../../core/notifications/notifications.service';

@Component({
  selector: 'app-notifications',
  imports: [Header, Footer],
  templateUrl: './notifications.html',
  styleUrl: './notifications.css',
})
export class Notifications implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);
  private readonly notificationsService = inject(NotificationsService);

  protected readonly activeFilter = signal<NotificationFilterTab>('all');
  protected readonly searchQuery = signal('');

  protected readonly notifications = this.notificationsService.notifications;
  protected readonly unreadCount = this.notificationsService.unreadCount;
  protected readonly isLoading = this.notificationsService.isLoading;

  protected readonly iconOf = getNotificationIcon;
  protected readonly typeLabelOf = getNotificationTypeLabel;
  protected readonly actionLabelOf = getNotificationActionLabel;
  protected readonly formatRelativeTime = formatNotificationRelativeTime;

  protected readonly counts = computed(() => {
    const list = this.notifications();
    return {
      all: list.length,
      unread: list.filter((n) => !n.read).length,
      exams: list.filter((n) => n.type !== 'DEADLINE_CREATED').length,
      deadlines: list.filter((n) => n.type === 'DEADLINE_CREATED').length,
    };
  });

  protected readonly filteredNotifications = computed<readonly NotificationItem[]>(() => {
    const filter = this.activeFilter();
    const query = this.searchQuery().trim().toLowerCase();
    return this.notifications().filter((item) => {
      if (filter === 'unread' && item.read) {
        return false;
      }
      if (filter === 'exams' && item.type === 'DEADLINE_CREATED') {
        return false;
      }
      if (filter === 'deadlines' && item.type !== 'DEADLINE_CREATED') {
        return false;
      }
      if (query) {
        const hay = `${item.title} ${item.message} ${item.actorName}`.toLowerCase();
        if (!hay.includes(query)) {
          return false;
        }
      }
      return true;
    });
  });

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.notificationsService.loadNotifications(false).subscribe();
  }

  protected onHeaderSearch(term: string): void {
    this.searchQuery.set(term);
  }

  protected setFilter(tab: NotificationFilterTab): void {
    this.activeFilter.set(tab);
  }

  protected onOpenNotification(item: NotificationItem): void {
    if (!item.read) {
      this.notificationsService.markAsRead(item.id).subscribe();
    }
    if (item.actionUrl) {
      void this.router.navigateByUrl(item.actionUrl);
    }
  }

  protected onMarkAsRead(item: NotificationItem): void {
    if (item.read) {
      return;
    }
    this.notificationsService.markAsRead(item.id).subscribe();
  }

  protected onMarkAllAsRead(): void {
    if (this.unreadCount() === 0) {
      return;
    }
    this.notificationsService.markAllAsRead().subscribe();
  }

  protected onDelete(item: NotificationItem): void {
    this.notificationsService.deleteNotification(item.id).subscribe();
  }
}
