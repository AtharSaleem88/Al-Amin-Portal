import { TestBed } from '@angular/core/testing';
import { OrderSoundService } from './order-sound.service';

describe('OrderSoundService', () => {
  beforeEach(() => localStorage.removeItem('alamin-order-sound'));
  afterEach(() => { TestBed.resetTestingModule(); localStorage.removeItem('alamin-order-sound'); });

  it('plays the supplied MP3 after unlocking, caches it, and respects mute', async () => {
    const source = () => ({ buffer: null, connect: jasmine.createSpy(),
      start: jasmine.createSpy(), stop: jasmine.createSpy(), disconnect: jasmine.createSpy(), onended: null });
    const context = { state: 'running', currentTime: 0, destination: {},
      createBufferSource: jasmine.createSpy().and.callFake(source),
      decodeAudioData: jasmine.createSpy().and.resolveTo({}),
      close: () => Promise.resolve() };
    const fetchSound = spyOn(window, 'fetch').and.resolveTo(new Response(new ArrayBuffer(8)));
    spyOn(window, 'AudioContext').and.returnValue(context as unknown as AudioContext);
    const sound = TestBed.inject(OrderSoundService);
    sound.play();
    expect(context.createBufferSource).not.toHaveBeenCalled();
    expect(await sound.unlock()).toBeTrue();
    sound.play();
    expect(context.createBufferSource).toHaveBeenCalledTimes(1);
    expect(context.createBufferSource.calls.mostRecent().returnValue.start).toHaveBeenCalledTimes(1);
    expect(String(fetchSound.calls.first().args[0])).toContain('assets/audio/order-arrival.mp3');
    await sound.unlock();
    expect(fetchSound).toHaveBeenCalledTimes(1);
    await sound.toggle();
    sound.play();
    expect(sound.enabled()).toBeFalse();
    expect(context.createBufferSource).toHaveBeenCalledTimes(1);
  });

  it('keeps visual notifications usable when audio is unavailable', async () => {
    spyOn(window, 'AudioContext').and.throwError('Audio unavailable');
    const sound = TestBed.inject(OrderSoundService);
    expect(await sound.unlock()).toBeFalse();
    expect(() => sound.play()).not.toThrow();
    expect(sound.ready()).toBeFalse();
  });
});
