import { Component, OnInit } from '@angular/core';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import swal from 'sweetalert';
import { AdminService } from '../services/api/admin/admin.service';
import {
  CommonDataItem,
  PrivilegeGroup,
  PrivilegeService,
} from '../services/api/privilege/privilege.service';
import { StatusService } from '../services/api/status/status.service';
import { PermissionHelperService } from '../services/permission-helper.service';
import { normalizeLookupName, unwrapApiList } from '../services/lookup-utils';
import { ToastService } from '../services/toast.service';

interface AdminRow {
  id: number;
  adminCode?: string;
  user?: any;
  phone?: string;
  status?: any;
}

interface AdminFormModel {
  id: number | null;
  adminCode: string;
  userId: number | null;
  phone: string;
  statusId: number | null;
}

@Component({
  selector: 'app-admin',
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.scss'],
})
export class AdminComponent implements OnInit {
  admins: AdminRow[] = [];
  allAdminUserIds = new Set<number>();
  userOptions: CommonDataItem[] = [];
  statusOptions: any[] = [];

  loading = false;
  saving = false;
  showForm = false;
  searchText = '';
  canCreate = false;
  canUpdate = false;
  canDelete = false;

  form: AdminFormModel = this.emptyForm();

  page = 0;
  pageSize = 5;
  totalPages = 0;
  totalElements = 0;
  readonly pageSizeOptions = [5, 10, 20];

  constructor(
    private adminService: AdminService,
    private privilegeService: PrivilegeService,
    private statusService: StatusService,
    private permissionHelper: PermissionHelperService,
    private toast: ToastService,
  ) {}

  ngOnInit(): void {
    this.canCreate = this.permissionHelper.has(11);
    this.canUpdate = this.permissionHelper.has(12);
    this.canDelete = this.permissionHelper.has(13);
    this.loadLookups();
    this.loadAdmins();
  }

  private emptyForm(): AdminFormModel {
    return { id: null, adminCode: '', userId: null, phone: '', statusId: null };
  }

  loadLookups(): void {
    this.statusService.GetAllStatus().subscribe({
      next: (response: any) => {
        this.statusOptions = unwrapApiList(response);
        const active = this.statusOptions.find(
          (item) =>
            normalizeLookupName(item?.name ?? item?.statusName) === 'active',
        );
        if (active && this.form.statusId == null) {
          this.form.statusId = Number(active.id);
        }
      },
      error: () => this.toast.error('Unable to load account statuses.'),
    });

    this.privilegeService.getPrivilegeGroups().subscribe({
      next: (response: any) => {
        const groups = (unwrapApiList(response) as PrivilegeGroup[]).filter(
          (group) => group.id != null,
        );
        if (!groups.length) {
          this.userOptions = [];
          return;
        }
        const referenceGroup = groups[0];
        forkJoin({
          available: this.privilegeService
            .getAvailableUsers(referenceGroup.id!)
            .pipe(catchError(() => of([] as CommonDataItem[]))),
          assigned: this.privilegeService
            .getAssignedUsers(referenceGroup.id!)
            .pipe(catchError(() => of([] as CommonDataItem[]))),
        }).subscribe(({ available, assigned }) => {
          const userMap = new Map<number, CommonDataItem>();
          [...available, ...assigned].forEach((user) => {
            if (user.id != null) userMap.set(Number(user.id), user);
          });
          this.userOptions = Array.from(userMap.values()).sort((a, b) =>
            String(a.description).localeCompare(String(b.description)),
          );
        });
      },
      error: () => this.toast.error('Unable to load registered user accounts.'),
    });
  }

  loadAdmins(): void {
    this.loading = true;
    forkJoin({
      page: this.adminService.getAdmins(this.page, this.pageSize),
      all: this.adminService.getAdmins(),
    }).subscribe({
      next: ({ page, all }) => {
        const paged = page?.data ?? page;
        const records = Array.isArray(paged?.dataList)
          ? paged.dataList
          : unwrapApiList(page);
        const totalPages = Number(paged?.totalPages ?? 0);
        if (!records.length && this.page > 0 && this.page >= totalPages) {
          this.page = Math.max(totalPages - 1, 0);
          this.loadAdmins();
          return;
        }

        this.admins = records;
        this.page = Number(paged?.page ?? this.page);
        this.totalPages = totalPages;
        this.totalElements = Number(paged?.totalElements ?? records.length);
        this.allAdminUserIds = new Set(
          unwrapApiList(all)
            .map((item: any) => Number(item?.user?.id))
            .filter((id: number) => Number.isFinite(id)),
        );
        this.loading = false;
      },
      error: (error) => {
        console.error('Admin list error:', error);
        this.loading = false;
        this.toast.error(
          error?.error?.message || 'Unable to load administrators.',
        );
      },
    });
  }

