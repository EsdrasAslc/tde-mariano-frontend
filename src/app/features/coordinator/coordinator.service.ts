import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CoordinatorCourse,
  CoordinatorExamDeadline,
  CoordinatorExamDecisionPayload,
  CoordinatorExamReviewResponse,
  CoordinatorProfessor,
  CourseSubject,
  CreateCourseSubjectPayload,
  CreateInvitePayload,
  FacultyInviteLink,
  SaveExamDeadlinePayload,
} from './coordinator.models';

@Service()
export class CoordinatorService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/coordinator';

  getAllocatedCourses(): Observable<CoordinatorCourse[]> {
    return this.http.get<CoordinatorCourse[]>(`${this.baseUrl}/courses`);
  }

  getAvailableProfessors(): Observable<CoordinatorProfessor[]> {
    return this.http.get<CoordinatorProfessor[]>(`${this.baseUrl}/professors`);
  }

  getCourseSubjects(courseId: number): Observable<CourseSubject[]> {
    return this.http.get<CourseSubject[]>(`${this.baseUrl}/courses/${courseId}/subjects`);
  }

  addSubjectToCourse(
    courseId: number,
    payload: CreateCourseSubjectPayload,
  ): Observable<CourseSubject> {
    return this.http.post<CourseSubject>(`${this.baseUrl}/courses/${courseId}/subjects`, payload);
  }

  removeSubjectFromCourse(courseId: number, subjectId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/courses/${courseId}/subjects/${subjectId}`);
  }

  getAllocatedProfessors(courseId: number): Observable<CoordinatorProfessor[]> {
    return this.http.get<CoordinatorProfessor[]>(
      `${this.baseUrl}/courses/${courseId}/professors`,
    );
  }

  allocateProfessorToSubject(
    courseId: number,
    professorId: number,
    subjectId: number,
  ): Observable<CoordinatorProfessor> {
    return this.http.post<CoordinatorProfessor>(
      `${this.baseUrl}/courses/${courseId}/professors/${professorId}/subjects/${subjectId}`,
      {},
    );
  }

  unallocateProfessorFromSubject(
    courseId: number,
    professorId: number,
    subjectId: number,
  ): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/courses/${courseId}/professors/${professorId}/subjects/${subjectId}`,
    );
  }

  removeProfessorFromCourse(courseId: number, professorId: number): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/courses/${courseId}/professors/${professorId}`,
    );
  }

  getCourseInvites(courseId: number): Observable<FacultyInviteLink[]> {
    return this.http.get<FacultyInviteLink[]>(`${this.baseUrl}/courses/${courseId}/invites`);
  }

  createCourseInvite(
    courseId: number,
    payload: CreateInvitePayload,
  ): Observable<FacultyInviteLink> {
    return this.http.post<FacultyInviteLink>(
      `${this.baseUrl}/courses/${courseId}/invites`,
      payload,
    );
  }

  revokeCourseInvite(courseId: number, inviteId: number): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/courses/${courseId}/invites/${inviteId}`,
    );
  }

  getCourseSubmittedExams(courseId: number): Observable<CoordinatorExamReviewResponse[]> {
    return this.http.get<CoordinatorExamReviewResponse[]>(
      `${this.baseUrl}/courses/${courseId}/exams`,
    );
  }

  reviewSubmittedExam(
    examId: number,
    payload: CoordinatorExamDecisionPayload,
  ): Observable<CoordinatorExamReviewResponse> {
    return this.http.patch<CoordinatorExamReviewResponse>(
      `${this.baseUrl}/exams/${examId}/review`,
      payload,
    );
  }

  getCourseDeadlines(courseId: number): Observable<CoordinatorExamDeadline[]> {
    return this.http.get<CoordinatorExamDeadline[]>(
      `${this.baseUrl}/courses/${courseId}/deadlines`,
    );
  }

  createCourseDeadline(
    courseId: number,
    payload: SaveExamDeadlinePayload,
  ): Observable<CoordinatorExamDeadline> {
    return this.http.post<CoordinatorExamDeadline>(
      `${this.baseUrl}/courses/${courseId}/deadlines`,
      payload,
    );
  }

  updateDeadline(
    deadlineId: number,
    payload: SaveExamDeadlinePayload,
  ): Observable<CoordinatorExamDeadline> {
    return this.http.put<CoordinatorExamDeadline>(
      `${this.baseUrl}/deadlines/${deadlineId}`,
      payload,
    );
  }

  deleteDeadline(deadlineId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/deadlines/${deadlineId}`);
  }
}
