import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, OnChanges, SimpleChanges, inject, input, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { FormsModule } from '@angular/forms';
import { Subject, catchError, map, of, switchMap, timer } from 'rxjs';
import { loaderMode } from '@core/http/loader-mode';
import { LandingPageApi, LandingPageProduct } from '@data/categories/landing-page.api';
import { extractCategoryApiError } from '../category-admin.mapper';

/** Lets the admin choose up to ten products for one landing page section and set their order. */
@Component({
  selector: 'app-section-products',
  imports: [DecimalPipe, FormsModule, DragDropModule],
  templateUrl: './section-products.component.html',
  styleUrl: './section-products.component.scss',
})
export class SectionProductsComponent implements OnChanges {
  private readonly api = inject(LandingPageApi);
  private readonly searches = new Subject<number>();

  /** Offers the store's own brand instead of a category. */
  readonly ownBrand = input(false);
  readonly categoryId = input('');
  readonly subcategoryId = input<string | null>(null);
  readonly products = input.required<LandingPageProduct[]>();
  readonly disabled = input(false);
  readonly label = input('section');
  readonly productsChange = output<LandingPageProduct[]>();

  readonly maxProducts = 10;
  open = false;
  search = '';
  results: LandingPageProduct[] = [];
  searching = false;
  error = '';

  constructor() {
    this.searches.pipe(
      switchMap(delay => timer(delay).pipe(
        switchMap(() => (this.ownBrand()
          ? this.api.searchOwnProducts(this.search.trim())
          : this.api.searchProducts(this.categoryId(), this.subcategoryId(), this.search.trim())
        ).pipe(loaderMode('none'))),
        map(results => ({ results, error: '' })),
        catchError(error => of({ results: [], error: extractCategoryApiError(error, 'Could not load products.') })),
      )),
      takeUntilDestroyed(inject(DestroyRef)),
    ).subscribe(({ results, error }) => {
      this.results = results;
      this.error = error;
      this.searching = false;
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.open && (changes['categoryId'] || changes['subcategoryId'])) this.find();
  }

  toggle(): void {
    this.open = !this.open;
    if (this.open) this.find();
  }

  find(delay = 0): void {
    this.searching = true;
    this.error = '';
    this.searches.next(delay);
  }

  isChosen(id: string): boolean {
    return this.products().some(product => product.id === id);
  }

  add(product: LandingPageProduct): void {
    if (this.disabled() || this.isChosen(product.id) || this.products().length >= this.maxProducts) return;
    this.productsChange.emit([...this.products(), product]);
  }

  remove(id: string): void {
    if (!this.disabled()) this.productsChange.emit(this.products().filter(product => product.id !== id));
  }

  move(from: number, to: number): void {
    if (this.disabled() || from === to || to < 0 || to >= this.products().length) return;
    const products = [...this.products()];
    moveItemInArray(products, from, to);
    this.productsChange.emit(products);
  }

  drop(event: CdkDragDrop<unknown>): void {
    this.move(event.previousIndex, event.currentIndex);
  }
}
