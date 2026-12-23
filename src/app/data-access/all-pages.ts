import { EMPTY, Observable, expand, map, reduce } from 'rxjs';

interface PageOf<T> { data: T[]; total: number; page: number; pageSize: number }

/** Reads every page of a paged API list, using the page size the server applied. */
export function allPages<T>(request: (page: number) => Observable<PageOf<T>>): Observable<T[]> {
  return request(1).pipe(
    expand(result => result.data.length && result.page * result.pageSize < result.total
      ? request(result.page + 1) : EMPTY),
    map(result => result.data),
    reduce((rows, data) => rows.concat(data), [] as T[]),
  );
}
