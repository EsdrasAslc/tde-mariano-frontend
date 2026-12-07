import { isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { finalize, map } from 'rxjs';
import { Footer } from '../../components/footer/footer';
import { Header } from '../../components/header/header';
import { AnnouncementsDeadlinesTab } from './components/announcements-deadlines-tab/announcements-deadlines-tab';
import { CourseManagementTab } from './components/course-management-tab/course-management-tab';
import { ExamReviewTab } from './components/exam-review-tab/exam-review-tab';
import {
  CoordinatorCourse,
  CoordinatorTabId,
  formatClassFormatLabel,
} from './coordinator.models';
import { CoordinatorService } from './coordinator.service';

interface ToastFeedback {
  readonly kind: 'success' | 'info' | 'danger';
  readonly message: string;
}

const VALID_TABS: readonly CoordinatorTabId[] = [
  'exams-review',
  'announcements-deadlines',
  'course-settings',
];

@Component({
  selector: 'app-coordinator',
  imports: [
    Header,
    Footer,
    ExamReviewTab,
    AnnouncementsDeadlinesTab,
    CourseManagementTab,
  ],
  templateUrl: './coordinator.html',
  styleUrl: './coordinator.css',
})
export class Coordinator implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly coordinatorService = inject(CoordinatorService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private toastTimeoutId: ReturnType<typeof setTimeout> | null = null;

  private readonly routeTab = toSignal(
    this.route.data.pipe(map((data) => data['coordinatorTab'] as CoordinatorTabId | undefined)),
    { initialValue: undefined },
  );

  protected readonly activeTab = computed<CoordinatorTabId>(() => {
    const candidate = this.routeTab();
    return candidate && VALID_TABS.includes(candidate) ? candidate : 'exams-review';
  });

  protected readonly courses = signal<readonly CoordinatorCourse[]>([]);
  protected readonly isLoadingCourses = signal(true);
  protected readonly selectedCourseId = signal<number | null>(null);

  protected readonly selectedCourse = computed<CoordinatorCourse | null>(() => {
    const list = this.courses();
    if (list.length === 0) {
      return null;
    }
    const id = this.selectedCourseId();
    return list.find((course) => course.id === id) ?? list[0];
  });

  protected readonly toast = signal<ToastFeedback | null>(null);
  protected readonly formatClassFormat = formatClassFormatLabel;

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.toastTimeoutId !== null) {
        clearTimeout(this.toastTimeoutId);
      }
    });
  }

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      this.isLoadingCourses.set(false);
      return;
    }

    this.coordinatorService
      .getAllocatedCourses()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoadingCourses.set(false)),
      )
      .subscribe({
        next: (list) => {
          this.courses.set(list);
          if (list.length > 0) {
            const requestedCourseId = Number(this.route.snapshot.queryParamMap.get('courseId'));
            const matching = Number.isFinite(requestedCourseId)
              ? list.find((c) => c.id === requestedCourseId)
              : undefined;
            this.selectedCourseId.set(matching ? matching.id : list[0].id);
          }
        },
        error: () => {
          this.onNotify({
            kind: 'danger',
            message: 'Não foi possível carregar os cursos alocados ao coordenador.',
          });
        },
      });
  }

  protected onCourseChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      const nextId = Number(target.value);
      if (Number.isNaN(nextId)) {
        return;
      }
      this.selectedCourseId.set(nextId);
      const next = this.courses().find((course) => course.id === nextId);
      if (next) {
        this.onNotify({
          kind: 'info',
          message: `Contexto alterado para ${next.name}.`,
        });
      }
    }
  }

  protected onNotify(feedback: ToastFeedback): void {
    this.toast.set(feedback);
    if (this.toastTimeoutId !== null) {
      clearTimeout(this.toastTimeoutId);
    }
    this.toastTimeoutId = setTimeout(() => {
      this.toast.set(null);
      this.toastTimeoutId = null;
    }, 3500);
  }
}