  get selectableUsers(): CommonDataItem[] {
    return this.userOptions.filter(
      (user) =>
        !this.allAdminUserIds.has(Number(user.id)) ||
        Number(user.id) === Number(this.form.userId),
    );
  }

  get filteredAdmins(): AdminRow[] {
    const query = this.searchText.trim().toLowerCase();
    if (!query) return this.admins;
    return this.admins.filter((admin) =>
      [
        admin.id,
        admin.adminCode,
        admin.user?.firstName,
        admin.user?.lastName,
        admin.user?.login,
        admin.phone,
        this.statusName(admin.status),
      ]
        .join(' ')
        .toLowerCase()
        .includes(query),
    );
  }

  get activeAdminCount(): number {
    return this.admins.filter(
      (admin) =>
        normalizeLookupName(this.statusName(admin.status)) === 'active',
    ).length;
  }

  get inactiveAdminCount(): number {
    return this.admins.length - this.activeAdminCount;
  }

  openCreateForm(): void {
    if (!this.canCreate) return;
    this.form = this.emptyForm();
    const active = this.statusOptions.find(
      (item) =>
        normalizeLookupName(item?.name ?? item?.statusName) === 'active',
    );
    this.form.statusId = active?.id == null ? null : Number(active.id);
    this.showForm = true;
  }

  openEditForm(admin: AdminRow): void {
    if (!this.canUpdate) return;
    this.form = {
      id: admin.id,
      adminCode: admin.adminCode ?? '',
      userId: admin.user?.id == null ? null : Number(admin.user.id),
      phone: admin.phone ?? '',
      statusId: admin.status?.id == null ? null : Number(admin.status.id),
    };
    this.showForm = true;
  }

  cancelForm(): void {
    this.showForm = false;
    this.form = this.emptyForm();
  }

  saveAdmin(): void {
    const isEdit = this.form.id !== null;
    if (isEdit ? !this.canUpdate : !this.canCreate) return;

    const adminCode = this.form.adminCode.trim();
    const phone = this.form.phone.trim();
    if (this.form.userId == null || this.form.statusId == null) {
      this.toast.error('Select a user account and an account status.');
      return;
    }
    if (adminCode.length > 50) {
      this.toast.error('Admin code cannot exceed 50 characters.');
      return;
    }
    if (phone.length > 20) {
      this.toast.error('Phone number cannot exceed 20 characters.');
      return;
    }

    const payload = {
      adminCode: adminCode || null,
      user: { id: Number(this.form.userId) },
      phone: phone || null,
      status: { id: Number(this.form.statusId) },
    };

    this.saving = true;
    const request = isEdit
      ? this.adminService.updateAdmin(this.form.id!, payload)
      : this.adminService.createAdmin(payload);

    request.subscribe({
      next: () => {
        this.saving = false;
        this.toast.success(
          isEdit ? 'Administrator updated.' : 'Administrator created.',
        );
        this.cancelForm();
        this.loadAdmins();
      },
      error: (error) => {
        this.saving = false;
        this.toast.error(
          error?.error?.message || 'Unable to save administrator details.',
        );
      },
    });
  }

  deleteAdmin(admin: AdminRow): void {
    if (!this.canDelete) return;
    swal({
      title: 'Remove administrator?',
      text: `Remove ${this.adminName(admin)} from administrator records?`,
      icon: 'warning',
      buttons: ['Cancel', 'Remove'],
      dangerMode: true,
    }).then((confirmed: boolean) => {
      if (!confirmed) return;
      this.adminService.deleteAdmin(admin.id).subscribe({
        next: () => {
          this.toast.success('Administrator record removed.');
          this.loadAdmins();
        },
        error: (error) =>
          this.toast.error(
            error?.error?.message || 'Unable to remove administrator.',
          ),
      });
    });
  }

  adminName(admin: AdminRow): string {
    const first = admin.user?.firstName ?? '';
    const last = admin.user?.lastName ?? '';
    return (
      `${first} ${last}`.trim() ||
      admin.user?.login ||
      `User #${admin.user?.id ?? ''}`
    );
  }

  statusName(status: any): string {
    return String(status?.name ?? status?.statusName ?? status ?? 'Unknown');
  }

  goToPage(nextPage: number): void {
    if (nextPage < 0 || nextPage >= this.totalPages || nextPage === this.page)
      return;
    this.page = nextPage;
    this.loadAdmins();
  }

  changePageSize(value: string): void {
    const nextSize = Number(value);
    if (!Number.isFinite(nextSize) || nextSize < 1) return;
    this.pageSize = nextSize;
    this.page = 0;
    this.loadAdmins();
  }

  get pageNumbers(): number[] {
    return Array.from({ length: this.totalPages }, (_, index) => index);
  }
}
