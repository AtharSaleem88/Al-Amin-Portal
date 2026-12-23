import { MonoTypeOperatorFunction, Observable } from 'rxjs';

/**
 * How an API request shows that it is running:
 * - `screen` covers the page. Every request does this unless it says otherwise.
 * - `corner` shows a small card that does not block the page, for searches while typing and slow page data.
 * - `none` shows nothing, for automatic refreshes and places with their own progress.
 */
export type LoaderMode = 'screen' | 'corner' | 'none';

let current: LoaderMode = 'screen';

export function currentLoaderMode(): LoaderMode { return current; }

export function runInLoaderMode<T>(mode: LoaderMode, run: () => T): T {
  const previous = current;
  current = mode;
  try { return run(); } finally { current = previous; }
}

/**
 * Sets the loader for the requests above it in the pipe, including ones that start when an earlier one answers.
 * A request that starts after a timer needs its own `loaderMode`, placed after the timer.
 */
export function loaderMode<T>(mode: LoaderMode): MonoTypeOperatorFunction<T> {
  return source => new Observable<T>(observer => {
    const outside = current;
    return runInLoaderMode(mode, () => source.subscribe({
      next: value => runInLoaderMode(outside, () => observer.next(value)),
      error: error => runInLoaderMode(outside, () => observer.error(error)),
      complete: () => runInLoaderMode(outside, () => observer.complete()),
    }));
  });
}
