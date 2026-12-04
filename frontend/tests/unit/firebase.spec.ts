import { getFirebaseStorage, initializeFirebase } from '@/firebase';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  app: { name: '[DEFAULT]' },
  auth: { name: 'auth' },
  database: { name: 'database' },
  functions: { name: 'functions' },
  defaultStorage: { bucket: 'default' },
  customStorage: { bucket: 'custom' },
  initializeApp: vi.fn(),
  getApp: vi.fn(),
  getAuth: vi.fn(),
  getDatabase: vi.fn(),
  getFunctions: vi.fn(),
  getStorage: vi.fn(),
  connectAuthEmulator: vi.fn(),
  connectDatabaseEmulator: vi.fn(),
  connectFunctionsEmulator: vi.fn(),
  connectStorageEmulator: vi.fn(),
}));

vi.mock('firebase/app', () => ({
  getApp: mocks.getApp,
  initializeApp: mocks.initializeApp,
}));

vi.mock('firebase/auth', () => ({
  connectAuthEmulator: mocks.connectAuthEmulator,
  getAuth: mocks.getAuth,
}));

vi.mock('firebase/database', () => ({
  connectDatabaseEmulator: mocks.connectDatabaseEmulator,
  getDatabase: mocks.getDatabase,
}));

vi.mock('firebase/functions', () => ({
  connectFunctionsEmulator: mocks.connectFunctionsEmulator,
  getFunctions: mocks.getFunctions,
}));

vi.mock('firebase/storage', () => ({
  connectStorageEmulator: mocks.connectStorageEmulator,
  getStorage: mocks.getStorage,
}));

describe('Firebase modular setup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.initializeApp.mockReturnValue(mocks.app);
    mocks.getApp.mockReturnValue(mocks.app);
    mocks.getAuth.mockReturnValue(mocks.auth);
    mocks.getDatabase.mockReturnValue(mocks.database);
    mocks.getFunctions.mockReturnValue(mocks.functions);
    mocks.getStorage.mockImplementation((_app, bucket) =>
      bucket ? mocks.customStorage : mocks.defaultStorage
    );
  });

  it('connects each service to the local emulator when enabled', () => {
    const services = initializeFirebase({ projectId: 'demo' }, true);

    expect(services).toEqual({
      auth: mocks.auth,
      database: mocks.database,
      functions: mocks.functions,
    });
    expect(mocks.connectAuthEmulator).toHaveBeenCalledWith(
      mocks.auth,
      'http://127.0.0.1:9099',
      { disableWarnings: true }
    );
    expect(mocks.connectDatabaseEmulator).toHaveBeenCalledWith(
      mocks.database,
      '127.0.0.1',
      9000
    );
    expect(mocks.connectFunctionsEmulator).toHaveBeenCalledWith(
      mocks.functions,
      '127.0.0.1',
      5001
    );
    expect(mocks.connectStorageEmulator).toHaveBeenCalledWith(
      mocks.defaultStorage,
      '127.0.0.1',
      9199
    );

    const customStorage = getFirebaseStorage('te.uploads.example.test');
    expect(customStorage).toBe(mocks.customStorage);
    expect(mocks.getStorage).toHaveBeenLastCalledWith(
      mocks.app,
      'gs://te.uploads.example.test'
    );
    expect(mocks.connectStorageEmulator).toHaveBeenCalledTimes(2);

    getFirebaseStorage('te.uploads.example.test');
    expect(mocks.connectStorageEmulator).toHaveBeenCalledTimes(2);
  });

  it('does not redirect services to emulators in normal mode', () => {
    initializeFirebase({ projectId: 'production' }, false);

    expect(mocks.connectAuthEmulator).not.toHaveBeenCalled();
    expect(mocks.connectDatabaseEmulator).not.toHaveBeenCalled();
    expect(mocks.connectFunctionsEmulator).not.toHaveBeenCalled();
    expect(mocks.connectStorageEmulator).not.toHaveBeenCalled();
  });
});
