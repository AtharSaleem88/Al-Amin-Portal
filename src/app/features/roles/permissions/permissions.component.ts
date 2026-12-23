import { showFeedback } from '@shared/utils/save-alert';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { AccessProfile, AccessRole, OperationsApi, StaffRow } from '@data/operations/operations.api';
import { AuthenticationService } from '@core/auth/auth.service';
import { operationsQuery } from '../operations-query';
import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, OnInit, TemplateRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgbActiveModal, NgbModal, NgbModalModule, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { PermissionModule } from './data';
import { ThemedNativeSelectDirective } from '../../products/themed-select/themed-native-select.directive';

/** Modules where every other permission needs the page to be visible. */
const viewFirst = ['orders.view', 'promotions.view', 'branch.view_settings'];

@Component({
  selector: 'app-permissions',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NgbModalModule,
    NgbPaginationModule,
    ThemedNativeSelectDirective,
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
  private readonly auth = inject(AuthenticationService);
  private readonly modal = inject(NgbModal);
  modules: PermissionModule[] = [];
  roles: (AccessRole & { label: string; icon: string })[] = [];
  selectedRoleName = '';
  private roleDraft = new Set<string>();
  userProfiles: StaffRow[] = [];
  userSearchTerm = '';
  userCurrentPage = 1;
  userPageSize = 25;
  userTotal = 0;
  userLoading = false;
  userError = '';
  loading = false;
  busy = false;
  error = '';
  selectedStaff: StaffRow | null = null;
  staffAccess: AccessProfile | null = null;
  staffOverrides: Record<string, boolean> = {};
  staffError = '';
  staffBusy = false;
  get isAdmin(): boolean { return this.auth.user?.role === 'Admin'; }
  get currentRoleDef() { return this.roles.find(item => item.role === this.selectedRoleName); }
  get canEditRole(): boolean { return !!this.currentRoleDef && !this.currentRoleDef.isProtected && !this.busy && !this.loading; }
  get paginatedUsers() { return this.userLoading ? [] : this.userProfiles; }

  private get userFilters() {
    return { search: this.userSearchTerm.trim(), role: 'all', status: 'all' };
  }

  private readonly userQuery = operationsQuery(
    () => this.api.directory({ ...this.userFilters, page: this.userCurrentPage, pageSize: this.userPageSize }),
    result => {
      this.userLoading = false;
      this.userError = result ? '' : 'Could not load personnel.';
      this.userProfiles = result?.data ?? [];
      this.userTotal = result?.total ?? 0;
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
        this.roles = result.roles
          .filter(role => !['customer', 'rider'].includes(role.role.trim().toLowerCase()))
          .map(role => ({ ...role, label: role.role, icon: 'solar:shield-linear' }));
        this.selectRole((this.currentRoleDef ?? this.roles.find(role => !role.isProtected) ?? this.roles[0])?.role ?? '');
      },
      error: () => { this.error = 'Could not load the permission matrix. Use Reload to try again.'; },
    });
  }

  selectRole(name: string): void {
    this.selectedRoleName = name;
    this.roleDraft = new Set(this.currentRoleDef?.allowedKeys);
  }

  loadUsers(page: number, delay = 0): void {
    this.userCurrentPage = page;
    this.userLoading = true;
    this.userError = '';
    this.userQuery(delay);
  }

  onUserSearchChange(): void { this.loadUsers(1, 300); }

  canEditUserPermissions(user: StaffRow): boolean {
    return this.isAdmin && (user.kind === 'Staff' || user.kind === 'Rider') && !!user.userId
      && ![user.role, ...(user.roles ?? [])].some(role => role.toLowerCase() === 'admin');
  }

  openStaffPermissions(user: StaffRow, content: TemplateRef<unknown>): void {
    if (!user.userId || !this.canEditUserPermissions(user) || this.staffBusy) return;
    this.staffBusy = true;
    this.userError = '';
    this.api.profile(user.userId).pipe(
      takeUntilDestroyed(this.destroy),
      finalize(() => { this.staffBusy = false; }),
    ).subscribe({
      next: profile => {
        if (profile.isProtected) {
          this.userError = 'Administrator permissions are protected.';
          return;
        }
        this.selectedStaff = user;
        this.staffAccess = profile;
        this.staffOverrides = { ...profile.overrides };
        this.staffError = '';
        this.modal.open(content, { size: 'lg', scrollable: true, beforeDismiss: () => !this.staffBusy });
      },
      error: error => { this.userError = error.error?.title || 'Could not load account permissions.'; },
    });
  }

  hasPermissionOverride(key: string): boolean {
    return Object.hasOwn(this.staffOverrides, key);
  }

  isUserPermissionEnabled(key: string): boolean {
    return this.hasPermissionOverride(key) ? this.staffOverrides[key] : this.inheritsPermission(key);
  }

  setStaffPermission(key: string, enabled: boolean): void {
    this.staffOverrides[key] = enabled;
  }

  inheritUserPermission(key: string): void {
    delete this.staffOverrides[key];
  }

  inheritsPermission(key: string): boolean {
    return !!(this.staffAccess?.roleDefaults.includes(key) || this.staffAccess?.legacyGrants.includes(key));
  }

  saveStaffPermissions(modal: NgbActiveModal): void {
    const user = this.selectedStaff;
    if (!user?.userId || !this.canEditUserPermissions(user) || !this.staffAccess || this.staffAccess.isProtected || this.staffBusy) return;
    this.staffBusy = true;
    this.staffError = '';
    this.api.saveOverrides(user.userId, { ...this.staffOverrides }).pipe(
      takeUntilDestroyed(this.destroy),
      finalize(() => { this.staffBusy = false; }),
    ).subscribe({
      next: () => {
        modal.close();
        showFeedback('Account permissions saved.');
      },
      error: error => { this.staffError = error.error?.title || 'Could not save account permissions.'; },
    });
  }

  isRolePermitted(key: string): boolean { return this.roleDraft.has(key); }
  toggleRolePermission(key: string): void {
    if (!this.canEditRole) return;
    const items = this.modules.find(module => module.permissions.some(item => item.key === key))?.permissions ?? [];
    const view = items.find(item => item.isSupported && /\.view(_settings)?$/.test(item.key))?.key;
    if (this.roleDraft.has(key)) {
      this.roleDraft.delete(key);
      // The other actions of these modules sit on the page this one opens.
      if (key === view && viewFirst.includes(key)) items.forEach(item => this.roleDraft.delete(item.key));
    } else {
      this.roleDraft.add(key);
      if (view && viewFirst.includes(view)) this.roleDraft.add(view);
    }
  }

  saveRolePermissions(): void {
    const role = this.currentRoleDef;
    if (!role || !this.canEditRole) return;
    const keys = [...this.roleDraft];
    this.busy = true;
    this.error = '';
    this.api.saveRole(role.id, keys).pipe(takeUntilDestroyed(this.destroy), finalize(() => { this.busy = false; })).subscribe({
      next: () => {
        role.allowedKeys = keys;
        showFeedback('Role permissions saved.');
      },
      error: error => { this.error = error.error?.title || 'Could not save role permissions.'; },
    });
  }

}

export { PermissionsComponent as Permissions };
