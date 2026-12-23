import { Directive, ElementRef, NgModule, inject } from '@angular/core';
import { NgbTooltip, NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';

@Directive({
  selector: '[ngbTooltip]',
  host: {
    '(mouseenter)': 'tooltip.open()',
    '(mouseleave)': 'tooltip.close()',
    '(focusin)': 'showForKeyboard()',
    '(focusout)': 'tooltip.close()',
    '(click)': 'tooltip.close()',
  },
})
export class PortalTooltipBehavior {
  readonly tooltip = inject(NgbTooltip, { self: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    this.tooltip.triggers = 'manual';
  }

  showForKeyboard(): void {
    if (this.host.nativeElement.matches(':focus-visible')) this.tooltip.open();
  }
}

@NgModule({
  imports: [NgbTooltipModule, PortalTooltipBehavior],
  exports: [NgbTooltipModule, PortalTooltipBehavior],
})
export class PortalTooltipModule {}
