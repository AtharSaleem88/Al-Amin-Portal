import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, exhaustMap, filter, finalize, switchMap, take, takeUntil, timeout, timer } from 'rxjs';
import { MediaApi, MediaOwnerType, MediaUploadStatus } from '@data/media/media.api';
import { CategoryApi } from '@data/categories/category.api';
import { ImageGalleryApi } from '@data/media/image-gallery.api';

@Component({
  selector: 'app-image-upload',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label class="form-label w-100 fs-12 fw-semibold text-dark mb-2">Image
      <input #picker class="form-control form-control-sm mt-1" type="file" accept="image/jpeg,image/png,image/webp"
        [disabled]="busy()" (change)="select($event)">
    </label>
    <label class="small text-dark mb-2" [class.d-flex]="!isCategory() && !barcode()" [class.align-items-center]="!isCategory() && !barcode()" [class.gap-2]="!isCategory() && !barcode()" [hidden]="isCategory() || !!barcode()"><input type="checkbox" #primary [disabled]="busy()"> Make primary</label>
    @if (preview(); as url) {
      <img class="d-block rounded border mx-auto mx-md-0 my-2" [src]="url" alt="Selected image preview"
        style="width: 120px; height: 120px; object-fit: contain">
    }
    <button class="btn btn-sm btn-primary w-100 mt-1" type="button" [disabled]="!file() || busy()"
      (click)="upload(primary.checked, picker)">{{ barcode() ? 'Replace image' : isCategory() ? 'Upload to CDN' : 'Upload image' }}</button>
    @if (isCategory()) {
      <div class="mt-3 pt-3 border-top">
        <label for="category-image-url" class="form-label fs-12 fw-semibold text-dark mb-1">Or use a category image URL</label>
        <div class="input-group input-group-sm">
          <input id="category-image-url" #imageUrl type="url" class="form-control" [disabled]="busy()"
            placeholder="https://images.al-aminhypermart.com/Category/BEVERAGES.png">
          <button type="button" class="btn btn-outline-primary px-3" [disabled]="busy()"
            (click)="saveUrl(imageUrl, picker)">Save URL</button>
        </div>
      </div>
    }
    @if (busy()) {
      <div class="d-flex align-items-center gap-2 mt-2">
        <button class="btn btn-sm btn-link px-0" type="button" (click)="cancel()">Cancel</button>
        @if (progress() !== null) {
          <progress class="flex-grow-1" aria-label="Upload progress" max="100" [value]="progress() ?? 0"></progress>
        }
      </div>
    }
    <p role="status" class="small text-muted mb-0" [class.mt-2]="!!message()">{{ message() }}</p>
  `,
})
export class ImageUploadComponent {
  private readonly api = inject(MediaApi);
  private readonly categories = inject(CategoryApi);
  private readonly gallery = inject(ImageGalleryApi);
  private readonly destroy = inject(DestroyRef);
  private readonly cancelUpload = new Subject<void>();
  readonly ownerId = input.required<string>();
  readonly ownerType = input.required<MediaOwnerType>();
  readonly barcode = input<string | null>(null);
  readonly isCategory = () => this.ownerType() === MediaOwnerType.Category;
  readonly uploaded = output<string | undefined>();
  readonly busy = signal(false);
  readonly progress = signal<number | null>(null);
  readonly message = signal('');
  readonly file = signal<File | null>(null);
  readonly preview = signal<string | null>(null);

  constructor() {
    this.destroy.onDestroy(() => this.clearPreview());
  }

  select(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    this.file.set(null);
    this.clearPreview();
    this.message.set('');
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size <= 0 || file.size > 10 * 1024 * 1024) {
      this.message.set('Choose a JPEG, PNG, or WebP image up to 10 MiB.');
      input.value = '';
      return;
    }
    this.file.set(file);
    this.preview.set(URL.createObjectURL(file));
  }

  saveUrl(field: HTMLInputElement, picker: HTMLInputElement): void {
    if (this.busy()) return;
    if (!field.value.trim() || !field.checkValidity()) {
      this.message.set('Enter a valid category image URL.');
      return;
    }
    this.busy.set(true);
    this.message.set('Saving image URL…');
    this.categories.setImageUrl(this.ownerId(), field.value.trim()).pipe(
      takeUntil(this.cancelUpload),
      takeUntilDestroyed(this.destroy),
      finalize(() => this.busy.set(false)),
    ).subscribe({
      next: result => { field.value = ''; this.complete(picker, result.cdnImageUrl); },
      error: error => this.message.set(this.categoryError(error)),
    });
  }

  upload(replacePrimary: boolean, picker: HTMLInputElement): void {
    const file = this.file();
    if (!file || this.busy()) return;
    this.busy.set(true);
    this.progress.set(null);
    const barcode = this.barcode();
    if (this.isCategory() || barcode) {
      this.message.set('Saving image to the CDN…');
      const upload = barcode ? this.gallery.replaceProduct(barcode, file) : this.categories.replaceImage(this.ownerId(), file);
      upload.pipe(
        takeUntil(this.cancelUpload),
        takeUntilDestroyed(this.destroy),
        finalize(() => this.busy.set(false)),
      ).subscribe({
        next: result => this.complete(picker, result.cdnImageUrl),
        error: error => this.message.set(this.categoryError(error)),
      });
      return;
    }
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
          this.complete(picker);
        } else {
          this.message.set('Image processing failed. Try uploading again.');
        }
      },
      error: () => this.message.set('Could not finish the upload. Refresh to check its status before retrying.'),
    });
  }

  private categoryError(error: { status?: number; error?: { title?: string } }): string {
    switch (error.status) {
      case 0: return 'Could not reach the configured API. Check the HTTPS API URL and whether it allows this portal origin.';
      case 401: return 'Sign in to the configured API and try again.';
      case 403: return 'Your account cannot edit category images.';
      case 404:
      case 405: return 'The category or image endpoint was not found. Check the API URL and deployment.';
      case 413: return 'The API rejected the file size. Choose an image up to 10 MiB or check the IIS request limit.';
      default: return error.error?.title || 'Could not save the category image.';
    }
  }

  private complete(picker: HTMLInputElement, imageUrl?: string): void {
    this.message.set('Image saved.');
    this.file.set(null);
    this.clearPreview();
    picker.value = '';
    this.uploaded.emit(imageUrl);
  }

  private clearPreview(): void {
    const url = this.preview();
    if (url) URL.revokeObjectURL(url);
    this.preview.set(null);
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
