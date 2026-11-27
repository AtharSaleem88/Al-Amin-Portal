import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, catchError, finalize, map, of, startWith, switchMap } from 'rxjs';
import { ModeratorApi, moderatorPermissions, type ModeratorPermission } from '@data/moderators/moderator.api';

type PermissionState =
  | { status: 'idle' | 'loading' | 'error' }
  | { status: 'ready'; staffId: string; granted: readonly ModeratorPermission[] };

@Component({
  selector: 'app-moderator-permissions',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="container-fluid py-3">
      <h1 class="h3">Moderator permissions</h1>
      <form class="row g-2 align-items-end" (ngSubmit)="load()">
        <div class="col-sm-6">
          <label for="staff-id" class="form-label">Staff ID</label>
          <input id="staff-id" class="form-control" [formControl]="staffId">
        </div>
        <div class="col-auto">
          <button class="btn btn-primary" type="submit" [disabled]="staffId.invalid || saving()">Load permissions</button>
        </div>
      </form>

      <p role="status" class="mt-3">{{ message() }}</p>
      @if (state(); as view) {
        @switch (view.status) {
          @case ('loading') { <p role="status">Loading permissions…</p> }
          @case ('error') { <p role="alert">Permissions could not be loaded. Check the staff ID.</p> }
          @case ('ready') {
            <h2 class="h6">Permissions for {{ view.staffId }}</h2>
            <ul class="list-group">
              @for (permission of supported; track permission) {
                <li class="list-group-item d-flex align-items-center justify-content-between">
                  {{ permission }}
                  <button class="btn btn-sm btn-outline-primary" type="button" [disabled]="saving()"
                    (click)="change(view, permission)">{{ view.granted.includes(permission) ? 'Revoke' : 'Grant' }}</button>
                </li>
              }
            </ul>
          }
        }
      }
    </section>
  `,
})
export class ModeratorPermissionsComponent {
  private readonly api = inject(ModeratorApi);
  private readonly destroy = inject(DestroyRef);
  private readonly selectedStaff = new Subject<string>();
  readonly supported = moderatorPermissions;
  readonly saving = signal(false);
  readonly message = signal('');
  readonly staffId = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.pattern(/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i)],
  });

  readonly state = toSignal(this.selectedStaff.pipe(
    switchMap(staffId => this.api.permissions(staffId).pipe(
      map((granted): PermissionState => ({ status: 'ready', staffId, granted })),
      startWith<PermissionState>({ status: 'loading' }),
      catchError(() => of<PermissionState>({ status: 'error' })),
    )),
  ), { initialValue: { status: 'idle' } as PermissionState });

  load(): void {
    if (this.staffId.invalid || this.saving()) return;
    this.message.set('');
    this.selectedStaff.next(this.staffId.value);
  }

  change(staff: Extract<PermissionState, {status: 'ready'}>, permission: ModeratorPermission): void {
    if (this.saving()) return;
    const revoke = staff.granted.includes(permission);
    if (!window.confirm((revoke ? 'Revoke ' : 'Grant ') + permission + ' for this staff member?')) return;

    this.saving.set(true);
    this.message.set('');
    const operation = revoke ? this.api.revoke(staff.staffId, permission) : this.api.grant(staff.staffId, permission);
    operation.pipe(
      takeUntilDestroyed(this.destroy),
      finalize(() => this.saving.set(false)),
    ).subscribe({
      next: () => {
        this.message.set(revoke ? 'Permission revoked.' : 'Permission granted.');
        this.selectedStaff.next(staff.staffId);
      },
      error: () => this.message.set('The permission change could not be saved.'),
    });
  }
}
