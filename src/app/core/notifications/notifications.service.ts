import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { NotificationItem } from './notifications.models';

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly apiBase = '/api/notifications';

  readonly notifications = signal<readonly NotificationItem[]>([]);
  readonly unreadCount = signal(0);
  readonly isLoading = signal(false);

  refreshUnreadCount(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    this.http.get<{ unreadCount: number }>(`${this.apiBase}/unread-count`).subscribe({
      next: (res) => this.unreadCount.set(Number(res?.unreadCount) || 0),
      error: () => {
        // Non-blocking when unauthenticated or offline
      },
    });
  }

  loadNotifications(unreadOnly = false): Observable<readonly NotificationItem[]> {
    let params = new HttpParams();
    if (unreadOnly) {
      params = params.set('unreadOnly', 'true');
    }
    this.isLoading.set(true);
    return this.http.get<readonly NotificationItem[]>(this.apiBase, { params }).pipe(
      tap({
        next: (list) => {
          this.notifications.set(list);
          if (!unreadOnly) {
            this.unreadCount.set(list.filter((n) => !n.read).length);
          }
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
        },
      }),
    );
  }

  markAsRead(id: number): Observable<NotificationItem> {
    return this.http.patch<NotificationItem>(`${this.apiBase}/${id}/read`, {}).pipe(
      tap((updated) => {
        this.notifications.update((list) =>
          list.map((item) => (item.id === id ? updated : item)),
        );
        this.unreadCount.update((count) => Math.max(0, count - 1));
      }),
    );
  }

  markAllAsRead(): Observable<{ updated: number }> {
    return this.http.patch<{ updated: number }>(`${this.apiBase}/read-all`, {}).pipe(
      tap(() => {
        const nowIso = new Date().toISOString();
        this.notifications.update((list) =>
          list.map((item) => (item.read ? item : { ...item, read: true, readAt: nowIso })),
        );
        this.unreadCount.set(0);
      }),
    );
  }

  deleteNotification(id: number): Observable<unknown> {
    const target = this.notifications().find((item) => item.id === id);
    return this.http.delete(`${this.apiBase}/${id}`).pipe(
      tap(() => {
        this.notifications.update((list) => list.filter((item) => item.id !== id));
        if (target && !target.read) {
          this.unreadCount.update((count) => Math.max(0, count - 1));
        }
      }),
    );
  }

  reset(): void {
    this.notifications.set([]);
    this.unreadCount.set(0);
  }
}
