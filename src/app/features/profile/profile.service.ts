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

@Service()
export class ProfileService {
  private readonly http = inject(HttpClient);

  updateProfile(userId: number, payload: UpdateProfilePayload): Observable<AuthUser> {
    return this.http.put<AuthUser>(`/api/users/${userId}`, payload);
  }
}
