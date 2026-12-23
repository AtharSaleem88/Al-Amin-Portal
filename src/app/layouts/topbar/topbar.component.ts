import { CommonModule } from '@angular/common';
import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  EventEmitter,
  inject,
  Input,
  Output,
} from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import {
  NgbActiveOffcanvas,
  NgbDropdownModule,
  NgbOffcanvas,
  NgbOffcanvasModule,
} from '@ng-bootstrap/ng-bootstrap';
import { SimplebarAngularModule } from 'simplebar-angular';
import { OrderNotificationsService } from '@core/services/order-notifications.service';

import { AuthenticationService } from '@core/auth/auth.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [
    RouterModule,
    CommonModule,
    NgbOffcanvasModule,
    SimplebarAngularModule,
    NgbDropdownModule,
  ],
  templateUrl: './topbar.component.html',
  styles: [`
    .dropdown-item { transition: background-color 180ms ease; }
    .profile-initials {
      display: inline-grid;
      place-items: center;
      width: 34px;
      height: 34px;
      flex-shrink: 0;
      border-radius: 50%;
      background: #53174d;
      color: #fff;
      font-size: 12px;
      font-weight: 700;
    }
    .profile-menu { width: min(17rem, calc(100vw - 1.5rem)); }
    .profile-menu .dropdown-item:is(:hover, :focus-visible) :is(span, i) {
      color: #290e28 !important;
    }
    .topbar-badge { animation: order-notification-enter 220ms ease-out; }
    @keyframes order-notification-enter { from { opacity: 0; } to { opacity: 1; } }
    @media (prefers-reduced-motion: reduce) { .dropdown-item { transition: none; } .topbar-badge { animation: none; } }
  `],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  providers: [NgbActiveOffcanvas],
})
export class TopbarComponent {
  @Input() title: string | undefined;
  @Output() settingsButtonClicked = new EventEmitter();
  @Output() mobileMenuButtonClicked = new EventEmitter();

  router = inject(Router);
  offcanvasService = inject(NgbOffcanvas);
  authService = inject(AuthenticationService);

  get currentUser() { return this.authService.user; }
  get profileName(): string {
    return this.currentUser?.name?.trim() || this.currentUser?.username?.trim() || 'Al-Amin Admin';
  }

  get profileInitials(): string {
    return this.profileName.split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase();
  }
  notifications = inject(OrderNotificationsService);

  settingMenu() {
    this.settingsButtonClicked.emit();
  }

  toggleMobileMenu() {
    this.mobileMenuButtonClicked.emit();
  }

  logout() {
    this.authService.logout();
    void this.router.navigate(['/auth/signin']);
  }
}

export { TopbarComponent as Topbar };
