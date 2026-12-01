import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import {
  CommonDataItem,
  PrivilegeGroup,
  PrivilegeService,
  SystemPrivilegeList,
} from '../services/api/privilege/privilege.service';
import { UserAuthService } from '../services/api/user/user-auth.service';
import { UserService } from '../services/api/user/user.service';
import { ToastService } from '../services/toast.service';

import { Observable, of } from 'rxjs';
import {
  filterStatusOptions,
  findStatusById,
  normalizeLookupName,
  unwrapApiList,
} from '../services/lookup-utils';

@Component({
  selector: 'app-privilege',
  templateUrl: './privilege.component.html',
  styleUrls: ['./privilege.component.scss'],
})
export class PrivilegeComponent implements OnInit {
  tableFilters: { [key: string]: string } = {};

  @ViewChild('groupModal') groupModal!: TemplateRef<any>;
  @ViewChild('confirmModal') confirmModal!: TemplateRef<any>;

  groups: PrivilegeGroup[] = [];
  groups$: Observable<PrivilegeGroup[]> = of([]);
  selectedGroupId: number | null = null;
  selectedGroupName = '';
  groupForm: PrivilegeGroup = { groupName: '', groupDescription: '' };

  availablePrivileges: CommonDataItem[] = [];
  assignedPrivileges: CommonDataItem[] = [];
  private originalPrivilegeIds = new Set<number>();

  availableUsers: CommonDataItem[] = [];
  assignedUsers: CommonDataItem[] = [];
  private originalUserIds = new Set<number>();

  systemPrivileges: SystemPrivilegeList | null = null;
  myAuthIds: number[] = [];
  myUserId: number | null = null;

  private modalRef?: NgbModalRef;
  private pendingDeleteId: number | null = null;

  page = 0;
  pageSize = 5;
  totalPages = 0;
  totalElements = 0;
  pageSizeOptions = [5, 10, 20];

  constructor(
    private privilegeService: PrivilegeService,
    private userAuthService: UserAuthService,
    private userService: UserService,
    private modalService: NgbModal,
    private toast: ToastService,
  ) {}

  ngOnInit(): void {
    this.myUserId = this.userAuthService.getUserId();
    this.loadGroups();
    this.loadSystemPrivileges();

    if (this.myUserId) {
      this.userService.getAuthIds(this.myUserId).subscribe({
        next: (ids) => (this.myAuthIds = ids),
        error: () => (this.myAuthIds = []),
      });
    }
  }

  loadGroups(): void {
    this.privilegeService
      .getPrivilegeGroups(this.page, this.pageSize)
      .subscribe({
        next: (response: any) => {
          const list = response?.data?.dataList || [];
          const totalPages = response?.data?.totalPages || 0;
          if (list.length === 0 && this.page > 0 && this.page >= totalPages) {
            this.page = Math.max(totalPages - 1, 0);
            this.loadGroups();
            return;
          }
          this.groups = list;
          this.groups$ = of(list);
          this.page = response?.data?.page ?? this.page;
          this.totalPages = totalPages;
          this.totalElements = response?.data?.totalElements || 0;
        },
        error: () => this.toast.error('Failed to load privilege groups'),
      });
  }

  loadSystemPrivileges(): void {
    this.privilegeService.getSystemPrivileges().subscribe({
      next: (data) => (this.systemPrivileges = data),
    });
  }

  openCreateGroupModal(): void {
    this.groupForm = { groupName: '', groupDescription: '' };
    this.modalRef = this.modalService.open(this.groupModal, {
      centered: true,
      backdrop: 'static',
    });
  }

  createGroup(): void {
    const groupName = String(this.groupForm.groupName ?? '').trim();
    const groupDescription = String(
      this.groupForm.groupDescription ?? '',
    ).trim();
    if (groupName.length < 2 || groupName.length > 80) {
      this.toast.error('Group name must contain 2–80 characters');
      return;
    }
    if (groupDescription.length > 255) {
      this.toast.error('Group description cannot exceed 255 characters');
      return;
    }
    const payload: PrivilegeGroup = {
      ...this.groupForm,
      groupName,
      groupDescription,
    };
    this.privilegeService.createPrivilegeGroup(payload).subscribe({
      next: () => {
        this.toast.success('Privilege group created');
        this.modalRef?.close();
        this.loadGroups();
      },
      error: (err) =>
        this.toast.error(err.error?.message || 'Failed to create group'),
    });
  }

  askDeleteGroup(id: number): void {
    this.pendingDeleteId = id;
    this.modalRef = this.modalService.open(this.confirmModal, {
      centered: true,
    });
  }

