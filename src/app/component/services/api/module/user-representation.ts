export interface UserRequest {
  firstName: string;
  lastName: string;
  login: string;
  password?: string;
  enabled: boolean;
  groupIds: number[];
}

export interface UserRepresentation {
  id: number;
  firstName: string;
  lastName: string;
  login: string;
  enabled: boolean;
  accountStatus: 'Active' | 'Pending' | 'Disabled' | string;
  groupNames: string[];
  hasAdminProfile: boolean;
  hasStaffProfile: boolean;
}
