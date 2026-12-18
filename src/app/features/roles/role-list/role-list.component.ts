import { showFeedback } from '@shared/utils/save-alert';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Observable, expand, finalize, map, reduce } from 'rxjs';
import { OperationsApi, StaffRow, TimeLog, downloadOperationsFile } from '@data/operations/operations.api';
import { operationsQuery } from '../operations-query';
import { confirmAction } from '@shared/utils/confirmation';
import { Component, TemplateRef, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgbDropdownModule, NgbModal, NgbModalRef, NgbModalModule, NgbPaginationModule, NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { AuthenticationService } from '@core/auth/auth.service';
import { ThemedNativeSelectDirective } from '../../products/themed-select/themed-native-select.directive';

@Component({
  selector: 'app-role-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    NgbDropdownModule,
    NgbPaginationModule,
    NgbModalModule,
    NgbTooltipModule,
    ThemedNativeSelectDirective
  ],
  templateUrl: './role-list.component.html',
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

      &.btn-delete:hover {
        background: #F6F3F9;
        color: #53174D;
        border-color: #C9B6C7;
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
export class RoleListComponent implements OnInit {
  private readonly api = inject(OperationsApi);
  private readonly destroy = inject(DestroyRef);
  private readonly auth = inject(AuthenticationService);
  private readonly expanded = new Set<string>();

  activeTab: 'directory' | 'timelogs' = 'directory';
  paginatedStaff: StaffRow[] = [];
  staffTotal = 0;
  counts = { all: 0, moderators: 0, riders: 0 };
  pageSize = 8;
  currentPage = 1;
  selectedRole = 'all';
  selectedStatus = 'all';
  searchTerm = '';
  loading = false;
  error = '';
  busy = false;

  paginatedTimeLogs: TimeLog[] = [];
  timeLogTotal = 0;
  timeLogCurrentPage = 1;
  timeLogPageSize = 10;
  timeLogSearch = '';
  timeLogFilterEvent = 'all';
  timeLogLoading = false;
  timeLogError = '';
  selectedTimeLog: TimeLog | null = null;
  correctionTimestamp = '';
  correctionReason = '';
  correctionNotes = '';
  timeLogModalRef?: NgbModalRef;
  selectedStaff: StaffRow | null = null;
  availableRoles: Array<{ value: string; label: string }> = [
    { value: 'Staff', label: 'Staff' },
    { value: 'Rider', label: 'Delivery Rider' },
    { value: 'Dispatcher', label: 'Dispatcher' },
    { value: 'Admin', label: 'Admin' },
  ];
  formStaff = { name: '', email: '', phone: '', role: 'Staff', cnic: '' };
  password = '';
  isEditing = false;
  private editing: StaffRow | null = null;
  private createdId: string | null = null;
  private activeModalRef?: NgbModalRef;
  formError = '';

  constructor(private modalService: NgbModal) {}

  get isAdmin(): boolean { return this.auth.user?.role === 'Admin'; }
  get canCorrectTimeLogs(): boolean { return !!this.auth.user; }
  get currentStartIndex(): number { return this.staffTotal ? (this.currentPage - 1) * this.pageSize + 1 : 0; }
  get currentEndIndex(): number { return Math.min(this.currentPage * this.pageSize, this.staffTotal); }

  private get staffFilters() {
    return { search: this.searchTerm.trim(), role: this.selectedRole, status: this.selectedStatus };
  }

  private get timeFilters() {
    return { search: this.timeLogSearch.trim(), eventType: this.timeLogFilterEvent };
  }

  private readonly staffQuery = operationsQuery(
    () => this.api.directory({ ...this.staffFilters, page: this.currentPage, pageSize: this.pageSize }),
    result => {
      this.loading = false;
      this.error = result ? '' : 'Could not load staff. Use Reload to try again.';
      this.paginatedStaff = result?.data ?? [];
      this.staffTotal = result?.total ?? 0;
      if (result) {
        this.counts = { all: result.summary.total, moderators: result.summary.staff, riders: result.summary.riders };
        const last = Math.max(1, Math.ceil(result.total / result.pageSize));
        if (result.page > last) this.loadStaff(last);
      }
    },
  );

  private readonly timeQuery = operationsQuery(
    () => this.api.logs<TimeLog>('TimeLogs', { ...this.timeFilters, page: this.timeLogCurrentPage, pageSize: this.timeLogPageSize }),
    result => {
      this.timeLogLoading = false;
      this.timeLogError = result ? '' : 'Could not load time logs. Use Reload to try again.';
      this.paginatedTimeLogs = result?.data ?? [];
      this.timeLogTotal = result?.total ?? 0;
    },
  );

  ngOnInit(): void { this.loadStaff(1); }

  selectTab(tab: 'directory' | 'timelogs'): void {
    this.activeTab = tab;
    if (tab === 'timelogs') this.loadTimeLogs(this.timeLogCurrentPage);
  }

  loadStaff(page: number, delay = 0): void {
    this.currentPage = page;
    this.loading = true;
    this.error = '';
    this.expanded.clear();
    this.staffQuery(delay);
  }

  loadTimeLogs(page: number, delay = 0): void {
    this.timeLogCurrentPage = page;
    this.timeLogLoading = true;
    this.timeLogError = '';
    this.timeQuery(delay);
  }

  toggleRowExpand(id: string): void {
    if (this.expanded.has(id)) this.expanded.delete(id);
    else this.expanded.add(id);
  }

  isRowExpanded(id: string): boolean { return this.expanded.has(id); }
  onSearchChange(): void { this.loadStaff(1, 300); }
  clearSearch(): void { this.searchTerm = ''; this.loadStaff(1); }
  setRoleTab(role: string): void { this.selectedRole = role; this.loadStaff(1); }

  resetFilters(): void {
    if (this.activeTab === 'timelogs') {
      this.timeLogSearch = '';
      this.timeLogFilterEvent = 'all';
      this.loadTimeLogs(1);
      return;
    }
    this.selectedRole = 'all';
    this.selectedStatus = 'all';
    this.clearSearch();
  }

  statusLabel(row: StaffRow): string {
    if (!row.isActive) return 'Suspended';
    if (row.kind === 'Rider') return row.isOnline ? 'Online' : 'Offline';
    return 'Active';
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'Active':
        return 'bg-success-subtle text-success border border-success-subtle';
      case 'On Delivery':
        return 'bg-info-subtle text-info border border-info-subtle';
      case 'Off Duty':
        return 'bg-secondary-subtle text-secondary border border-secondary-subtle';
      case 'Suspended':
        return 'bg-danger-subtle text-danger border border-danger-subtle';
      default:
        return 'bg-light text-dark border';
    }
  }

  openCreateModal(content: TemplateRef<unknown>): void {
    if (!this.isAdmin) return;
    this.editing = null;
    this.formStaff = { name: '', email: '', phone: '', role: 'Staff', cnic: '' };
    this.loadAssignableRoles(true);
    this.openForm(content);
  }

  openEditModal(staff: StaffRow, content: TemplateRef<unknown>): void {
    if (staff.kind !== 'Staff') return;
    this.editing = staff;
    const role = staff.role || 'Staff';
    this.formStaff = { name: staff.name, email: staff.email ?? '', phone: staff.phone ?? '', role, cnic: '' };
    this.loadAssignableRoles(false);
    this.openForm(content);
  }

  private loadAssignableRoles(includeRider: boolean): void {
    const base: Array<{ value: string; label: string }> = [
      { value: 'Staff', label: 'Staff' },
      ...(includeRider ? [{ value: 'Rider', label: 'Delivery Rider' }] : []),
      { value: 'Dispatcher', label: 'Dispatcher' },
      { value: 'Admin', label: 'Admin' },
    ];
    if (this.formStaff.role && !base.some(item => item.value === this.formStaff.role)) {
      base.push({ value: this.formStaff.role, label: this.formStaff.role });
    }
    this.availableRoles = base;

    if (!this.isAdmin) return;
    this.api.matrix().pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: res => {
        const merged = new Map<string, string>(base.map(item => [item.value, item.label]));
        for (const role of res.roles ?? []) {
          if (!role.role || role.roleType === 'Customer' || role.roleType === 'Rider') continue;
          if (!merged.has(role.role)) merged.set(role.role, role.role);
        }
        this.availableRoles = Array.from(merged, ([value, label]) => ({ value, label }));
      },
      error: () => {},
    });
  }

  private openForm(content: TemplateRef<unknown>): void {
    this.isEditing = !!this.editing;
    this.createdId = null;
    this.password = '';
    this.formError = '';
    this.activeModalRef = this.modalService.open(content, { size: 'lg', centered: true, backdrop: 'static', beforeDismiss: () => !this.busy });
    this.activeModalRef.hidden.pipe(takeUntilDestroyed(this.destroy)).subscribe(() => { this.password = ''; });
  }

  openDetailModal(staff: StaffRow, content: TemplateRef<unknown>): void {
    this.selectedStaff = staff;
    this.modalService.open(content, { size: 'lg', centered: true });
  }

  saveStaff(): void {
    if (this.busy || (!this.editing && !this.isAdmin)) return;
    const contact = {
      name: this.formStaff.name.trim(),
      phone: this.formStaff.phone.trim(),
      email: this.formStaff.email.trim(),
      ...(this.isAdmin && this.formStaff.role ? { role: this.formStaff.role } : {}),
    };
    if (!contact.name || !contact.phone || !contact.email || (!this.editing && !this.createdId && this.password.length < 12)) {
      this.formError = 'Enter a name, phone, email, and a password of at least 12 characters for a new account.';
      showFeedback(this.formError, 'warning');
      return;
    }
    this.busy = true;
    this.formError = '';
    const existing = this.editing?.id ?? this.createdId;
    const account = existing ? this.api.update(existing, contact).pipe(map(() => existing))
      : this.api.create(contact, this.password).pipe(map(result => {
        this.createdId = result.id;
        this.password = '';
        return result.id;
      }));
    account.pipe(
      takeUntilDestroyed(this.destroy),
      finalize(() => { this.busy = false; }),
    ).subscribe({
      next: () => {
        this.activeModalRef?.close();
        this.loadStaff(this.currentPage);
        showFeedback('Staff saved.');
      },
      error: error => {
        this.formError = this.createdId
          ? 'Account created. The remaining changes could not be saved. Retry to update the same account.'
          : error.error?.title || 'Could not finish saving staff. Reload the directory to check any saved changes.';
        showFeedback(this.formError, 'error');
      },
    });
  }

  async deleteStaff(staff: StaffRow): Promise<void> {
    if (!this.isAdmin || staff.kind !== 'Staff' || this.busy) return;
    if (staff.isActive && !await confirmAction('Suspend access for ' + staff.name + '?', 'Suspend staff account?', 'Suspend')) return;
    if (this.destroy.destroyed || this.busy) return;
    this.mutateStaff(this.api.status(staff.id, !staff.isActive), staff.isActive ? 'Staff access suspended.' : 'Staff access restored.');
  }

  private mutateStaff(request: Observable<void>, message: string): void {
    this.busy = true;
    request.pipe(takeUntilDestroyed(this.destroy), finalize(() => { this.busy = false; })).subscribe({
      next: () => { showFeedback(message); this.loadStaff(this.currentPage); },
      error: error => { this.error = error.error?.title || 'Could not update staff.'; },
    });
  }

  exportToCsv(): void {
    if (this.activeTab === 'timelogs') {
      this.api.exportLogs('TimeLogs', this.timeFilters).pipe(takeUntilDestroyed(this.destroy)).subscribe({
        next: file => downloadOperationsFile(file, 'al-amin-time-logs'),
        error: () => { this.timeLogError = 'Could not export time logs.'; },
      });
      return;
    }
    const query = { ...this.staffFilters, page: 1, pageSize: 100 };
    this.api.directory(query).pipe(
      expand(result => result.data.length && result.page * result.pageSize < result.total
        ? this.api.directory({ ...query, page: result.page + 1 }) : EMPTY),
      reduce((rows, result) => rows.concat(result.data), [] as StaffRow[]),
      takeUntilDestroyed(this.destroy),
    ).subscribe({
      next: rows => {
        const csv = [['Staff ID', 'Name', 'Role', 'Phone', 'Email', 'Status'],
          ...rows.map(row => [row.id, row.name, row.role, row.phone, row.email, this.statusLabel(row)])]
          .map(row => row.map(value => {
            const text = value ?? '';
            const safe = /^(?:\s*[=+@-]|[\t\r\n])/.test(text) ? "'" + text : text;
            return '"' + safe.replace(/"/g, '""') + '"';
          }).join(',')).join('\r\n');
        downloadOperationsFile(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'al-amin-staff');
      },
      error: () => { this.error = 'Could not export staff.'; },
    });
  }

  openTimeLogCorrection(log: TimeLog, content: TemplateRef<unknown>): void {
    this.selectedTimeLog = log;
    this.correctionTimestamp = new Date(Date.parse(log.timestamp) - new Date(log.timestamp).getTimezoneOffset() * 60000)
      .toISOString().slice(0, 19);
    this.correctionReason = '';
    this.correctionNotes = '';
    this.formError = '';
    this.timeLogModalRef = this.modalService.open(content, { centered: true, backdrop: 'static', beforeDismiss: () => !this.busy });
  }

  confirmTimeLogCorrection(): void {
    const log = this.selectedTimeLog;
    const correction = new Date(this.correctionTimestamp);
    const reason = [this.correctionReason.trim(), this.correctionNotes.trim()].filter(Boolean).join(' - ');
    if (!log || this.busy) return;
    if (!Number.isFinite(correction.getTime()) || !reason || reason.length > 500) {
      this.formError = 'Enter a valid timestamp and a correction reason of up to 500 characters.';
      showFeedback(this.formError, 'warning');
      return;
    }
    this.busy = true;
    this.formError = '';
    this.api.correct(log, correction.toISOString(), reason)
      .pipe(takeUntilDestroyed(this.destroy), finalize(() => { this.busy = false; })).subscribe({
        next: () => { this.timeLogModalRef?.close(); this.loadTimeLogs(this.timeLogCurrentPage); },
        error: error => {
          this.formError = error.error?.title || 'Could not save the correction.';
          showFeedback(this.formError, 'error');
        },
      });
  }
}

export { RoleListComponent as RoleList };
