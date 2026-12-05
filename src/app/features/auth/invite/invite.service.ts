import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';

export interface PublicInviteDetails {
  readonly id: number;
  readonly token: string;
  readonly courseId: number;
  readonly courseName: string;
  readonly subjectId: number | null;
  readonly subjectName: string | null;
  readonly roleName: string;
  readonly singleUse: boolean;
  readonly createdAt: string;
  readonly expiresAt: string;
}

export interface AcceptInvitePayload {
  readonly name: string;
  readonly email: string;
  readonly password: string;
}

@Service()
export class InviteService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/invites';

  getInvite(token: string): Observable<PublicInviteDetails> {
    return this.http.get<PublicInviteDetails>(`${this.baseUrl}/${encodeURIComponent(token)}`);
  }

  acceptInvite(token: string, payload: AcceptInvitePayload): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      `${this.baseUrl}/${encodeURIComponent(token)}/accept`,
      payload,
    );
  }
}
