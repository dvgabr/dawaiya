import {
  canGoBack,
  createStack,
  popRoute,
  pushRoute,
  resetStack,
  stackAfterImport,
} from './navigation';

describe('the screen stack', () => {
  it('starts at the root with nothing to go back to', () => {
    const stack = createStack();
    expect(stack).toEqual([{ name: 'tabs' }]);
    expect(canGoBack(stack)).toBe(false);
  });

  it('goes back one screen at a time, in the order they were opened', () => {
    let stack = createStack();
    stack = pushRoute(stack, { name: 'person', personId: 'p1' });
    stack = pushRoute(stack, { name: 'labs', personId: 'p1' });
    stack = pushRoute(stack, { name: 'labEditor', personId: 'p1', from: 'labs' });
    expect(stack.map((route) => route.name)).toEqual(['tabs', 'person', 'labs', 'labEditor']);

    stack = popRoute(stack);
    expect(stack[stack.length - 1]).toEqual({ name: 'labs', personId: 'p1' });
    stack = popRoute(stack);
    expect(stack[stack.length - 1]).toEqual({ name: 'person', personId: 'p1' });
    stack = popRoute(stack);
    expect(stack).toEqual([{ name: 'tabs' }]);
  });

  it('does not pop the root, so Android can close the app', () => {
    const stack = popRoute(createStack());
    expect(stack).toEqual([{ name: 'tabs' }]);
    expect(canGoBack(stack)).toBe(false);
  });

  it('returns a visit editor to the list it was opened from', () => {
    const fromList = pushRoute(
      pushRoute(pushRoute(createStack(), { name: 'person', personId: 'p1' }), {
        name: 'visits',
        personId: 'p1',
      }),
      { name: 'visit', personId: 'p1', from: 'visits' },
    );
    const backFromList = popRoute(fromList);
    expect(backFromList[backFromList.length - 1]).toEqual({ name: 'visits', personId: 'p1' });

    const fromPerson = pushRoute(
      pushRoute(createStack(), { name: 'person', personId: 'p1' }),
      { name: 'visit', personId: 'p1' },
    );
    const backFromPerson = popRoute(fromPerson);
    expect(backFromPerson[backFromPerson.length - 1]).toEqual({ name: 'person', personId: 'p1' });
  });

  it('reopens the lab list on the person after an import', () => {
    const stack = pushRoute(
      pushRoute(pushRoute(createStack(), { name: 'person', personId: 'p1' }), {
        name: 'labs',
        personId: 'p1',
      }),
      { name: 'labImport', personId: 'p1' },
    );
    const after = stackAfterImport(stack, 'p2');
    expect(after).toEqual([
      { name: 'tabs' },
      { name: 'person', personId: 'p1' },
      { name: 'labs', personId: 'p2' },
    ]);
  });

  it('still lands on the lab list when the import was opened another way', () => {
    const stack = pushRoute(createStack(), { name: 'labImport' });
    expect(stackAfterImport(stack, 'p1')).toEqual([{ name: 'tabs' }, { name: 'labs', personId: 'p1' }]);
  });

  it('resets to the root for a tab press', () => {
    const stack = pushRoute(createStack(), { name: 'person', personId: 'p1' });
    expect(resetStack()).toEqual([{ name: 'tabs' }]);
    expect(canGoBack(stack)).toBe(true);
  });
});
