import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { BrandApi } from '@data/brands/brand.api';
import { CategoryApi } from '@data/categories/category.api';
import { CatalogBrowserComponent } from './catalog-browser.component';

describe('CatalogBrowserComponent', () => {
  it('groups live departments under their category', () => {
    const category = { id: 'c1', name: 'Produce', isActive: true };
    const department = { id: 'd1', name: 'Fruit', isActive: true, categoryId: 'c1' };
    TestBed.configureTestingModule({
      imports: [CatalogBrowserComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { data: { title: 'Categories', view: 'categories' } } } },
        { provide: BrandApi, useValue: {} },
        { provide: CategoryApi, useValue: {
          listCategories: () => of([category]),
          listDepartments: () => of([department]),
        } },
      ],
    });
    const fixture = TestBed.createComponent(CatalogBrowserComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.state()).toEqual({
      status: 'ready', rows: [{ ...category, departments: [department] }],
    });
    expect(fixture.nativeElement.querySelector('summary').textContent).toContain('Produce');
  });
});
