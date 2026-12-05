import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthUser } from '../../core/auth/auth.service';

export interface UpdateProfilePayload {
  readonly name: string;
  readonly email: string;
  readonly oldPassword?: string;
  readonly password?: string;
}

export interface AllocatedCourseResponse {
  readonly id: number;
  readonly code: string;
  readonly name: string;
  readonly shifts: readonly string[];
  readonly role: 'Professor' | 'Coordenador';
}

export interface UserProfileResponse {
  readonly id: number;
  readonly name: string;
  readonly email: string;
  readonly roleId: number | null;
  readonly roleName: 'ADMIN' | 'COORDENADOR' | 'PROFESSOR' | null;
  readonly createdAt: string | null;
  readonly allocatedCourses: readonly AllocatedCourseResponse[];
  readonly authoredQuestionsCount: number;
  readonly approvedQuestionsCount: number;
  readonly pendingQuestionsCount: number;
}
@Service()
export class ProfileService {
  private readonly http = inject(HttpClient);

  updateProfile(userId: number, payload: UpdateProfilePayload): Observable<AuthUser> {
    return this.http.put<AuthUser>(`/api/users/${userId}`, payload);
  }

  getMyProfile(): Observable<UserProfileResponse> {
    return this.http.get<UserProfileResponse>('/api/users/me/profile');
  }
}
