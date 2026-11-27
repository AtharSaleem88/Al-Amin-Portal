import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-backend-unavailable',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="container-fluid py-3">
      <h1 class="h3">{{ title }}</h1>
      <p>{{ message }}</p>
    </section>
  `,
})
export class BackendUnavailableComponent {
  private readonly data = inject(ActivatedRoute).snapshot.data;
  readonly title: string = this.data['title'];
  readonly message: string = this.data['backendGap'];
}
