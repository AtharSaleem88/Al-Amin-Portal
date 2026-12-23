import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-no-access',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="container-fluid py-3">
      <h1 class="h3">No access yet</h1>
      <p>Your account has no permissions in this portal. Ask an administrator to add them, then sign in again.</p>
    </section>
  `,
})
export class NoAccessComponent {}
