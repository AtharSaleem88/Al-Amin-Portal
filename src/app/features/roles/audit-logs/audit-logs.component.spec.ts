import { ChangeDetectorRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { OperationsApi } from '@data/operations/operations.api';
import { AuditLogsComponent } from './audit-logs.component';

describe('AuditLogsComponent', () => {
  it('shows order numbers and names, never IDs, the log ID or the reason', async () => {
    const id = '01373b9a-667e-4b9c-9ae7-25b5bca48ede';
    const entry = (key: number, entityType: string, entityId: string, entityName: string | null) => ({
      id: `log-${key}`, timestamp: '2026-12-23T05:34:22Z', actorName: 'Ayyaz', actorRole: 'Admin', action: 'Any',
      entityType, entityId, entityName, oldValue: null, newValue: null, reason: 'Hidden reason',
    });
    const data = [
      entry(1, 'Refund', id, 'AL-261223-0005'), entry(2, 'SubCategory', id, 'Milk'),
      entry(3, 'Product', id, null), entry(4, 'LandingPage', 'landingpage', null),
    ];
    TestBed.configureTestingModule({
      imports: [AuditLogsComponent],
      providers: [{ provide: OperationsApi, useValue: { logs: () => of({ data, total: 4, page: 1, pageSize: 25 }) } }],
    });
    const fixture = TestBed.createComponent(AuditLogsComponent);
    fixture.detectChanges();
    await new Promise(resolve => setTimeout(resolve, 20));
    fixture.componentRef.injector.get(ChangeDetectorRef).markForCheck();
    fixture.detectChanges();

    const table = (fixture.nativeElement as HTMLElement).querySelector('table')!;
    const targets = Array.from(table.querySelectorAll('tbody tr'))
      .map(row => row.children[3].textContent!.replace(/\s+/g, ' ').trim());
    expect(targets).toEqual(['Order:AL-261223-0005', 'Sub Category:Milk', 'Product:No longer available', 'Landing Page']);
    expect(table.querySelectorAll('th').length).toBe(5);
    for (const hidden of [id, 'log-1', 'Hidden reason', 'Log ID', 'Justification']) {
      expect(table.textContent).not.toContain(hidden);
    }
  });
});
