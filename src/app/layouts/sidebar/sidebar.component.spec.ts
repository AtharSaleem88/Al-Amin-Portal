import { portalSmokeProviders } from '../../../testing/portal-smoke-providers';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AuthenticationService } from '@core/auth/auth.service';
import { Sidebar } from './sidebar.component';

describe('Sidebar', () => {
  let component: Sidebar;
  let fixture: ComponentFixture<Sidebar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: portalSmokeProviders,
      imports: [Sidebar]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Sidebar);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the three Marketing screens under Marketing Hub for admins', () => {
    const adminMenu = component.filterMenuByRole('Admin');
    const marketing = adminMenu.find(item => item.key === 'marketing');

    expect(marketing?.subMenu.map(({ link }: { link: string }) => link)).toEqual([
      '/marketing/push-notifications',
      '/marketing/loyalty-points',
      '/marketing/wallets',
    ]);
  });

  it('shows staff only the pages their permissions open', () => {
    spyOn(TestBed.inject(AuthenticationService), 'can').and.callFake(key => ['products.view', 'marketing.push_send'].includes(key));
    const menu = component.filterMenuByRole('Staff');

    expect(menu.map(item => item.key)).toEqual(['products-title', 'products', 'marketing-title', 'marketing']);
    expect(menu.at(-1)?.subMenu.map((item: { key: string }) => item.key)).toEqual(['marketing-push']);
  });
});
