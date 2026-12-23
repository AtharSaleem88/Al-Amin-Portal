import { Directive, TemplateRef, ViewContainerRef, effect, inject, input } from '@angular/core';
import { AuthenticationService } from '@core/auth/auth.service';

/** Shows an action only to people who may use it. 'admin' means administrators only. The API enforces the same rule. */
@Directive({ selector: '[appIfAllowed]' })
export class IfAllowedDirective {
  private readonly auth = inject(AuthenticationService);
  private readonly template = inject(TemplateRef);
  private readonly view = inject(ViewContainerRef);
  readonly appIfAllowed = input.required<string>();

  constructor() {
    effect(() => {
      this.view.clear();
      if (this.auth.can(this.appIfAllowed())) this.view.createEmbeddedView(this.template);
    });
  }
}
