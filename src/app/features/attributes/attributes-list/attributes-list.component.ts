import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { AttributeData } from './data';
import { NgbDropdownModule, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap'
import { ThemedNativeSelectDirective } from '../../products/themed-select/themed-native-select.directive';

@Component({
  selector: 'app-attributes-list',
  standalone: true,
  imports: [NgbDropdownModule, NgbPaginationModule, ThemedNativeSelectDirective],
  templateUrl: './attributes-list.component.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class AttributesListComponent {
  title = 'Attribute List';
  attributes = AttributeData;

  currentPage = 1;
  pageSize = 25;

  get visibleRows() {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.attributes.slice(start, start + this.pageSize);
  }

  get firstRow(): number {
    return this.attributes.length ? (this.currentPage - 1) * this.pageSize + 1 : 0;
  }

  get lastRow(): number {
    return Math.min(this.currentPage * this.pageSize, this.attributes.length);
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

export { AttributesListComponent as AttributesList };
