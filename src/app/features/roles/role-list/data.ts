export type StaffRole = 'Branch Manager' | 'Staff' | 'Rider' | 'Dispatcher';

export interface BranchStaff {
  id: string;
  name: string;
  avatar?: string;
  role: StaffRole;
  branchId: string;
  branchName: string;
  branchCode: string;
  city: string;
  email: string;
  phone: string;
  cnic: string;
  shift: string;
  status: 'Active' | 'On Delivery' | 'Off Duty' | 'Suspended';
  joiningDate: string;
}

export const RAINBOW_STAFF_MEMBERS: BranchStaff[] = [];

export const RoleData = RAINBOW_STAFF_MEMBERS;
