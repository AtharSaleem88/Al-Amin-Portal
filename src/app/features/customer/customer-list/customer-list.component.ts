import { CommonModule } from '@angular/common';
import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { EMPTY, Subject, catchError, expand, finalize, of, reduce, startWith, switchMap, timer } from 'rxjs';
import { CustomerApi, CustomerDirectoryQuery, CustomerDirectoryRow, CustomerSegment } from '@data/customers/customer.api';
import { ThemedNativeSelectDirective } from '../../products/themed-select/themed-native-select.directive';

@Component({
  selector: 'app-customer-list',
  standalone: true,
  imports: [CommonModule, FormsModule, NgbPaginationModule, ThemedNativeSelectDirective],
  templateUrl: './customer-list.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  styles: [`
    .customer-segments {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, max(9.5rem, calc((100% - 3rem) / 5))), 1fr));
      gap: 0.75rem;
    }

    .segment-card {
      display: grid;
      grid-template-rows: auto auto 1fr;
      gap: .35rem;
      min-width: 0;
      padding: 1rem;
      text-align: start;
      color: var(--bs-body-color);
      background: var(--bs-body-bg);
      border: 1px solid var(--bs-border-color);
      border-radius: .75rem;
      cursor: pointer;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;

      &:hover,
      &.active { border-color: var(--rh-primary); }

      &.active { box-shadow: inset 3px 0 var(--rh-secondary); }

      &:focus-visible {
        outline: 2px solid var(--rh-secondary);
        outline-offset: 2px;
      }
    }

    .segment-title { font-size: .875rem; font-weight: 600; }
    .segment-count {
      font-size: 1.5rem;
      line-height: 1.2;
      font-variant-numeric: tabular-nums;
    }
    .segment-desc { font-size: .75rem; color: var(--bs-secondary-color); line-height: 1.4; }

    .toolbar-search-group {
      flex-wrap: nowrap !important;
      max-width: 100%;

      .search-box-wrapper {
        flex: 1 1 220px;
        width: 220px;
        min-width: 0 !important;
        max-width: 280px !important;
      }
    }

    @media (max-width: 767.98px) {
      .toolbar-search-group {
        width: 100%;

        .search-box-wrapper {
          flex: 1 1 auto;
          width: auto;
          max-width: none !important;
        }
      }
    }
  `],
})
export class CustomerListComponent implements OnInit {
  private readonly api = inject(CustomerApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly reload = new Subject<number>();

  readonly smartSegments: ReadonlyArray<{ key: Exclude<CustomerSegment, 'all'>; description: string }> = [
    { key: 'Repeat Buyers', description: 'More than 1 order' },
    { key: 'Zero Orders', description: 'No orders' },
    { key: 'Dormant Customers', description: 'No orders in last 60 days' },
    { key: 'Frequent Buyers', description: 'More than 5 orders' },
    { key: 'One-time Buyers', description: 'Exactly one order' },
  ];
  readonly segmentCounts: Partial<Record<CustomerSegment, number>> = {};

  customers: CustomerDirectoryRow[] = [];
  total = 0;
  selectedSegment: CustomerSegment = 'all';
  searchTerm = '';
  pageSize = 8;
  currentPage = 1;
  expandedRowMap: Record<string, boolean> = {};
  loading = true;
  loadFailed = false;
  exporting = false;
  exportFailed = false;

  ngOnInit(): void {
    this.reload.pipe(
      startWith(0),
      switchMap(delay => {
        const query = this.query;
        this.loading = true;
        this.loadFailed = false;
        this.expandedRowMap = {};
        return (delay ? timer(delay) : of(0)).pipe(
          switchMap(() => this.api.directory(query)),
          catchError(() => of(null)),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(result => {
      this.loading = false;
      this.loadFailed = result === null;
      this.customers = result?.data ?? [];
      this.total = result?.total ?? 0;
      if (result) {
        this.currentPage = result.page;
        if (!this.searchTerm.trim()) this.segmentCounts[this.selectedSegment] = result.total;
        const lastPage = Math.max(1, Math.ceil(result.total / result.pageSize));
        if (result.page > lastPage) this.changePage(lastPage);
      }
    });

    for (const { key } of this.smartSegments) {
      this.api.directory({ search: '', segment: key, page: 1, pageSize: 1 })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({ next: result => { this.segmentCounts[key] ??= result.total; }, error: () => {} });
    }
  }

  private get query(): CustomerDirectoryQuery {
    return { search: this.searchTerm.trim(), segment: this.selectedSegment, page: this.currentPage, pageSize: this.pageSize };
  }

  retry(): void {
    this.reload.next(0);
  }

  changeSearch(search: string): void {
    this.searchTerm = search;
    this.currentPage = 1;
    this.reload.next(search ? 300 : 0);
  }

  changePage(page: number): void {
    this.currentPage = page;
    this.retry();
  }

  onPageSizeChange(pageSize: number): void {
    this.pageSize = pageSize;
    this.changePage(1);
  }

  setSegmentFilter(segment: CustomerSegment): void {
    this.selectedSegment = this.selectedSegment === segment ? 'all' : segment;
    this.changePage(1);
  }

  resetFilters(): void {
    this.selectedSegment = 'all';
    this.changeSearch('');
  }

  toggleRowExpansion(customerId: string): void {
    this.expandedRowMap[customerId] = !this.expandedRowMap[customerId];
  }

  exportCustomersCSV(): void {
    if (this.loading || this.exporting || !this.total) return;
    const query = { ...this.query, page: 1, pageSize: 100 };
    let lastPage = 1;
    this.exporting = true;
    this.exportFailed = false;
    this.api.directory(query).pipe(
      expand(result => {
        if (result.page === 1) lastPage = Math.ceil(result.total / result.pageSize);
        return result.data.length && result.page < lastPage
          ? this.api.directory({ ...query, page: result.page + 1 })
          : EMPTY;
      }),
      reduce((rows, result) => {
        rows.push(...result.data);
        return rows;
      }, [] as CustomerDirectoryRow[]),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.exporting = false; }),
    ).subscribe({
      next: rows => this.downloadCsv(rows),
      error: () => { this.exportFailed = true; },
    });
  }

  private downloadCsv(customers: CustomerDirectoryRow[]): void {
    const headers = ['Name', 'Phone', 'Email', 'Orders', 'Total Spent (PKR)'];
    const rows = customers.map(customer => [
      customer.name, customer.phone, customer.email, customer.totalOrders, customer.totalSpent,
    ]);
    const csv = [headers, ...rows].map(row => row.map(value => {
      const text = String(value);
      const safeText = typeof value === 'string' && /^(?:\s*[=+@-]|[\t\r\n])/.test(text) ? "'" + text : text;
      return '"' + safeText.replace(/"/g, '""') + '"';
    }).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'al-amin-portal-customers_' + new Date().toISOString().slice(0, 10) + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

export { CustomerListComponent as CustomerList };
