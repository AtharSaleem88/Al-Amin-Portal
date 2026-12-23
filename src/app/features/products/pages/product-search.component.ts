import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, catchError, combineLatest, debounceTime, distinctUntilChanged, map, of, startWith, switchMap } from 'rxjs';
import { loaderMode } from '@core/http/loader-mode';
import { ProductApi, type ProductSearchResult } from '@data/products/product.api';
import { CdnImageComponent } from '@shared/media/cdn-image.component';

type SearchState =
  | { status: 'idle' | 'loading' | 'error' }
  | { status: 'ready'; result: ProductSearchResult };

@Component({
  selector: 'app-product-search',
  imports: [DecimalPipe, ReactiveFormsModule, RouterLink, CdnImageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-search.component.html',
})
export class ProductSearchComponent {
  private readonly api = inject(ProductApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly reload = new Subject<void>();
  private readonly pageSize = 25;

  readonly search = new FormControl('', { nonNullable: true });
  private readonly currentQuery = this.route.queryParamMap.pipe(
    map(params => {
      const requestedPage = Number(params.get('page'));
      return {
        search: params.get('search')?.trim() ?? '',
        page: Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 1_000_000
          ? requestedPage : 1,
      };
    }),
    distinctUntilChanged((previous, current) => previous.search === current.search && previous.page === current.page),
  );

  readonly state = toSignal(combineLatest([this.currentQuery, this.reload.pipe(startWith(undefined))]).pipe(
    switchMap(([query]) => query.search ? this.api.search(query.search, query.page, this.pageSize).pipe(
      loaderMode('corner'),
      map((result): SearchState => ({ status: 'ready', result })),
      startWith<SearchState>({ status: 'loading' }),
      catchError(() => of<SearchState>({ status: 'error' })),
    ) : of<SearchState>({ status: 'idle' })),
  ));

  constructor() {
    this.currentQuery.pipe(takeUntilDestroyed()).subscribe(query => {
      if (this.search.value.trim() !== query.search) this.search.setValue(query.search, { emitEvent: false });
    });
    this.search.valueChanges.pipe(
      debounceTime(300),
      map(value => value.trim()),
      takeUntilDestroyed(),
    ).subscribe(search => {
      if (search !== (this.route.snapshot.queryParamMap.get('search') ?? '')) {
        this.navigate(search, 1, true);
      }
    });
  }

  retry(): void {
    this.reload.next();
  }

  changePage(page: number): void {
    this.navigate(this.route.snapshot.queryParamMap.get('search') ?? '', page);
  }

  private navigate(search: string, page: number, replaceUrl = false): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { search: search || null, page: page > 1 ? page : null },
      queryParamsHandling: 'merge',
      replaceUrl,
    });
  }
}
