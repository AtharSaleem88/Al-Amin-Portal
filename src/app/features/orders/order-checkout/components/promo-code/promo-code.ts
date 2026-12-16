import { showFeedback } from '@shared/utils/save-alert';
import { Component } from '@angular/core';

@Component({
  selector: 'checkout-promo-code',
  standalone: true,
  templateUrl: './promo-code.html',
  styles: ``
})
export class PromoCode {

  showSuccess(): void {
    showFeedback('Promo code applied successfully.');
  }
}
