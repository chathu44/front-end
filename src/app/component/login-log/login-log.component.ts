import { Component, OnInit } from '@angular/core';
import {
  LoginLogRecord,
  LoginLogService,
} from '../services/api/login-log/login-log.service';
import { ToastService } from '../services/toast.service';

@Component({
  selector: 'app-login-log',
  templateUrl: './login-log.component.html',
  styleUrls: ['./login-log.component.scss'],
})
export class LoginLogComponent implements OnInit {
  logs: LoginLogRecord[] = [];
  loading = false;
  searchText = '';
  userTypeFilter = 'ALL';
  sessionFilter = 'ALL';
  page = 0;
  pageSize = 10;
  readonly pageSizeOptions = [10, 20, 50];

  constructor(
    private loginLogService: LoginLogService,
    private toast: ToastService,
  ) {}

  ngOnInit(): void {
    this.loadLogs();
  }

  loadLogs(): void {
    this.loading = true;
    this.loginLogService.getLoginLogs().subscribe({
      next: (records) => {
        this.logs = (records ?? [])
          .slice()
          .sort(
            (a, b) =>
              new Date(b.loginTime).getTime() - new Date(a.loginTime).getTime(),
          );
        this.page = 0;
        this.loading = false;
      },
      error: (error) => {
        console.error('Login log load error:', error);
        this.logs = [];
        this.loading = false;
        this.toast.error(
          error?.error?.message || 'Unable to load login activity.',
        );
      },
    });
  }

  get failedAttempts(): number {
    return this.logs.filter((log) => log.userId == null).length;
  }

  get staffLogins(): number {
    return this.logs.filter(
      (log) => String(log.userType).toLowerCase() === 'staff',
    ).length;
  }

  get openSessions(): number {
    return this.logs.filter((log) => log.userId != null && !log.logoutTime)
      .length;
  }

  get filteredLogs(): LoginLogRecord[] {
    const query = this.searchText.trim().toLowerCase();
    return this.logs.filter((log) => {
      const type = String(log.userType ?? '').toUpperCase();
      if (this.userTypeFilter !== 'ALL' && type !== this.userTypeFilter)
        return false;

      const state = this.sessionState(log);
      if (this.sessionFilter !== 'ALL' && state !== this.sessionFilter)
        return false;

      if (!query) return true;
      return [
        log.logId,
        log.userId ?? 'Guest',
        log.userType,
        log.ipAddress ?? '',
        state,
      ]
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  }

  get visibleLogs(): LoginLogRecord[] {
    const start = this.page * this.pageSize;
    return this.filteredLogs.slice(start, start + this.pageSize);
  }

  get totalPages(): number {
    return Math.ceil(this.filteredLogs.length / this.pageSize);
  }

  get pageNumbers(): number[] {
    return Array.from({ length: this.totalPages }, (_, index) => index);
  }

  sessionState(log: LoginLogRecord): 'FAILED' | 'ACTIVE' | 'COMPLETED' {
    if (log.userId == null) return 'FAILED';
    return log.logoutTime ? 'COMPLETED' : 'ACTIVE';
  }

  sessionLabel(log: LoginLogRecord): string {
    const state = this.sessionState(log);
    if (state === 'FAILED') return 'Guest attempt';
    if (state === 'ACTIVE') return 'Session open';
    return 'Signed out';
  }

  accountLabel(log: LoginLogRecord): string {
    return log.userId == null
      ? 'Guest / unknown account'
      : `User #${log.userId}`;
  }

  goToPage(nextPage: number): void {
    if (nextPage < 0 || nextPage >= this.totalPages) return;
    this.page = nextPage;
  }

  changePageSize(value: string): void {
    const nextSize = Number(value);
    if (![10, 20, 50].includes(nextSize)) return;
    this.pageSize = nextSize;
    this.page = 0;
  }

  resetFilters(): void {
    this.searchText = '';
    this.userTypeFilter = 'ALL';
    this.sessionFilter = 'ALL';
    this.page = 0;
  }

  onFilterChanged(): void {
    this.page = 0;
  }
}
