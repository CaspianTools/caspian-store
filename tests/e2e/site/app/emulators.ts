import { getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions } from 'firebase/functions';
import { connectStorageEmulator, getStorage } from 'firebase/storage';

/**
 * The browser tests' Firebase: a `demo-` project (the emulators refuse to
 * reach any real resource for one) wired to the local emulators before the
 * store's provider mounts. The provider's `initCaspianFirebase` finds this
 * app by its name and reuses it, so every Auth and Firestore call the store
 * makes lands in the emulators. Nothing here has a real key.
 *
 * Functions and Storage are not emulated by the test run; they are pointed at
 * a local port nothing listens on, so a stray call fails on this machine
 * instead of reaching Google.
 */
export const E2E_PROJECT_ID = process.env.NEXT_PUBLIC_E2E_PROJECT_ID ?? 'demo-caspian-e2e';

export const e2eFirebaseConfig = {
  apiKey: 'demo-api-key',
  authDomain: `${E2E_PROJECT_ID}.firebaseapp.com`,
  projectId: E2E_PROJECT_ID,
  storageBucket: `${E2E_PROJECT_ID}.appspot.com`,
  messagingSenderId: '0',
  appId: '1:0:web:e2e',
};

const AUTH_HOST = process.env.NEXT_PUBLIC_E2E_AUTH_EMULATOR ?? '127.0.0.1:9312';
const FIRESTORE_HOST = process.env.NEXT_PUBLIC_E2E_FIRESTORE_EMULATOR ?? '127.0.0.1:8112';
const DEAD_PORT = 9163;

function split(hostPort: string): [string, number] {
  const i = hostPort.lastIndexOf(':');
  return [hostPort.slice(0, i), Number(hostPort.slice(i + 1))];
}

// The provider's default instance name (see src/firebase/client.ts).
const APP_NAME = 'caspian-store';

if (!getApps().some((a) => a.name === APP_NAME)) {
  const app = initializeApp(e2eFirebaseConfig, APP_NAME);
  connectAuthEmulator(getAuth(app), `http://${AUTH_HOST}`, { disableWarnings: true });
  const [fsHost, fsPort] = split(FIRESTORE_HOST);
  connectFirestoreEmulator(getFirestore(app), fsHost, fsPort);
  connectFunctionsEmulator(getFunctions(app, 'us-central1'), '127.0.0.1', DEAD_PORT);
  connectStorageEmulator(getStorage(app), '127.0.0.1', DEAD_PORT);
}
