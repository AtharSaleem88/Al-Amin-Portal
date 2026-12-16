import { showFeedback } from '@shared/utils/save-alert';
import { Component } from '@angular/core';
import { Summary } from './components/summary/summary';
import { CartList } from './components/cart-list/cart-list';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-order-cart',
  standalone: true,
  imports: [CartList, Summary, RouterLink],
  templateUrl: './order-cart.html',
  styles: ``,
})
export class OrderCart {
  title = 'Order Cart';
  total: number = 0;

  showSuccess(): void {
    showFeedback('Promo code applied successfully.');
  }

  getTotal($event: number) {
    this.total = $event;
  }
}
