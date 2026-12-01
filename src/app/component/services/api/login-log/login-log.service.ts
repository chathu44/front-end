import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface LoginLogRecord {
  logId: number;
  userId: number | null;
  userType: 'Staff' | 'Guest' | string;
  loginTime: string;
  logoutTime: string | null;
  ipAddress: string | null;
}

@Injectable({ providedIn: 'root' })
export class LoginLogService {
  private readonly url = `${environment.apiUrl}/login-logs`;

  constructor(private http: HttpClient) {}

  getLoginLogs(): Observable<LoginLogRecord[]> {
    return this.http.get<LoginLogRecord[]>(this.url);
  }
}
