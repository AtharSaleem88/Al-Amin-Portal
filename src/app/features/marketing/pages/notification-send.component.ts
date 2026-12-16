import { showFeedback } from '@shared/utils/save-alert';
import { confirmAction } from '@shared/utils/confirmation';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { NotificationApi, type SendNotificationRequest } from '@data/notifications/notification.api';

type Audience = 'All' | 'Rider' | 'Customer' | 'specific';
const guid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

@Component({
  selector: 'app-notification-send',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="container-fluid py-3">
      <h1 class="h3">Send a push notification</h1>
      <form [formGroup]="form" (ngSubmit)="send()">
        <fieldset [disabled]="sending()">
          <label for="notification-title" class="form-label">Title</label>
          <input id="notification-title" class="form-control mb-3" formControlName="title" required>
          <label for="notification-message" class="form-label">Message</label>
          <textarea id="notification-message" class="form-control mb-3" formControlName="message" required></textarea>
          <label for="notification-audience" class="form-label">Recipients</label>
          <select id="notification-audience" class="form-select mb-3" formControlName="audience" required>
            <option value="">Select recipients</option>
            <option value="specific">Specific customers</option>
            <option value="Customer">All customers</option>
            <option value="Rider">All riders</option>
            <option value="All">All customers and riders</option>
          </select>
          @if (form.controls.audience.value === 'specific') {
            <label for="notification-customers" class="form-label">Customer IDs (one per line)</label>
            <textarea id="notification-customers" class="form-control mb-3" formControlName="customers"></textarea>
          }
          <button class="btn btn-primary" type="submit" [disabled]="form.invalid || sending()">
            {{ sending() ? 'Sending…' : 'Send notification' }}
          </button>
        </fieldset>
      </form>
      @if (error()) { <p class="text-danger mt-3" role="alert">{{ error() }}</p> }
    </section>
  `,
})
export class NotificationSendComponent {
  private readonly api = inject(NotificationApi);
  private readonly destroy = inject(DestroyRef);
  private readonly forms = inject(FormBuilder);
  readonly sending = signal(false);
  readonly error = signal('');
  readonly form = this.forms.nonNullable.group({
    title: ['', Validators.required],
    message: ['', Validators.required],
    audience: this.forms.nonNullable.control<Audience | ''>('', Validators.required),
    customers: '',
  });

  async send(): Promise<void> {
    if (this.form.invalid || this.sending()) return;
    const { title, message, audience, customers } = this.form.getRawValue();
    this.error.set('');
    if (!title.trim() || !message.trim() || !audience) {
      this.error.set('Enter the title, message, and recipients.');
      return;
    }

    const customerIds = [...new Set(customers.split(/\s+/).filter(Boolean).map(id => id.toLowerCase()))];
    if (audience === 'specific' && (!customerIds.length || customerIds.some(id => !guid.test(id)))) {
      this.error.set('Enter a valid customer ID on each line.');
      return;
    }
    const target = audience === 'specific' ? customerIds.length + ' selected customers' :
      audience === 'All' ? 'all customers and riders' : audience === 'Rider' ? 'all riders' : 'all customers';
    if (!(await confirmAction('Send this push notification to ' + target + '?', 'Send notification?', 'Send')) || this.destroy.destroyed || this.sending()) return;

    const text = { title: title.trim(), message: message.trim() };
    const request: SendNotificationRequest = audience === 'specific'
      ? { ...text, targetType: 'specific', target: null, customerIds }
      : { ...text, targetType: 'broadcast', target: audience, customerIds: null };
    this.sending.set(true);
    this.api.send(request).pipe(
      takeUntilDestroyed(this.destroy),
      finalize(() => this.sending.set(false)),
    ).subscribe({
      next: result => {
        showFeedback(result.message);
        this.form.reset();
      },
      error: error => {
        const detail = error instanceof HttpErrorResponse && error.status === 400 ? error.error?.message : null;
        this.error.set(typeof detail === 'string' ? detail : 'The notification send could not be confirmed.');
      },
    });
  }
}
