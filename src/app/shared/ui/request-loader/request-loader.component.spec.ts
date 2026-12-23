import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LoaderMode } from '@core/http/loader-mode';
import { RequestLoadingService } from '@core/http/request-loading.service';
import { RequestLoaderComponent } from './request-loader.component';

describe('RequestLoaderComponent', () => {
  it('blocks clicks and keys only in screen mode and leaves focus alone', () => {
    const mode = signal<LoaderMode>('none');
    TestBed.configureTestingModule({
      imports: [RequestLoaderComponent],
      providers: [{ provide: RequestLoadingService, useValue: { mode } }],
    });
    const fixture = TestBed.createComponent(RequestLoaderComponent);
    const layer: HTMLElement = fixture.nativeElement.querySelector('.request-loader-layer');
    const input = document.body.appendChild(document.createElement('input'));
    const show = (next: LoaderMode) => { mode.set(next); fixture.detectChanges(); TestBed.tick(); };
    const keyAllowed = () => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    input.focus();

    show('none');
    expect(layer.querySelector('.request-loader')).toBeNull();
    expect(keyAllowed()).toBeTrue();

    show('screen');
    expect(layer.querySelector('.request-loader')).not.toBeNull();
    expect(getComputedStyle(layer).pointerEvents).toBe('auto');
    expect(document.body.classList).toContain('request-loading');
    expect(keyAllowed()).toBeFalse();
    expect(document.activeElement).toBe(input);

    show('corner');
    expect(getComputedStyle(layer).pointerEvents).toBe('none');
    expect(keyAllowed()).toBeTrue();

    show('screen');
    fixture.destroy();
    expect(keyAllowed()).toBeTrue();
    expect(document.body.classList).not.toContain('request-loading');
    input.remove();
  });
});
