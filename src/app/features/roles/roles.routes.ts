import { Route } from '@angular/router';
import { RoleListComponent } from './role-list/role-list.component';
import { RoleEditComponent } from './role-edit/role-edit.component';
import { RoleAddComponent } from './role-add/role-add.component';
import { PermissionsComponent } from './permissions/permissions.component';
import { roleGuard } from '@core/guards/role.guard';
import { AuditLogsComponent } from './audit-logs/audit-logs.component';

export const ROLE_ROUTES: Route[] = [
  {
    path: '',
    redirectTo: 'list',
    pathMatch: 'full',
  },
  {
    path: 'list',
    component: RoleListComponent,
    canActivate: [roleGuard],
    data: { title: 'Staff', roles: ['Admin', 'Staff'], permission: 'staff.view' },
  },
  {
    path: 'permissions',
    component: PermissionsComponent,
    canActivate: [roleGuard],
    data: { title: 'Roles & Permissions', roles: ['Admin'] },
  },
  {
    path: 'audit-logs',
    component: AuditLogsComponent,
    canActivate: [roleGuard],
    data: { title: 'Audit Log', roles: ['Admin', 'Staff'], permission: 'staff.logs_read' },
  },
  {
    path: 'edit',
    component: RoleEditComponent,
    canActivate: [roleGuard],
    data: { title: 'Role Edit', roles: ['Admin'] },
  },
  {
    path: 'add',
    component: RoleAddComponent,
    canActivate: [roleGuard],
    data: { title: 'Role Add', roles: ['Admin'] },
  },
];

export const ROLES_ROUTES = ROLE_ROUTES;
