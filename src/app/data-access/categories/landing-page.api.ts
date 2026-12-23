import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';

export interface LandingPageSection {
  title: string;
  categoryId: string;
  subcategoryId: string | null;
  /** Chosen products in display order. Empty means the section picks products itself. */
  productIds: string[];
}

export interface LandingPageProduct {
  id: string;
  name: string;
  productCode: string;
  price: number | null;
  quantity: number;
  categoryId: string | null;
  subcategoryId: string | null;
  /** False when customers cannot currently see the product. */
  isAvailable: boolean;
  image: string;
}

export interface LandingPageCategory {
  id: string;
  name: string;
}

export interface LandingPageSubcategory extends LandingPageCategory {
  categoryId: string;
}

interface LandingPageAdmin {
  sections: LandingPageSection[];
  categories: LandingPageCategory[];
  subcategories: LandingPageSubcategory[];
  products: LandingPageProduct[];
  /** Chosen Al-Amin own-brand products in display order. */
  ownProductIds: string[];
}

@Injectable({ providedIn: 'root' })
export class LandingPageApi {
  private readonly http = inject(HttpClient);
  private readonly url = inject(APP_CONFIG).apiBaseUrl + '/landing-page';

  admin() {
    return this.http.get<LandingPageAdmin>(this.url + '/layout');
  }

  searchProducts(categoryId: string, subcategoryId: string | null, search: string) {
    const params: Record<string, string> = { categoryId, search };
    if (subcategoryId) params['subcategoryId'] = subcategoryId;
    return this.http.get<LandingPageProduct[]>(this.url + '/products', { params });
  }

  searchOwnProducts(search: string) {
    return this.http.get<LandingPageProduct[]>(this.url + '/own-products/options', { params: { search } });
  }

  saveOwnProducts(productIds: string[]) {
    return this.http.put<string[]>(this.url + '/own-products', productIds);
  }

  save(sections: LandingPageSection[]) {
    return this.http.put<LandingPageSection[]>(this.url + '/sections', sections);
  }
}
