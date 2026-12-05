import { useEffect, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

/**
 * Whether the app is the thing the player is looking at.
 *
 * iOS and Android both report `background` once the app is out of sight — the
 * home button, the app switcher, another app opened — and iOS reports
 * `inactive` for the moment in between, which is also what it reports while the
 * phone is locking, while a call is coming in, and while the control centre is
 * pulled down over the board. None of those is a player playing, so none of
 * them counts as awake.
 *
 * `unknown` is counted as awake. Android reports it before the first state
 * change has been seen, and a clock that refused to start until the player
 * switched away and back would be worse than one that counts a second it
 * should not have.
 */
const awake = (state: AppStateStatus) => state !== 'background' && state !== 'inactive';

/**
 * True while the app is in front, false while it is not.
 *
 * The clock is the reason this exists. A puzzle that takes four minutes should
 * not read as four hours because the phone was put down in the middle of it,
 * and the player who locks the screen to think about a clue has not spent that
 * time solving. `useTimer` already counts from a timestamp and resumes from
 * where it stopped, so it needs nothing more than being told to stop.
 */
export function useAppActive(): boolean {
  const [active, setActive] = useState(() => awake(AppState.currentState));

  useEffect(() => {
    // Read again on the way in: the app can have changed state between the
    // first render and this effect, and on Android the first render is often
    // the one that saw `unknown`.
    setActive(awake(AppState.currentState));
    const subscription = AppState.addEventListener('change', (next) => setActive(awake(next)));
    return () => subscription.remove();
  }, []);

  return active;
}
