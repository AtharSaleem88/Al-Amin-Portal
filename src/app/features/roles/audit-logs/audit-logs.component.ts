import { PortalTooltipModule } from '@shared/ui/portal-tooltip.module';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuditLog, OperationsApi, downloadOperationsFile } from '@data/operations/operations.api';
import { operationsQuery } from '../operations-query';
import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { ThemedNativeSelectDirective } from '../../products/themed-select/themed-native-select.directive';

const TYPE_LABELS: Record<string, string> = { Refund: 'Order', PortalOrders: 'Order', OrderLine: 'Order' };
const GUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** What an audit entry is about, in words. The stored ID is never shown. */
export function auditTarget(entry: Pick<AuditLog, 'entityType' | 'entityId' | 'entityName'>) {
  return {
    type: TYPE_LABELS[entry.entityType] ?? entry.entityType.replace(/([a-z])([A-Z])/g, '$1 $2'),
    name: entry.entityName || '',
    missing: entry.entityName === null && GUID.test(entry.entityId),
  };
}

@Component({
  selector: 'app-audit-logs',
  standalone: true,
  imports: [CommonModule, FormsModule, NgbPaginationModule, PortalTooltipModule, ThemedNativeSelectDirective],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './audit-logs.component.html',
  styles: [`
    .font-jost { font-family: 'Poppins', -apple-system, BlinkMacSystemFont, sans-serif; }
    .cat-main-card {
      border: 1px solid #EBE5F1;
      border-radius: 12px;
      box-shadow: 0 1px 3px rgba(41, 14, 40, 0.04);
      background: #ffffff;
    }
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
    .table-clean th {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      color: #654A73;
      background: #FBFAFC;
      border-bottom: 1px solid #EBE5F1;
      padding: 11px 14px;
    }
    .table-clean td {
      padding: 12px 14px;
      font-size: 12.5px;
      border-bottom: 1px solid #F6F3F9;
      vertical-align: middle;
    }
    .search-box-wrapper {
      position: relative;
      min-width: 240px;
      .search-icon {
        position: absolute;
        left: 11px;
        top: 50%;
        transform: translateY(-50%);
        color: #AE98C8;
        font-size: 15px;
      }
      .search-input {
        padding-left: 32px;
        height: 34px;
        border-radius: 7px;
        border: 1px solid #DAD0E6;
        font-size: 12.5px;
      }
    }
  `]
})
export class AuditLogsComponent implements OnInit {
  private readonly api = inject(OperationsApi);
  private readonly destroy = inject(DestroyRef);
  readonly targetOf = auditTarget;
  paginatedLogs: AuditLog[] = [];
  total = 0;
  selectedEntityType = 'all';
  searchTerm = '';
  pageSize = 25;
  currentPage = 1;
  loading = false;
  error = '';
  exportError = '';

  private get filters() {
    return { search: this.searchTerm.trim(), entityType: this.selectedEntityType };
  }

  private readonly query = operationsQuery(
    () => this.api.logs<AuditLog>('AuditLogs', { ...this.filters, page: this.currentPage, pageSize: this.pageSize }),
    result => {
      this.loading = false;
      this.error = result ? '' : 'Could not load audit logs. Use Reload to try again.';
      this.paginatedLogs = result?.data ?? [];
      this.total = result?.total ?? 0;
    },
  );

  ngOnInit(): void { this.load(1); }

  reloadLogs(): void {
    this.selectedEntityType = 'all';
    this.searchTerm = '';
    this.load(1);
  }

  load(page: number, delay = 0): void {
    this.currentPage = page;
    this.loading = true;
    this.error = '';
    this.query(delay);
  }

  exportAuditCsv(): void {
    this.exportError = '';
    this.api.exportLogs('AuditLogs', this.filters).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: file => downloadOperationsFile(file, 'al-amin-audit-log'),
      error: () => { this.exportError = 'Could not export audit logs.'; },
    });
  }
}
