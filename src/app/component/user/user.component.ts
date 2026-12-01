import { Component, OnInit } from '@angular/core';
import { forkJoin, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import {
  CommonDataItem,
  PrivilegeGroup,
  PrivilegeService,
} from '../services/api/privilege/privilege.service';
import { ToastService } from '../services/toast.service';
import { PermissionHelperService } from '../services/permission-helper.service';
import { unwrapApiList } from '../services/lookup-utils';

interface UserAccessRow {
  id: number;
  fullName: string;
  groups: string[];
}

@Component({
  selector: 'app-user',
  templateUrl: './user.component.html',
  styleUrls: ['./user.component.scss'],
})
export class UserComponent implements OnInit {
  groups: PrivilegeGroup[] = [];
  users: UserAccessRow[] = [];
  searchText = '';
  loading = false;
  errorMessage = '';
  canCreate = false;
  canManageGroups = false;

  constructor(
    private privilegeService: PrivilegeService,
    private toast: ToastService,
    private permissionHelper: PermissionHelperService,
  ) {}

  ngOnInit(): void {
    this.canCreate = this.permissionHelper.has(2);
    this.canManageGroups = this.permissionHelper.has(6);
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading = true;
    this.errorMessage = '';

    this.privilegeService
      .getPrivilegeGroups()
      .pipe(
        map((response: any) => unwrapApiList(response) as PrivilegeGroup[]),
        switchMap((groups: PrivilegeGroup[]) => {
          this.groups = groups.filter((group) => group.id != null);
          if (!this.groups.length) {
            return of({ users: [] as UserAccessRow[], groups: this.groups });
          }

          const referenceGroup = this.groups[0];
          const allUsers$ = forkJoin({
            available: this.privilegeService
              .getAvailableUsers(referenceGroup.id!)
              .pipe(catchError(() => of([] as CommonDataItem[]))),
            assigned: this.privilegeService
              .getAssignedUsers(referenceGroup.id!)
              .pipe(catchError(() => of([] as CommonDataItem[]))),
          });
          const groupAssignments$ = forkJoin(
            this.groups.map((group) =>
              this.privilegeService.getAssignedUsers(group.id!).pipe(
                map((members) => ({ groupName: group.groupName, members })),
                catchError(() =>
                  of({
                    groupName: group.groupName,
                    members: [] as CommonDataItem[],
                  }),
                ),
              ),
            ),
          );

          return forkJoin({
            allUsers: allUsers$,
            assignments: groupAssignments$,
          }).pipe(
            map(({ allUsers, assignments }) => {
              const userMap = new Map<number, UserAccessRow>();
              [...allUsers.available, ...allUsers.assigned].forEach((user) => {
                if (user.id == null) return;
                userMap.set(Number(user.id), {
                  id: Number(user.id),
                  fullName: user.description || `User #${user.id}`,
                  groups: [],
                });
              });

              assignments.forEach(({ groupName, members }) => {
                members.forEach((member) => {
                  const row = userMap.get(Number(member.id));
                  if (row && !row.groups.includes(groupName)) {
                    row.groups.push(groupName);
                  }
                });
              });

              return {
                users: Array.from(userMap.values()).sort((a, b) =>
                  a.fullName.localeCompare(b.fullName),
                ),
                groups: this.groups,
              };
            }),
          );
        }),
      )
      .subscribe({
        next: (result) => {
          this.users = result.users;
          this.loading = false;
        },
        error: (error) => {
          console.error('User account overview error:', error);
          this.users = [];
          this.loading = false;
          this.errorMessage =
            'Unable to load registered accounts. Check the privilege group service and try again.';
          this.toast.error(this.errorMessage);
        },
      });
  }

  get filteredUsers(): UserAccessRow[] {
    const query = this.searchText.trim().toLowerCase();
    if (!query) return this.users;

    return this.users.filter((user) =>
      [String(user.id), user.fullName, user.groups.join(' ')]
        .join(' ')
        .toLowerCase()
        .includes(query),
    );
  }

  get assignedUserCount(): number {
    return this.users.filter((user) => user.groups.length > 0).length;
  }

  get unassignedUserCount(): number {
    return this.users.length - this.assignedUserCount;
  }
}
