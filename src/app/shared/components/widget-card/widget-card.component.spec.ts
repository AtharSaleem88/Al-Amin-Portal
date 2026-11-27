import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WidgetCard } from './widget-card.component';

describe('WidgetCard', () => {
  let component: WidgetCard;
  let fixture: ComponentFixture<WidgetCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WidgetCard]
    })
    .compileComponents();

    fixture = TestBed.createComponent(WidgetCard);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('item', { title: 'Orders', value: '5', change: '0', period: 'Today', icon: '', change_type: 'neutral' });
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
