import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable, switchMap } from 'rxjs';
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
  readonly profilePicture: string | null;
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

  uploadAvatar(croppedDataUrl: string): Observable<AuthUser> {
    const formData = new FormData();
    formData.append('file', this.dataUrlToBlob(croppedDataUrl), 'avatar.png');

    return this.http
      .post<{ url: string }>('/api/media/upload', formData)
      .pipe(
        switchMap((uploaded) =>
          this.http.put<AuthUser>('/api/users/me/avatar', { profilePicture: uploaded.url }),
        ),
      );
  }

  removeAvatar(): Observable<AuthUser> {
    return this.http.delete<AuthUser>('/api/users/me/avatar');
  }

  private dataUrlToBlob(dataUrl: string): Blob {
    const [header, base64] = dataUrl.split(',');
    const mimeMatch = header.match(/data:(.*?);/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/png';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mimeType });
  }
}
