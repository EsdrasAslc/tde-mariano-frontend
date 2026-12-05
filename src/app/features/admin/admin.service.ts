import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import {
  AdminCourse,
  AdminSubject,
  AdminUser,
  CoursePayload,
  RegisterCoordinatorPayload,
  SpringPage,
  SubjectPayload,
  UpdateUserPayload,
} from './admin.models';

@Service()
export class AdminService {
  private readonly http = inject(HttpClient);

  getCourses(size = 100): Observable<AdminCourse[]> {
    const params = new HttpParams().set('size', String(size));
    return this.http
      .get<SpringPage<AdminCourse>>('/api/courses', { params })
      .pipe(map((page) => page.content ?? []));
  }

  createCourse(payload: CoursePayload): Observable<AdminCourse> {
    return this.http.post<AdminCourse>('/api/courses', payload);
  }

  updateCourse(id: number, payload: CoursePayload): Observable<AdminCourse> {
    return this.http.put<AdminCourse>(`/api/courses/${id}`, payload);
  }

  deleteCourse(id: number): Observable<void> {
    return this.http.delete<void>(`/api/courses/${id}`);
  }

  getSubjects(size = 200): Observable<AdminSubject[]> {
    const params = new HttpParams().set('size', String(size));
    return this.http
      .get<SpringPage<AdminSubject>>('/api/subjects', { params })
      .pipe(map((page) => page.content ?? []));
  }

  createSubject(payload: SubjectPayload): Observable<AdminSubject> {
    return this.http.post<AdminSubject>('/api/subjects', payload);
  }

  updateSubject(id: number, payload: SubjectPayload): Observable<AdminSubject> {
    return this.http.put<AdminSubject>(`/api/subjects/${id}`, payload);
  }

  deleteSubject(id: number): Observable<void> {
    return this.http.delete<void>(`/api/subjects/${id}`);
  }

  getUsers(size = 200): Observable<AdminUser[]> {
    const params = new HttpParams().set('size', String(size));
    return this.http
      .get<SpringPage<AdminUser>>('/api/users', { params })
      .pipe(map((page) => page.content ?? []));
  }

  updateUser(id: number, payload: UpdateUserPayload): Observable<AdminUser> {
    return this.http.put<AdminUser>(`/api/users/${id}`, payload);
  }

  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`/api/users/${id}`);
  }

  registerUser(payload: RegisterCoordinatorPayload): Observable<void> {
    return this.http.post<void>('/api/auth/register', payload);
  }
}
