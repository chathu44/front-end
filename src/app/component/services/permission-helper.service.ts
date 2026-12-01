import { Injectable } from '@angular/core';
import { UserAuthService } from './api/user/user-auth.service';

export const AuthIds = {
  USER_VIEW: 1,
  USER_CREATE: 2,
  USER_UPDATE: 3,
  USER_DELETE: 4,

  MENU_DASHBOARD: 5,
  MENU_PERMISSION: 6,

  BUTTON_SAVE: 7,
  BUTTON_DELETE: 8,

  ADMIN_VIEW: 10,
  ADMIN_CREATE: 11,
  ADMIN_UPDATE: 12,
  ADMIN_DELETE: 13,
  LOGIN_LOG_VIEW: 14,

  STAFF_VIEW: 20,
  STAFF_CREATE: 21,
  STAFF_UPDATE: 22,
  STAFF_DELETE: 23,

  PARENT_VIEW: 30,
  PARENT_CREATE: 31,
  PARENT_UPDATE: 32,
  PARENT_DELETE: 33,

  CHILD_VIEW: 40,
  CHILD_CREATE: 41,
  CHILD_UPDATE: 42,
  CHILD_DELETE: 43,

  CLASSROOM_VIEW: 50,
  CLASSROOM_CREATE: 51,
  CLASSROOM_UPDATE: 52,
  CLASSROOM_DELETE: 53,

  PROGRAM_VIEW: 60,
  PROGRAM_CREATE: 61,
  PROGRAM_UPDATE: 62,
  PROGRAM_DELETE: 63,

  ENROLLMENT_VIEW: 70,
  ENROLLMENT_CREATE: 71,
  ENROLLMENT_UPDATE: 72,
  ENROLLMENT_DELETE: 73,

  ATTENDANCE_VIEW: 80,
  ATTENDANCE_CREATE: 81,
  ATTENDANCE_UPDATE: 82,
  ATTENDANCE_DELETE: 83,

  MEAL_VIEW: 90,
  MEAL_CREATE: 91,
  MEAL_UPDATE: 92,
  MEAL_DELETE: 93,

  INCIDENT_VIEW: 100,
  INCIDENT_CREATE: 101,
  INCIDENT_UPDATE: 102,
  INCIDENT_DELETE: 103,

  FEE_VIEW: 110,
  FEE_CREATE: 111,
  FEE_UPDATE: 112,
  FEE_DELETE: 113,

  STUDENT_VIEW: 120,
  STUDENT_CREATE: 121,
  STUDENT_UPDATE: 122,
  STUDENT_DELETE: 123,

  COURSE_VIEW: 130,
  COURSE_CREATE: 131,
  COURSE_UPDATE: 132,
  COURSE_DELETE: 133,

  TEACHER_VIEW: 140,
  TEACHER_CREATE: 141,
  TEACHER_UPDATE: 142,
  TEACHER_DELETE: 143,
} as const;

@Injectable({ providedIn: 'root' })
export class PermissionHelperService {
  constructor(private userAuthService: UserAuthService) {}

  has(authId: number): boolean {
    return this.userAuthService
      .getAuthIds()
      .some((id) => Number(id) === Number(authId));
  }

  hasAny(...authIds: number[]): boolean {
    const mine = this.userAuthService.getAuthIds().map((id) => Number(id));
    return authIds.some((id) => mine.includes(Number(id)));
  }
}