  confirmDelete(): void {
    if (this.pendingDeleteId == null) {
      return;
    }
    const id = this.pendingDeleteId;
    this.privilegeService.deletePrivilegeGroup(id).subscribe({
      next: () => {
        this.toast.success('Privilege group removed');
        this.modalRef?.close();
        if (this.selectedGroupId === id) {
          this.selectedGroupId = null;
          this.onGroupChange();
        }
        this.loadGroups();
      },
      error: (err) =>
        this.toast.error(err.error?.message || 'Failed to delete group'),
    });
  }

  onGroupChange(): void {
    this.selectedGroupName =
      this.groups.find(
        (group) => Number(group.id) === Number(this.selectedGroupId),
      )?.groupName ?? '';
    if (!this.selectedGroupId) {
      this.availablePrivileges = [];
      this.assignedPrivileges = [];
      this.availableUsers = [];
      this.assignedUsers = [];
      return;
    }

    this.privilegeService
      .getAvailablePrivileges(this.selectedGroupId)
      .subscribe({
        next: (data) => (this.availablePrivileges = data),
        error: () => this.toast.error('Failed to load available privileges'),
      });
    this.privilegeService
      .getAssignedPrivileges(this.selectedGroupId)
      .subscribe({
        next: (data) => {
          this.assignedPrivileges = data;
          this.originalPrivilegeIds = new Set(data.map((d) => d.id));
        },
        error: () => this.toast.error('Failed to load assigned privileges'),
      });

    this.privilegeService.getAvailableUsers(this.selectedGroupId).subscribe({
      next: (data) => (this.availableUsers = data),
      error: () => this.toast.error('Failed to load available users'),
    });
    this.privilegeService.getAssignedUsers(this.selectedGroupId).subscribe({
      next: (data) => {
        this.assignedUsers = data;
        this.originalUserIds = new Set(data.map((d) => d.id));
      },
      error: () => this.toast.error('Failed to load assigned users'),
    });
  }

  assignPrivilege(item: CommonDataItem): void {
    this.availablePrivileges = this.availablePrivileges.filter(
      (a) => a.id !== item.id,
    );
    this.assignedPrivileges = [...this.assignedPrivileges, item];
  }

  unassignPrivilege(item: CommonDataItem): void {
    this.assignedPrivileges = this.assignedPrivileges.filter(
      (a) => a.id !== item.id,
    );
    this.availablePrivileges = [...this.availablePrivileges, item];
  }

  savePrivileges(): void {
    if (!this.selectedGroupId) {
      return;
    }
    const current = new Set(this.assignedPrivileges.map((a) => a.id));
    const addedData = this.assignedPrivileges.filter(
      (a) => !this.originalPrivilegeIds.has(a.id),
    );
    const removedData = [...this.originalPrivilegeIds]
      .filter((id) => !current.has(id))
      .map((id) => ({ id, description: '' }));

    this.privilegeService
      .saveGroupPrivileges(this.selectedGroupId, { addedData, removedData })
      .subscribe({
        next: () => {
          this.toast.success('Group privileges saved');
          this.onGroupChange();
        },
        error: () => this.toast.error('Failed to save privileges'),
      });
  }

  assignUser(item: CommonDataItem): void {
    this.availableUsers = this.availableUsers.filter((a) => a.id !== item.id);
    this.assignedUsers = [...this.assignedUsers, item];
  }

  unassignUser(item: CommonDataItem): void {
    this.assignedUsers = this.assignedUsers.filter((a) => a.id !== item.id);
    this.availableUsers = [...this.availableUsers, item];
  }

  saveUsers(): void {
    if (
      !this.selectedGroupId ||
      this.selectedGroupName.toLowerCase() === 'administrators'
    ) {
      return;
    }
    const current = new Set(this.assignedUsers.map((a) => a.id));
    const addedData = this.assignedUsers.filter(
      (a) => !this.originalUserIds.has(a.id),
    );
    const removedData = [...this.originalUserIds]
      .filter((id) => !current.has(id))
      .map((id) => ({ id, description: '' }));

    this.privilegeService
      .saveGroupUsers(this.selectedGroupId, { addedData, removedData })
      .subscribe({
        next: () => {
          this.toast.success('Group users saved');
          this.onGroupChange();
        },
        error: () => this.toast.error('Failed to save users'),
      });
  }

  goToPage(nextPage: number): void {
    if (nextPage < 0 || nextPage >= this.totalPages || nextPage === this.page) {
      return;
    }
    this.page = nextPage;
    this.loadGroups();
  }

  changePageSize(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    this.pageSize = value;
    this.page = 0;
    this.loadGroups();
  }

  get pageNumbers(): number[] {
    return Array.from({ length: this.totalPages }, (_, index) => index);
  }
}
