import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class OrderSoundService {
  private readonly document = inject(DOCUMENT);
  private context?: AudioContext;
  private buffer?: AudioBuffer;
  private loading?: Promise<AudioBuffer>;
  private source?: AudioBufferSourceNode;
  readonly enabled = signal(this.savedPreference());
  readonly ready = signal(false);

  constructor() {
    // Browsers require a user gesture before allowing audio. Never change system volume.
    const unlock = () => { if (this.enabled()) void this.unlock(); };
    this.document.addEventListener('pointerdown', unlock, { passive: true });
    this.document.addEventListener('keydown', unlock);
    inject(DestroyRef).onDestroy(() => {
      this.document.removeEventListener('pointerdown', unlock);
      this.document.removeEventListener('keydown', unlock);
      this.source?.stop();
      void this.context?.close().catch(() => undefined);
    });
  }

  async unlock(): Promise<boolean> {
    try {
      this.context ??= new AudioContext();
      if (this.context.state === 'suspended') await this.context.resume();
      if (!this.buffer) {
        this.loading ??= fetch(new URL('assets/audio/order-arrival.mp3', this.document.baseURI))
          .then(response => { if (!response.ok) throw new Error('Unable to load order sound'); return response.arrayBuffer(); })
          .then(bytes => this.context!.decodeAudioData(bytes));
        this.buffer = await this.loading;
      }
      this.ready.set(this.context.state === 'running');
      return this.ready();
    } catch { this.loading = undefined; this.ready.set(false); return false; }
  }

  async toggle(): Promise<void> {
    // First click explicitly unlocks audio and previews the bell; later clicks mute/unmute.
    const enable = !this.enabled() || !this.ready();
    this.enabled.set(enable);
    if (!enable) { this.source?.stop(); this.source = undefined; }
    try { localStorage.setItem('alamin-order-sound', String(enable)); } catch { /* Optional preference. */ }
    if (enable && await this.unlock()) this.play();
  }

  play(): void {
    if (!this.enabled() || !this.context || !this.buffer || this.context.state !== 'running') {
      this.ready.set(false);
      return;
    }
    try {
      this.source?.stop();
      const source = this.context.createBufferSource();
      source.buffer = this.buffer;
      source.connect(this.context.destination);
      source.onended = () => { source.disconnect(); if (this.source === source) this.source = undefined; };
      this.source = source;
      source.start();
    } catch { this.ready.set(false); }
  }

  private savedPreference(): boolean {
    try { return localStorage.getItem('alamin-order-sound') !== 'false'; } catch { return true; }
  }
}
