import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { catchError, finalize, forkJoin, map, of } from 'rxjs';
import { Footer } from '../../components/footer/footer';
import {
  AdminCourse,
  AdminSubject,
  AdminTabId,
  AdminToast,
  AdminUser,
} from './admin.models';
import { AdminService } from './admin.service';
import { AdminHeader } from './components/admin-header/admin-header';
import { CoordinatorAllocationTab } from './components/coordinator-allocation-tab/coordinator-allocation-tab';
import { CoursesManagementTab } from './components/courses-management-tab/courses-management-tab';
import { ProfilesDeletionTab } from './components/profiles-deletion-tab/profiles-deletion-tab';
import { SubjectsCurriculumTab } from './components/subjects-curriculum-tab/subjects-curriculum-tab';

const VALID_TABS: readonly AdminTabId[] = [
  'courses',
  'coordinators',
  'subjects',
  'profiles',
];

@Component({
  selector: 'app-admin',
  imports: [
    AdminHeader,
    Footer,
    CoursesManagementTab,
    CoordinatorAllocationTab,
    SubjectsCurriculumTab,
    ProfilesDeletionTab,
  ],
  templateUrl: './admin.html',
  styleUrl: './admin.css',
})
export class Admin implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly adminService = inject(AdminService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);

  private toastTimeoutId: ReturnType<typeof setTimeout> | null = null;

  private readonly routeTab = toSignal(
    this.route.data.pipe(map((data) => data['adminTab'] as AdminTabId | undefined)),
    { initialValue: undefined },
  );

  protected readonly activeTab = computed<AdminTabId>(() => {
    const candidate = this.routeTab();
    return candidate && VALID_TABS.includes(candidate) ? candidate : 'courses';
  });

  protected readonly courses = signal<readonly AdminCourse[]>([]);
  protected readonly subjects = signal<readonly AdminSubject[]>([]);
  protected readonly users = signal<readonly AdminUser[]>([]);
  protected readonly isLoading = signal(false);
  protected readonly toast = signal<AdminToast | null>(null);

  protected readonly coordinatorsCount = computed(
    () => this.users().filter((u) => u.roleName === 'COORDENADOR').length,
  );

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
    this.loadAdminData();
  }

  protected loadAdminData(): void {
    this.isLoading.set(true);
    forkJoin({
      courses: this.adminService.getCourses().pipe(catchError(() => of<AdminCourse[]>([]))),
      subjects: this.adminService.getSubjects().pipe(catchError(() => of<AdminSubject[]>([]))),
      users: this.adminService.getUsers().pipe(catchError(() => of<AdminUser[]>([]))),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe(({ courses, subjects, users }) => {
        this.courses.set(courses);
        this.subjects.set(subjects);
        this.users.set(users);
      });
  }

  protected onNotify(feedback: AdminToast): void {
    this.toast.set(feedback);
    if (this.toastTimeoutId !== null) {
      clearTimeout(this.toastTimeoutId);
    }
    this.toastTimeoutId = setTimeout(() => {
      this.toast.set(null);
      this.toastTimeoutId = null;
    }, 4000);
  }
}
