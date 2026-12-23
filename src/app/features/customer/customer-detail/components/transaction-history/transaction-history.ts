import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { transactionHistory } from '../../data';
import { CommonModule, DecimalPipe } from '@angular/common'
import { NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap'
import { ThemedNativeSelectDirective } from '../../../../products/themed-select/themed-native-select.directive';

@Component({
  selector: 'customer-transaction-history',
  standalone: true,
  imports: [DecimalPipe, CommonModule, NgbPaginationModule, ThemedNativeSelectDirective],
  templateUrl: './transaction-history.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  styles: ``,
})
export class TransactionHistory {
  transactionList = transactionHistory;

  currentPage = 1;
  pageSize = 25;

  get visibleRows() {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.transactionList.slice(start, start + this.pageSize);
  }

  get firstRow(): number {
    return this.transactionList.length ? (this.currentPage - 1) * this.pageSize + 1 : 0;
  }

  get lastRow(): number {
    return Math.min(this.currentPage * this.pageSize, this.transactionList.length);
  }

  // Responsive row expand state (mobile child rows)
  expandedRowIds = new Set<string | number>();

  toggleRowExpand(id: string | number): void {
    if (this.expandedRowIds.has(id)) {
      this.expandedRowIds.delete(id);
    } else {
      this.expandedRowIds.add(id);
    }
  }

  isRowExpanded(id: string | number): boolean {
    return this.expandedRowIds.has(id);
  }
}
