import { portalSmokeProviders } from '../../../testing/portal-smoke-providers';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Topbar } from './topbar.component';

describe('Topbar', () => {
  let component: Topbar;
  let fixture: ComponentFixture<Topbar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: portalSmokeProviders,
      imports: [Topbar]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Topbar);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the first two initials and keeps the account menu open while the pointer moves into it', () => {
    spyOnProperty(component, 'currentUser').and.returnValue({
      id: 'admin', name: 'Athar  Saleem Khan', username: 'athar', email: '', role: 'Admin', avatar: null, permissions: [],
    });
    fixture.detectChanges();
    const toggle = fixture.nativeElement.querySelector('#page-header-user-dropdown') as HTMLButtonElement;
    expect(toggle.querySelector('.profile-initials')?.textContent?.trim()).toBe('AS');
    toggle.click();
    fixture.detectChanges();
    const menu = document.querySelector('.profile-menu.show')!;
    toggle.dispatchEvent(new MouseEvent('mouseleave', { relatedTarget: menu }));
    menu.dispatchEvent(new MouseEvent('mouseenter', { relatedTarget: toggle }));
    expect(menu.classList.contains('show')).toBeTrue();
    toggle.click();
  });

  for (const role of ['Admin', 'Staff'] as const) {
    it(`shows the ${role} name and role in the menu only where the top bar hides them`, () => {
      spyOnProperty(component, 'currentUser').and.returnValue({
        id: 'user', name: 'Ayyaz', username: 'ayyaz', email: 'user@example.com', role, avatar: null, permissions: [],
      });
      fixture.detectChanges();
      const toggle = fixture.nativeElement.querySelector('#page-header-user-dropdown') as HTMLButtonElement;
      expect(toggle.querySelector('.d-none.d-lg-flex')?.textContent).toContain(role);
      toggle.click();
      fixture.detectChanges();
      const header = document.querySelector('.profile-menu.show .profile-menu-header')!;
      const identity = header.querySelector('.profile-menu-identity')!;
      expect(identity.classList).toContain('d-lg-none');
      expect(identity.textContent).toContain(role);
      expect(header.textContent?.split(role).length).toBe(2);
      expect(header.textContent).toContain('user@example.com');
      toggle.click();
    });
  }
});
