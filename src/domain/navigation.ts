/**
 * The app's own screen stack.
 *
 * The app does not use a navigation library: a screen is a value, and this
 * stack is the history. It exists because Android's hardware back button has
 * to go back one screen, in the order the user actually came in - person,
 * then the lab list, then the editor - and there is nothing else for the
 * system to pop.
 */

export type Tab = 'today' | 'people' | 'analytics' | 'settings';

export type Route =
  | { name: 'tabs' }
  | { name: 'person'; personId: string }
  | { name: 'personEditor'; personId?: string }
  | { name: 'medication'; personId: string; medId?: string }
  | { name: 'visit'; personId: string; visitId?: string; from?: 'visits' }
  | { name: 'visits'; personId?: string }
  | { name: 'labs'; personId?: string }
  | { name: 'labImport'; personId?: string }
  | { name: 'labEditor'; personId: string; testId?: string; from?: 'labs' }
  | { name: 'personAnalytics'; personId: string }
  | { name: 'info'; page: 'about' | 'privacy' | 'contact' };

export const ROOT_ROUTE: Route = { name: 'tabs' };

export function createStack(): Route[] {
  return [ROOT_ROUTE];
}

export function pushRoute(stack: readonly Route[], next: Route): Route[] {
  return [...stack, next];
}

/**
 * One screen back. At the root the stack is left alone, which is what lets
 * the caller hand the event to Android so the app closes as it should.
 */
export function popRoute(stack: readonly Route[]): Route[] {
  return stack.length > 1 ? stack.slice(0, -1) : [...stack];
}

export function canGoBack(stack: readonly Route[]): boolean {
  return stack.length > 1;
}

/** A tab press starts again from the root. */
export function resetStack(): Route[] {
  return [ROOT_ROUTE];
}

/**
 * After an import, the lab list is reopened on the person the tests were saved
 * to, so the new tests are the ones on screen.
 */
export function stackAfterImport(stack: readonly Route[], personId: string): Route[] {
  const rest = popRoute(stack);
  const parent = rest[rest.length - 1];
  if (parent && parent.name === 'labs') {
    return [...rest.slice(0, -1), { name: 'labs', personId }];
  }
  return [...rest, { name: 'labs', personId }];
}
