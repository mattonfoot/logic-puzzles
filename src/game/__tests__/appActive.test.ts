import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { useAppActive } from '../useAppActive';
import { useTimer } from '../useTimer';

/**
 * The real `AppState` in a test environment never changes state, so the
 * listener is held here and called the way the platform would call it.
 */
function phone(start: AppStateStatus = 'active') {
  const listeners = new Set<(state: AppStateStatus) => void>();
  let now = start;

  jest.spyOn(AppState, 'addEventListener').mockImplementation(((
    event: string,
    listener: (state: AppStateStatus) => void,
  ) => {
    expect(event).toBe('change');
    listeners.add(listener);
    return { remove: () => listeners.delete(listener) };
  }) as typeof AppState.addEventListener);

  Object.defineProperty(AppState, 'currentState', {
    configurable: true,
    get: () => now,
  });

  return {
    /** What the platform does to an app the player has left. */
    goes(state: AppStateStatus) {
      now = state;
      act(() => listeners.forEach((listener) => listener(state)));
    },
    listening: () => listeners.size,
  };
}

afterEach(() => jest.restoreAllMocks());

describe('useAppActive', () => {
  it('is true while the app is in front', () => {
    phone('active');
    expect(renderHook(() => useAppActive()).result.current).toBe(true);
  });

  it('goes false when the app is put away, and true when it comes back', () => {
    const device = phone('active');
    const { result } = renderHook(() => useAppActive());

    device.goes('background');
    expect(result.current).toBe(false);

    device.goes('active');
    expect(result.current).toBe(true);
  });

  it('counts the moment a phone locks in as being away', () => {
    // iOS reports `inactive` while the screen is going, while a call is
    // arriving, and while the control centre is over the board.
    const device = phone('active');
    const { result } = renderHook(() => useAppActive());

    device.goes('inactive');
    expect(result.current).toBe(false);
  });

  it('starts awake on a platform that has not said yet', () => {
    // Android reports `unknown` before the first change.
    phone('unknown');
    expect(renderHook(() => useAppActive()).result.current).toBe(true);
  });

  it('stops listening when the screen holding it goes', () => {
    const device = phone('active');
    const { unmount } = renderHook(() => useAppActive());
    expect(device.listening()).toBe(1);

    unmount();
    expect(device.listening()).toBe(0);
  });
});

describe('the clock on a phone that locks', () => {
  beforeEach(() => jest.useFakeTimers({ now: 1_000_000 }));
  afterEach(() => jest.useRealTimers());

  it('counts the playing and not the night it spent in a pocket', () => {
    const device = phone('active');
    const { result } = renderHook(() => {
      const active = useAppActive();
      return useTimer(active, 'one puzzle', 0);
    });

    act(() => jest.advanceTimersByTime(90_000));
    expect(result.current.elapsed()).toBe(90);

    device.goes('background');
    act(() => jest.advanceTimersByTime(9 * 60 * 60 * 1000));
    expect(result.current.elapsed()).toBe(90);
    expect(result.current.seconds).toBe(90);

    device.goes('active');
    act(() => jest.advanceTimersByTime(30_000));
    expect(result.current.elapsed()).toBe(120);
  });
});
