import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NgbTooltipConfig } from '@ng-bootstrap/ng-bootstrap';
import { PortalTooltipModule } from './portal-tooltip.module';

@Component({
  imports: [PortalTooltipModule],
  template: '<button type="button" ngbTooltip="Export categories">Export</button>',
})
class TooltipHost {}

describe('PortalTooltipModule', () => {
  it('closes on click and reopens on a new hover', () => {
    TestBed.configureTestingModule({ imports: [TooltipHost] });
    TestBed.inject(NgbTooltipConfig).animation = false;
    const fixture = TestBed.createComponent(TooltipHost);
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

    button.dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    expect(button.hasAttribute('aria-describedby')).toBeTrue();

    button.click();
    fixture.detectChanges();
    expect(button.hasAttribute('aria-describedby')).toBeFalse();

    button.dispatchEvent(new MouseEvent('mouseleave'));
    button.dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    expect(button.hasAttribute('aria-describedby')).toBeTrue();
  });
});
