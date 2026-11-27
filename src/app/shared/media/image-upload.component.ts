import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, exhaustMap, filter, finalize, switchMap, take, takeUntil, timeout, timer } from 'rxjs';
import { MediaApi, MediaOwnerType, MediaUploadStatus } from '@data/media/media.api';

@Component({
  selector: 'app-image-upload',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label class="form-label w-100">Image
      <input class="form-control" type="file" accept="image/jpeg,image/png,image/webp"
        [disabled]="busy()" (change)="select($event)">
    </label>
    <label class="d-block"><input type="checkbox" #primary [disabled]="busy()"> Make primary</label>
    <button class="btn btn-outline-primary mt-2" type="button" [disabled]="!file() || busy()"
      (click)="upload(primary.checked)">Upload image</button>
    @if (busy()) {
      <button class="btn btn-link" type="button" (click)="cancel()">Cancel</button>
      @if (progress() !== null) {
        <progress class="ms-2" aria-label="Upload progress" max="100" [value]="progress() ?? 0"></progress>
      }
    }
    <p role="status">{{ message() }}</p>
  `,
})
export class ImageUploadComponent {
  private readonly api = inject(MediaApi);
  private readonly destroy = inject(DestroyRef);
  private readonly cancelUpload = new Subject<void>();
  readonly ownerId = input.required<string>();
  readonly ownerType = input.required<MediaOwnerType>();
  readonly uploaded = output<void>();
  readonly busy = signal(false);
  readonly progress = signal<number | null>(null);
  readonly message = signal('');
  readonly file = signal<File | null>(null);

  select(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    this.file.set(null);
    this.message.set('');
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size <= 0 || file.size > 10 * 1024 * 1024) {
      this.message.set('Choose a JPEG, PNG, or WebP image up to 10 MiB.');
      input.value = '';
      return;
    }
    this.file.set(file);
  }

  upload(replacePrimary: boolean): void {
    const file = this.file();
    if (!file || this.busy()) return;
    this.busy.set(true);
    this.progress.set(null);
    this.message.set('Preparing upload…');
    this.api.requestUpload({
      ownerId: this.ownerId(), ownerType: this.ownerType(),
      contentType: file.type, size: file.size, altText: null, replacePrimary,
    }).pipe(
      switchMap(ticket => this.put(ticket.uploadUrl, ticket.contentType, file).pipe(
        switchMap(() => this.api.confirm(ticket.uploadId)),
        switchMap(() => {
          this.progress.set(null);
          this.message.set('Processing image…');
          return timer(0, 2200).pipe(
            exhaustMap(() => this.api.status(ticket.uploadId)),
            filter(result => result.status === MediaUploadStatus.Completed || result.status === MediaUploadStatus.Failed),
            take(1),
            timeout({ first: 120_000 }),
          );
        }),
      )),
      takeUntil(this.cancelUpload),
      takeUntilDestroyed(this.destroy),
      finalize(() => { this.busy.set(false); this.progress.set(null); }),
    ).subscribe({
      next: result => {
        if (result.status === MediaUploadStatus.Completed) {
          this.message.set('Image uploaded.');
          this.file.set(null);
          this.uploaded.emit();
        } else {
          this.message.set('Image processing failed. Try uploading again.');
        }
      },
      error: () => this.message.set('Could not finish the upload. Refresh to check its status before retrying.'),
    });
  }

  cancel(): void {
    this.cancelUpload.next();
    this.message.set('Stopped waiting for the upload.');
  }

  private put(url: string, contentType: string, file: File): Observable<void> {
    return new Observable(observer => {
      const request = new XMLHttpRequest();
      request.open('PUT', url);
      request.setRequestHeader('Content-Type', contentType);
      request.timeout = 120_000;
      this.message.set('Uploading image…');
      this.progress.set(0);
      request.upload.onprogress = event => {
        if (event.lengthComputable) this.progress.set(Math.round(event.loaded * 100 / event.total));
      };
      request.onload = () => {
        if (request.status >= 200 && request.status < 300) {
          observer.next();
          observer.complete();
        } else {
          observer.error(new Error('Storage rejected the upload.'));
        }
      };
      request.onerror = request.ontimeout = () => observer.error(new Error('Storage upload failed.'));
      request.send(file);
      return () => { if (request.readyState !== XMLHttpRequest.DONE) request.abort(); };
    });
  }
}
