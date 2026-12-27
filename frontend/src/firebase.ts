import { getApp, initializeApp, type FirebaseOptions } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import {
  connectDatabaseEmulator,
  getDatabase,
  type Database,
} from 'firebase/database';
import {
  connectFunctionsEmulator,
  getFunctions,
  type Functions,
} from 'firebase/functions';
import {
  connectStorageEmulator,
  getStorage,
  type FirebaseStorage,
} from 'firebase/storage';

const emulatorHost = '127.0.0.1';
const connectedStorageInstances = new WeakSet<FirebaseStorage>();

let useEmulators = false;

export interface FirebaseServices {
  auth: Auth;
  database: Database;
  functions: Functions;
}

export function initializeFirebase(
  config: FirebaseOptions,
  connectToEmulators = false
): FirebaseServices {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const database = getDatabase(app);
  const functions = getFunctions(app);
  useEmulators = connectToEmulators;

  if (useEmulators) {
    connectAuthEmulator(auth, `http://${emulatorHost}:9099`, {
      disableWarnings: true,
    });
    connectDatabaseEmulator(database, emulatorHost, 9000);
    connectFunctionsEmulator(functions, emulatorHost, 5001);
  }

  getFirebaseStorage();

  return { auth, database, functions };
}

export function getFirebaseStorage(bucket?: string): FirebaseStorage {
  const app = getApp();
  const storage = bucket
    ? getStorage(app, bucket.startsWith('gs://') ? bucket : `gs://${bucket}`)
    : getStorage(app);

  if (useEmulators && !connectedStorageInstances.has(storage)) {
    connectStorageEmulator(storage, emulatorHost, 9199);
    connectedStorageInstances.add(storage);
  }

  return storage;
}
