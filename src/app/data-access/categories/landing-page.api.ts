import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';

export interface LandingPageSection {
  title: string;
  categoryId: string;
  subcategoryId: string | null;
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
}

@Injectable({ providedIn: 'root' })
export class LandingPageApi {
  private readonly http = inject(HttpClient);
  private readonly url = inject(APP_CONFIG).apiBaseUrl + '/landing-page';

  admin() {
    return this.http.get<LandingPageAdmin>(this.url + '/admin');
  }

  save(sections: LandingPageSection[]) {
    return this.http.put<LandingPageSection[]>(this.url + '/sections', sections);
  }
}
