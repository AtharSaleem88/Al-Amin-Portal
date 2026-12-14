import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, expand, finalize, reduce, switchMap } from 'rxjs';
import { AccessProfile, AccessRole, OperationsApi, StaffRow, downloadOperationsFile } from '@data/operations/operations.api';
import { operationsQuery } from '../operations-query';
import { Component, TemplateRef, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgbDropdownModule, NgbActiveModal, NgbModal, NgbModalModule, NgbPaginationModule, NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { PermissionItem, PermissionModule } from './data';
import { ThemedNativeSelectDirective } from '../../products/themed-select/themed-native-select.directive';

@Component({
  selector: 'app-permissions',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NgbDropdownModule,
    NgbModalModule,
    NgbPaginationModule,
    NgbTooltipModule,
    ThemedNativeSelectDirective
  ],
  templateUrl: './permissions.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  styles: [`
    .font-jost {
      font-family: 'Poppins', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    /* Console Container Card */
    .cat-main-card {
      border: 1px solid #EBE5F1;
      border-radius: 12px;
      box-shadow: 0 1px 3px rgba(41, 14, 40, 0.04);
      background: #ffffff;
      overflow: hidden;
    }

    /* KPI Metrics Cards */
    .cat-metric-card {
      border: 1px solid #EBE5F1;
      border-radius: 12px;
      box-shadow: 0 1px 3px rgba(41, 14, 40, 0.04);
      background: #ffffff;
      padding: 16px 18px;
      height: 100%;
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 16px rgba(41, 14, 40, 0.08);
        border-color: #DAD0E6;
      }
    }
    .cat-metric-icon {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      flex-shrink: 0;
    }

    /* Segmented Controls for Status Tabs */
    .filter-segmented-control {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      background: #F6F3F9;
      padding: 4px;
      border-radius: 8px;
      border: 1px solid #EBE5F1;
    }
    .segment-btn {
      padding: 5px 12px;
      font-size: 12.5px;
      font-weight: 600;
      border-radius: 6px;
      border: none;
      background: transparent;
      color: #836999;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.15s ease;

      &:hover:not(.active) {
        color: #290E28;
        background: rgba(255, 255, 255, 0.6);
      }

      &.active {
        background: #ffffff;
        color: #53174D;
        box-shadow: 0 1px 3px rgba(41, 14, 40, 0.08);
      }
    }
    .count-pill {
      font-size: 11px;
      padding: 1px 7px;
      border-radius: 10px;
      background: #EBE5F1;
      color: #654A73;
      font-weight: 600;

      .active & {
        background: #F4F1F7;
        color: #53174D;
      }
    }

    /* Search Box Wrapper */
    .search-box-wrapper {
      position: relative;
      min-width: 250px;
      max-width: 320px;

      .search-icon {
        position: absolute;
        left: 11px;
        top: 50%;
        transform: translateY(-50%);
        color: #AE98C8;
        font-size: 15px;
        pointer-events: none;
      }

      .search-input {
        padding-left: 32px;
        padding-right: 30px;
        height: 34px;
        border-radius: 7px;
        border: 1px solid #DAD0E6;
        font-size: 12.5px;
        color: #290E28;
        background: #ffffff;
        transition: all 0.15s ease;

        &:focus {
          border-color: #53174D;
          box-shadow: 0 0 0 3px rgba(83, 23, 77, 0.1);
        }
      }

      .clear-search-btn {
        position: absolute;
        right: 8px;
        top: 50%;
        transform: translateY(-50%);
        border: none;
        background: transparent;
        color: #AE98C8;
        padding: 0;
        cursor: pointer;
        display: flex;
        align-items: center;
        font-size: 14px;

        &:hover {
          color: #654A73;
        }
      }
    }

    /* Secondary Filter Strip */
    .filter-bar-strip {
      background: #FBFAFD;
      border-top: 1px solid #F6F3F9;
      padding: 10px 16px;
    }
    .filter-control-wrap {
      display: inline-flex;
      align-items: center;
      gap: 7px;

      .filter-title {
        font-size: 11.5px;
        font-weight: 600;
        color: #836999;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        white-space: nowrap;
      }

      .filter-dropdown {
        height: 32px;
        border-radius: 6px;
        border: 1px solid #DAD0E6;
        font-size: 12px;
        font-weight: 500;
        color: #391E3D;
        background-color: #ffffff;
        padding: 4px 10px;
        cursor: pointer;

        &:focus {
          border-color: #53174D;
          box-shadow: 0 0 0 2px rgba(83, 23, 77, 0.1);
        }
      }
    }

    /* Table Styles */
    .table-clean {
      th {
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.5px;
        text-transform: uppercase;
        color: #654A73;
        background: #FBFAFC;
        border-bottom: 1px solid #EBE5F1;
        padding: 11px 16px;
        user-select: none;
      }
      td {
        padding: 12px 16px;
        font-size: 13px;
        border-bottom: 1px solid #F6F3F9;
        vertical-align: middle;
      }
      tbody tr {
        transition: background-color 0.15s ease;
        &:hover {
          background-color: #FBFAFC;
        }
      }
    }

    /* Action Buttons */
    .cat-action-btn {
      width: 30px;
      height: 30px;
      border-radius: 6px;
      border: 1px solid #EBE5F1;
      background: #ffffff;
      color: #836999;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.15s ease;
      text-decoration: none;

      &:hover {
        background: #F6F3F9;
        color: #53174D;
        border-color: #DAD0E6;
      }
    }

    /* Permission Module Card */
    .permission-module-card {
      border: 1px solid #EBE5F1;
      border-radius: 10px;
      background: #ffffff;
      overflow: hidden;
      margin-bottom: 16px;
      transition: all 0.15s ease;

      &:hover {
        border-color: #DAD0E6;
      }

      .module-card-header {
        background: #FBFAFC;
        padding: 12px 16px;
        border-bottom: 1px solid #EBE5F1;
      }

      .permission-item-row {
        padding: 11px 16px;
        border-bottom: 1px solid #F6F3F9;
        transition: background-color 0.12s ease;

        &:last-child {
          border-bottom: none;
        }

        &:hover {
          background-color: #FBFAFD;
        }
      }
    }

    /* Modal Button Styles */
    .btn-modal-cancel {
      padding: 7px 15px;
      font-size: 12.5px;
      font-weight: 600;
      border-radius: 7px;
      border: 1px solid #DAD0E6;
      background: #ffffff;
      color: #654A73;
      cursor: pointer;
      transition: all 0.15s ease;
      &:hover {
        background: #FBFAFC;
        color: #290E28;
      }
    }

    .btn-modal-primary {
      padding: 7px 16px;
      font-size: 12.5px;
      font-weight: 600;
      border-radius: 7px;
      border: 1px solid #53174D;
      background: #53174D;
      color: #ffffff;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.15s ease;
      box-shadow: 0 1px 2px rgba(83, 23, 77, 0.2);
      &:hover {
        background: #561A50;
        border-color: #561A50;
      }
    }
  `]
})
export class PermissionsComponent implements OnInit {
  private readonly api = inject(OperationsApi);
  private readonly destroy = inject(DestroyRef);
  private readonly expanded = new Set<string>();
  private readonly profiles = new Map<string, AccessProfile>();

  modules: PermissionModule[] = [];
  roles: (AccessRole & { label: string; icon: string })[] = [];
  selectedRoleName = '';
  private roleDraft = new Set<string>();
  activeTab: 'role-matrix' | 'user-overrides' | 'simulator' = 'role-matrix';
  userProfiles: { staffId: string; userId: string | null; staffName: string; role: string; phone: string }[] = [];
  selectedUserId = '';
  simulatorKey = '';
  preview: string[] | null = null;
  previewError = '';
  userSearchTerm = '';
  userFilterRole = 'all';
  userCurrentPage = 1;
  userPageSize = 8;
  userTotal = 0;
  staffCount = 0;
  userLoading = false;
  userError = '';
  loading = false;
  busy = false;
  actionFeedback: string | null = null;
  error = '';
  modalSelectedUser: PermissionsComponent['userProfiles'][number] | null = null;
  private modalProfile: AccessProfile | null = null;
  private draftOverrides: Record<string, boolean> = {};

  constructor(private modalService: NgbModal) {}

  get currentRoleDef() { return this.roles.find(item => item.role === this.selectedRoleName); }
  get canEditRole(): boolean { return !!this.currentRoleDef && !this.currentRoleDef.isProtected && !this.busy && !this.loading; }
  get canEditUser(): boolean { return !!this.modalProfile && !this.modalProfile.isProtected && !this.busy; }
  get currentUserProfile() { return this.userProfiles.find(user => user.staffId === this.selectedUserId); }
  get totalPermissionsCount(): number { return this.modules.reduce((total, module) => total + module.permissions.length, 0); }
  get supportedPermissions(): PermissionItem[] { return this.modules.flatMap(module => module.permissions).filter(item => item.isSupported); }
  get userStartIndex(): number { return this.userTotal ? (this.userCurrentPage - 1) * this.userPageSize + 1 : 0; }
  get userEndIndex(): number { return Math.min(this.userTotal, this.userCurrentPage * this.userPageSize); }
  get paginatedUsers() { return this.userLoading ? [] : this.userProfiles; }

  private get userFilters() {
    return { search: this.userSearchTerm.trim(), role: this.userFilterRole, status: 'all' };
  }

  private readonly userQuery = operationsQuery(
    () => this.api.directory({ ...this.userFilters, page: this.userCurrentPage, pageSize: this.userPageSize }),
    result => {
      this.userLoading = false;
      this.userError = result ? '' : 'Could not load personnel.';
      this.userProfiles = (result?.data ?? []).map(row => ({
        staffId: row.id, userId: row.userId, staffName: row.name, phone: row.phone ?? '', role: row.role,
      }));
      this.userTotal = result?.total ?? 0;
      this.staffCount = result?.summary.total ?? 0;
      this.selectedUserId = this.currentUserProfile ? this.selectedUserId : this.userProfiles.find(user => user.userId)?.staffId ?? '';
      if (this.activeTab === 'simulator') this.runPreview();
    },
  );

  private readonly previewQuery = operationsQuery(
    () => {
      const user = this.currentUserProfile;
      if (!user?.userId) return EMPTY;
      return this.api.profile(user.userId).pipe(switchMap(profile => this.api.preview(profile.userId, profile.overrides)));
    },
    result => {
      this.preview = result?.effectivePermissions ?? null;
      this.previewError = result ? '' : 'Could not calculate effective permissions.';
    },
  );

  ngOnInit(): void { this.reload(); this.loadUsers(1); }

  reload(): void {
    if (this.loading || this.busy) return;
    this.loading = true;
    this.error = '';
    this.api.matrix().pipe(takeUntilDestroyed(this.destroy), finalize(() => { this.loading = false; })).subscribe({
      next: result => {
        this.modules = result.modules;
        this.roles = result.roles.map(role => ({ ...role, label: role.role, icon: 'solar:shield-linear' }));
        this.selectRole(this.currentRoleDef?.role ?? this.roles[0]?.role ?? '');
        this.simulatorKey = this.supportedPermissions[0]?.key ?? '';
      },
      error: () => { this.error = 'Could not load the permission matrix. Use Reload to try again.'; },
    });
  }

  selectTab(tab: PermissionsComponent['activeTab']): void {
    this.activeTab = tab;
    if (tab === 'simulator') this.runPreview();
  }

  selectRole(name: string): void {
    this.selectedRoleName = name;
    this.roleDraft = new Set(this.currentRoleDef?.allowedKeys);
  }

  loadUsers(page: number, delay = 0): void {
    this.userCurrentPage = page;
    this.userLoading = true;
    this.userError = '';
    this.expanded.clear();
    this.userQuery(delay);
  }

  onUserSearchChange(): void { this.loadUsers(1, 300); }
  clearUserSearch(): void { this.userSearchTerm = ''; this.loadUsers(1); }
  resetUserFilters(): void { this.userFilterRole = 'all'; this.clearUserSearch(); }

  toggleUserExpand(id: string): void {
    if (this.expanded.has(id)) this.expanded.delete(id);
    else {
      this.expanded.add(id);
      const userId = this.userProfiles.find(user => user.staffId === id)?.userId;
      if (userId && !this.profiles.has(id)) {
        this.api.profile(userId).pipe(takeUntilDestroyed(this.destroy)).subscribe({
          next: profile => this.profiles.set(id, profile),
          error: () => { this.userError = 'Could not load personnel permissions.'; },
        });
      }
    }
  }

  isUserExpanded(id: string): boolean { return this.expanded.has(id); }
  isRolePermitted(key: string): boolean { return this.roleDraft.has(key); }
  getRoleActiveCount(role: string): number {
    return role === this.selectedRoleName ? this.roleDraft.size : this.roles.find(item => item.role === role)?.allowedKeys.length ?? 0;
  }
  getUserActiveCount(id: string): number | null { return this.profiles.get(id)?.effectivePermissions.length ?? null; }

  toggleRolePermission(key: string): void {
    if (!this.canEditRole) return;
    if (this.roleDraft.has(key)) this.roleDraft.delete(key);
    else this.roleDraft.add(key);
  }

  toggleModuleForRole(module: PermissionModule, grant: boolean): void {
    if (!this.canEditRole) return;
    for (const key of module.permissions.filter(item => item.isSupported).map(item => item.key)) {
      if (grant) this.roleDraft.add(key);
      else this.roleDraft.delete(key);
    }
  }

  resetRoleToDefaults(): void { this.selectRole(this.selectedRoleName); }

  saveRolePermissions(): void {
    const role = this.currentRoleDef;
    if (!role || !this.canEditRole) return;
    const keys = [...this.roleDraft];
    this.busy = true;
    this.error = '';
    this.api.saveRole(role.id, keys).pipe(takeUntilDestroyed(this.destroy), finalize(() => { this.busy = false; })).subscribe({
      next: () => {
        role.allowedKeys = keys;
        this.profiles.clear();
        this.actionFeedback = 'Role permissions saved.';
      },
      error: error => { this.error = error.error?.title || 'Could not save role permissions.'; },
    });
  }

  runPreview(): void {
    this.preview = null;
    this.previewError = '';
    this.previewQuery();
  }

  isUserPermitted(id: string, key: string): boolean {
    return this.draftOverrides[key] ?? this.profiles.get(id)?.effectivePermissions.includes(key) ?? false;
  }

  toggleUserPermission(id: string, key: string): void {
    if (!this.canEditUser) return;
    const original = this.modalProfile!;
    const next = !this.isUserPermitted(id, key);
    if (next !== original.effectivePermissions.includes(key)) this.draftOverrides[key] = next;
    else if (Object.hasOwn(original.overrides, key)) this.draftOverrides[key] = original.overrides[key];
    else delete this.draftOverrides[key];
  }

  openUserCustomModal(user: PermissionsComponent['userProfiles'][number], content: TemplateRef<unknown>): void {
    if (!user.userId || this.busy) return;
    this.busy = true;
    this.error = '';
    this.api.profile(user.userId).pipe(takeUntilDestroyed(this.destroy), finalize(() => { this.busy = false; })).subscribe({
      next: profile => {
        this.modalSelectedUser = user;
        this.modalProfile = profile;
        this.profiles.set(user.staffId, profile);
        this.draftOverrides = { ...profile.overrides };
        this.modalService.open(content, { size: 'xl', centered: true, backdrop: 'static', beforeDismiss: () => !this.busy });
      },
      error: () => { this.error = 'Could not load the selected user’s permissions.'; },
    });
  }

  resetUserToRoleDefaults(user: PermissionsComponent['userProfiles'][number]): void {
    if (!user.userId || this.busy) return;
    this.busy = true;
    this.error = '';
    this.api.resetOverrides(user.userId).pipe(
      switchMap(() => this.api.profile(user.userId!)),
      takeUntilDestroyed(this.destroy), finalize(() => { this.busy = false; }),
    ).subscribe({
      next: profile => {
        this.profiles.set(user.staffId, profile);
        this.actionFeedback = 'User overrides reset.';
      },
      error: error => { this.error = error.error?.title || 'Could not reset user overrides.'; },
    });
  }

  saveUserPermissions(modal: NgbActiveModal): void {
    const user = this.modalSelectedUser;
    if (!user?.userId || !this.canEditUser) return;
    this.busy = true;
    this.error = '';
    this.api.saveOverrides(user.userId, this.draftOverrides).pipe(
      takeUntilDestroyed(this.destroy), finalize(() => { this.busy = false; }),
    ).subscribe({
      next: () => {
        this.profiles.delete(user.staffId);
        this.actionFeedback = 'User permissions saved.';
        modal.close();
      },
      error: error => { this.error = error.error?.title || 'Could not save user permissions.'; },
    });
  }

  exportPermissionsToCsv(): void {
    if (this.activeTab === 'role-matrix') {
      this.exportRows(['Role', 'Permissions'], this.roles.map(role => [role.role, role.allowedKeys.join(', ')]));
      return;
    }
    const query = { ...this.userFilters, page: 1, pageSize: 100 };
    this.api.directory(query).pipe(
      expand(result => result.data.length && result.page * result.pageSize < result.total
        ? this.api.directory({ ...query, page: result.page + 1 }) : EMPTY),
      reduce((rows, result) => rows.concat(result.data), [] as StaffRow[]),
      takeUntilDestroyed(this.destroy),
    ).subscribe({
      next: rows => this.exportRows(['Staff ID', 'Name', 'Role'], rows.map(row => [row.id, row.name, row.role])),
      error: () => { this.error = 'Could not export personnel.'; },
    });
  }

  private exportRows(headers: string[], rows: string[][]): void {
    const csv = [headers, ...rows].map(row => row.map(value => {
      const safe = /^(?:\s*[=+@-]|[\t\r\n])/.test(value) ? "'" + value : value;
      return '"' + safe.replace(/"/g, '""') + '"';
    }).join(',')).join('\r\n');
    downloadOperationsFile(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'al-amin-access');
  }
}

export { PermissionsComponent as Permissions };
