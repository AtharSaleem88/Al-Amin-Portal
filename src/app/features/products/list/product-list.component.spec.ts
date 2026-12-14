import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BreakpointObserver, type BreakpointState } from '@angular/cdk/layout';
import { BehaviorSubject } from 'rxjs';

import { List } from './product-list.component';

describe('List', () => {
  let component: List;
  let fixture: ComponentFixture<List>;
  let viewport: BehaviorSubject<BreakpointState>;

  beforeEach(async () => {
    viewport = new BehaviorSubject<BreakpointState>({ matches: false, breakpoints: {} });
    await TestBed.configureTestingModule({
      providers: [
        ...portalSmokeProviders,
        { provide: BreakpointObserver, useValue: { observe: () => viewport.asObservable() } },
      ],
      imports: [List]
    })
    .compileComponents();

    fixture = TestBed.createComponent(List);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('spans only the visible columns when expanding a product', () => {
    component.toggleRowExpand(component.paginatedProducts[0].id);
    const at = (width: number) => {
      const breakpoints = Object.fromEntries([768, 992, 1400].map(min => [
        '(min-width: ' + min + 'px)', width >= min,
      ]));
      viewport.next({ matches: width >= 768, breakpoints });
      fixture.detectChanges();
      return fixture.nativeElement.querySelector('.product-table .dtr-child-row > td').colSpan;
    };

    expect(at(360)).toBe(3);
    expect(at(820)).toBe(4);
    expect(at(1342)).toBe(6);
    expect(at(1440)).toBe(8);
  });
});
