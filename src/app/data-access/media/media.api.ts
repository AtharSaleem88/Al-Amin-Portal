import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/runtime-config';

export enum MediaOwnerType {
  Product = 1, Category = 2, Department = 3, Brand = 4, SubSubCategory = 5, Banner = 6,
}

export enum MediaUploadStatus {
  AwaitingUpload, Queued, Processing, Completed, Failed,
}

// MediaUploadRequest in MediaController.cs and MediaUploadTicket/Progress in MediaQueue.cs.
interface MediaUploadRequest {
  ownerType: MediaOwnerType;
  ownerId: string;
  contentType: string;
  size: number;
  altText: string | null;
  replacePrimary: boolean;
}

interface MediaUploadTicket {
  uploadId: string;
  uploadUrl: string;
  contentType: string;
  size: number;
  expiresAtUtc: string;
}

interface MediaUploadProgress {
  status: MediaUploadStatus;
  attempts: number;
  assetId: string | null;
}

export interface MediaCatalogConfig {
  cdnBaseUrl: string | null;
  placeholderBasePath: string | null;
  catalogPathsEnabled: boolean;
}

@Injectable({ providedIn: 'root' })
export class MediaApi {
  private readonly http = inject(HttpClient);
  private readonly endpoint = inject(APP_CONFIG).apiBaseUrl + '/media';

  config() {
    return this.http.get<MediaCatalogConfig>(this.endpoint + '/config');
  }

  requestUpload(request: MediaUploadRequest) {
    return this.http.post<MediaUploadTicket>(this.endpoint + '/upload-url', request);
  }

  confirm(uploadId: string) {
    return this.http.post<void>(this.endpoint + '/confirm', { uploadId });
  }

  status(uploadId: string) {
    return this.http.get<MediaUploadProgress>(this.endpoint + '/' + encodeURIComponent(uploadId));
  }
}
