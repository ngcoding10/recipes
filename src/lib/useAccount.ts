import { useEffect, useState } from 'react';
import { firebaseConfigured, firebaseEnabled, onAccount, type Account } from './firebase';

interface State {
  /** The signed-in person (null when signed out or when sign-in is not set up). */
  account: Account | null;
  /** True once the sign-in state is known. */
  ready: boolean;
  /** True when sign-in is available on this site. */
  enabled: boolean;
}

/**
 * Who is signed in. Firebase is loaded only if someone signed in on this device before, or when
 * `eager` is set (the Account page); otherwise the state is "signed out" without any download.
 */
export function useAccount(eager = false): State {
  // The first render must match the server's HTML, which never knows about emulator mode.
  const [state, setState] = useState<State>({ account: null, ready: !firebaseConfigured, enabled: firebaseConfigured });
  useEffect(() => {
    if (firebaseEnabled !== firebaseConfigured) setState({ account: null, ready: false, enabled: firebaseEnabled });
    return onAccount((account) => setState({ account, ready: true, enabled: firebaseEnabled }), eager);
  }, []);
  return state;
}
