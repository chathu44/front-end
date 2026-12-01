export interface AdminRepresentation {
  id?: number;
  adminCode?: string;
  user?: { id?: number; firstName?: string; lastName?: string; login?: string };
  phone?: string;
  status?: { id?: number; name?: string };
}
