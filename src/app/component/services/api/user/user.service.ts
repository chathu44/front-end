import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { environment } from 'src/environments/environment';
import { UserAuthService } from './user-auth.service';
import {
  LoginRepresentation,
  RegisterRepresentation,
  UserDto,
} from '../module/login-representation';
import { UserRequest } from '../module/user-representation';

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private readonly baseUrl = environment.apiUrl;
  private readonly noAuthHeaders = new HttpHeaders({ 'No-Auth': 'True' });

  constructor(
    private httpClient: HttpClient,
    private userAuthService: UserAuthService,
  ) {}

  logout(): Observable<void> {
    return this.httpClient
      .post<void>(`${this.baseUrl}/logout`, {})
      .pipe(tap(() => this.userAuthService.clear()));
  }

  login(loginData: LoginRepresentation): Observable<UserDto> {
    return this.httpClient
      .post<UserDto>(`${this.baseUrl}/login`, loginData, {
        headers: this.noAuthHeaders,
      })
      .pipe(tap((user) => this.persistSession(user)));
  }

  register(data: RegisterRepresentation): Observable<UserDto> {
    return this.httpClient.post<UserDto>(`${this.baseUrl}/register`, data, {
      headers: this.noAuthHeaders,
    });
  }

  getManagedUsers(
    page: number,
    size: number,
    search = '',
    status = '',
  ): Observable<any> {
    let params: any = { page: page.toString(), size: size.toString() };
    if (search.trim()) params.search = search.trim();
    if (status) params.status = status;
    return this.httpClient.get(`${this.baseUrl}/api/v1/users`, { params });
  }

  createManagedUser(value: UserRequest): Observable<any> {
    return this.httpClient.post(`${this.baseUrl}/api/v1/users`, value);
  }

  updateManagedUser(id: number, value: UserRequest): Observable<any> {
    return this.httpClient.put(`${this.baseUrl}/api/v1/users/${id}`, value);
  }

  setManagedUserEnabled(id: number, enabled: boolean): Observable<any> {
    return this.httpClient.patch(
      `${this.baseUrl}/api/v1/users/${id}/enabled`,
      null,
      {
        params: { enabled: String(enabled) },
      },
    );
  }

  disableManagedUser(id: number): Observable<any> {
    return this.httpClient.delete(`${this.baseUrl}/api/v1/users/${id}`);
  }

  getAuthIds(userId: number): Observable<number[]> {
    const url = `${this.baseUrl}/get-auth-ids/${userId}`;

    return this.httpClient.get<any>(url).pipe(
      map((response: any): number[] => {
        const candidates = [
          response?.data?.dataList,
          response?.dataList,
          response?.data?.content,
          response?.content,
          response?.data,
          response,
        ];
        const values =
          candidates.find((candidate) => Array.isArray(candidate)) ?? [];
        return values
          .map((item: any) =>
            Number(
              item && typeof item === 'object'
                ? (item.auth_id ??
                    item.authId ??
                    item.authID ??
                    item.authenticationId)
                : item,
            ),
          )
          .filter((id: number) => Number.isFinite(id));
      }),
      tap((ids: number[]) => this.userAuthService.setAuthIds(ids)),
    );
  }

  private persistSession(user: UserDto): void {
    if (user?.token) {
      this.userAuthService.setToken(user.token);
      this.userAuthService.setUser(user);
    }
  }
}
