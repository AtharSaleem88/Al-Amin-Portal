import { DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, catchError, of, switchMap, timer } from 'rxjs';
import { loaderMode } from '@core/http/loader-mode';

export function operationsQuery<T>(request: () => Observable<T>, receive: (result: T | null) => void) {
  const changes = new Subject<number>();
  changes.pipe(
    switchMap(delay => (delay ? timer(delay) : of(0)).pipe(
      switchMap(() => request().pipe(loaderMode(delay ? 'corner' : 'screen'))),
      catchError(() => of(null)),
    )),
    takeUntilDestroyed(inject(DestroyRef)),
  ).subscribe(receive);
  return (delay = 0) => changes.next(delay);
}
