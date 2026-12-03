import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { Footer } from '../../components/footer/footer';
import { Header } from '../../components/header/header';
import { AnnouncementsDeadlinesTab } from './components/announcements-deadlines-tab/announcements-deadlines-tab';
import { CourseManagementTab } from './components/course-management-tab/course-management-tab';
import { ExamReviewTab } from './components/exam-review-tab/exam-review-tab';
import {
  COORDINATOR_COURSES,
  CoordinatorCourse,
  CoordinatorTabId,
} from './coordinator.models';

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
export class Coordinator {
  private readonly route = inject(ActivatedRoute);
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

  protected readonly courses = COORDINATOR_COURSES;
  protected readonly selectedCourseId = signal(COORDINATOR_COURSES[0].id);

  protected readonly selectedCourse = computed<CoordinatorCourse>(() => {
    const id = this.selectedCourseId();
    return this.courses.find((course) => course.id === id) ?? this.courses[0];
  });

  protected readonly toast = signal<ToastFeedback | null>(null);

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.toastTimeoutId !== null) {
        clearTimeout(this.toastTimeoutId);
      }
    });
  }

  protected onCourseChange(event: Event): void {
    const target = event.target;
    if (target instanceof HTMLSelectElement) {
      this.selectedCourseId.set(target.value);
      const next = this.courses.find((course) => course.id === target.value);
      if (next) {
        this.onNotify({
          kind: 'info',
          message: `Contexto alterado para ${next.code} — ${next.name}.`,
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
