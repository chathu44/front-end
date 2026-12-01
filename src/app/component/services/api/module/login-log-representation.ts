export interface LoginLogRepresentation {
  logId: number;
  userId: number | null;
  userLogin: string | null;
  userName: string;
  userType: 'Guest' | 'Staff' | 'Admin' | string;
  loginTime: string;
  logoutTime: string | null;
  ipAddress: string | null;
  attemptedLogin: string | null;
  loginStatus: 'SUCCESS' | 'FAILED' | string;
}
