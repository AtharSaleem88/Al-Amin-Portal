import { CommonModule } from '@angular/common';
import { Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthenticationService } from '@core/auth/auth.service';
import { landingPage } from '@core/auth/landing-page';

@Component({
  selector: 'app-signin',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './signin.component.html',
  styleUrls: ['./signin.component.scss'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class SigninComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthenticationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly signInForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  readonly error = signal('');
  readonly sessionExpired = this.route.snapshot.queryParamMap.get('expired') === 'true';
  submitted = false;
  showPassword = false;
  isAuthenticating = false;

  get formValues() {
    return this.signInForm.controls;
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  login(): void {
    if (this.isAuthenticating) return;
    this.submitted = true;
    this.error.set('');
    if (this.signInForm.invalid) return;

    this.isAuthenticating = true;
    const { email, password } = this.signInForm.getRawValue();
    this.auth.login(email, password).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.isAuthenticating = false; }),
    ).subscribe({
      next: () => {
        const requestedUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const landingUrl = landingPage(this.auth);
        const safeReturnUrl = requestedUrl && /^\/(?![\/\\])/.test(requestedUrl) &&
          !requestedUrl.startsWith('/auth/');
        void this.router.navigateByUrl(safeReturnUrl ? requestedUrl : landingUrl);
      },
      error: (error: unknown) => {
        const status = typeof error === 'object' && error && 'status' in error ? error.status : undefined;
        this.error.set(status === 0 ? 'Unable to reach the sign-in service. Try again.' :
          status === 401 || status === 404 ? 'Sign-in failed. Check your email and password.' :
          'Unable to sign in to the portal with this account.');
      },
    });
  }
}

export { SigninComponent as Signin };
