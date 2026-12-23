import { PortalTooltipModule } from '@shared/ui/portal-tooltip.module';
import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { currency } from '@common/constants';

@Component({
  selector: 'app-checout-modal',
  standalone: true,
  imports: [PortalTooltipModule],
  templateUrl: './checout-modal.html',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class ChecoutModal {
  currency=currency
}
