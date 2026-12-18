import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';
import { PermissionModule } from '@features/roles/permissions/data';

export interface Page<T> { data: T[]; total: number; page: number; pageSize: number }
export interface StaffRow {
  id: string;
  userId: string | null;
  kind: 'Staff' | 'Rider';
  name: string;
  phone: string | null;
  email: string | null;
  role: string;
  roles: string[];
  shift: string | null;
  isActive: boolean;
  isOnDuty: boolean;
  isOnline: boolean | null;
}

export interface StaffSummary { total: number; active: number; suspended: number; onDuty: number; staff: number; riders: number }
export interface StaffQuery { search: string; role: string; status: string; page: number; pageSize: number }
export interface StaffContact { name: string; phone: string; email: string; role?: string }
export interface TimeLog {
  id: string; timestamp: string; eventType: string; source: string; version: string;
  orderCode: string | null; staffName: string | null; riderName: string | null; actorName: string | null;
  isCorrected: boolean; correctionReason: string | null;
}
export interface AuditLog {
  id: string; timestamp: string; actorName: string; actorRole: string; action: string;
  entityType: string; entityId: string; oldValue: string | null; newValue: string | null; reason: string | null;
}
export interface AccessRole { id: string; role: string; roleType: string; allowedKeys: string[]; isProtected: boolean }
export interface AccessProfile {
  userId: string; isActive: boolean; isProtected: boolean; roleDefaults: string[];
  overrides: Record<string, boolean>; legacyGrants: string[]; effectivePermissions: string[];
}

@Injectable({ providedIn: 'root' })
export class OperationsApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(APP_CONFIG).apiBaseUrl;
  private readonly staff = this.base + '/Staff';
  private readonly roles = this.base + '/ApplicationRole';

  directory(query: StaffQuery) {
    return this.http.get<Page<StaffRow> & { summary: StaffSummary }>(this.staff + '/Directory', { params: { ...query } });
  }

  create(contact: StaffContact, password: string) {
    return this.http.post<{ id: string; userId: string }>(this.staff, { ...contact, password });
  }

  update(id: string, contact: StaffContact) {
    return this.http.put<void>(this.staff + '/' + encodeURIComponent(id), contact);
  }

  duty(id: string, shift: string, isOnDuty: boolean) {
    return this.http.put<void>(this.staff + '/' + encodeURIComponent(id) + '/Duty', { shift, isOnDuty });
  }

  status(id: string, isActive: boolean) {
    return this.http.put<void>(this.staff + '/' + encodeURIComponent(id) + '/Status', { isActive });
  }

  logs<T extends TimeLog | AuditLog>(type: 'TimeLogs' | 'AuditLogs', filters: Record<string, string | number>) {
    return this.http.get<Page<T>>(this.staff + '/' + type, { params: filters });
  }

  exportLogs(type: 'TimeLogs' | 'AuditLogs', filters: Record<string, string>) {
    return this.http.get(this.staff + '/' + type + '/Export', { params: filters, responseType: 'blob' });
  }

  correct(log: TimeLog, timestamp: string, reason: string) {
    return this.http.put<TimeLog>(this.staff + '/TimeLogs/' + encodeURIComponent(log.id) + '/Correction',
      { timestamp, reason, version: log.version });
  }

  matrix() {
    return this.http.get<{ modules: PermissionModule[]; roles: AccessRole[] }>(this.roles + '/PermissionMatrix');
  }

  saveRole(id: string, allowedKeys: string[]) {
    return this.http.put<void>(this.roles + '/' + encodeURIComponent(id) + '/Permissions', { allowedKeys });
  }

  profile(userId: string) {
    return this.http.get<AccessProfile>(this.permissionsUrl(userId));
  }

  saveOverrides(userId: string, overrides: Record<string, boolean>) {
    return this.http.put<void>(this.permissionsUrl(userId), overrides);
  }

  resetOverrides(userId: string) {
    return this.http.delete<void>(this.permissionsUrl(userId));
  }

  preview(userId: string, overrides: Record<string, boolean>) {
    return this.http.post<{ effectivePermissions: string[] }>(this.permissionsUrl(userId) + '/Preview', overrides);
  }

  private permissionsUrl(userId: string): string {
    return this.roles + '/Users/' + encodeURIComponent(userId) + '/Permissions';
  }
}

export function downloadOperationsFile(file: Blob, name: string): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
