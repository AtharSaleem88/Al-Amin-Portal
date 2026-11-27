import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { Observable, Subject, catchError, forkJoin, map, of, startWith, switchMap } from 'rxjs';
import { BrandApi } from '@data/brands/brand.api';
import { CategoryApi, type Category, type Department } from '@data/categories/category.api';

type CatalogRow = Category & { departments?: Department[] };
type CatalogState =
  | { status: 'unavailable' | 'loading' | 'error' }
  | { status: 'ready'; rows: CatalogRow[] };

@Component({
  selector: 'app-catalog-browser',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './catalog-browser.component.html',
})
export class CatalogBrowserComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly categories = inject(CategoryApi);
  private readonly brands = inject(BrandApi);
  private readonly reload = new Subject<void>();
  private readonly view = this.route.snapshot.data['view'];

  readonly title: string = this.route.snapshot.data['title'];
  readonly state = toSignal(this.reload.pipe(
    startWith(undefined),
    switchMap(() => this.view === 'unavailable' ? of<CatalogState>({ status: 'unavailable' }) :
      this.rows().pipe(
        map((rows): CatalogState => ({ status: 'ready', rows })),
        startWith<CatalogState>({ status: 'loading' }),
        catchError(() => of<CatalogState>({ status: 'error' })),
      )),
  ));

  retry(): void {
    this.reload.next();
  }

  private rows(): Observable<CatalogRow[]> {
    if (this.view === 'brands') return this.brands.list();
    if (this.view === 'departments') return this.categories.listDepartments();

    return forkJoin({
      categories: this.categories.listCategories(),
      departments: this.categories.listDepartments(),
    }).pipe(map(({ categories, departments }): CatalogRow[] => {
      const children = new Map<string, Department[]>();
      for (const department of departments) {
        if (!department.categoryId) continue;
        const siblings = children.get(department.categoryId) ?? [];
        siblings.push(department);
        children.set(department.categoryId, siblings);
      }
      return categories.map(category => ({ ...category, departments: children.get(category.id) ?? [] }));
    }));
  }
}
