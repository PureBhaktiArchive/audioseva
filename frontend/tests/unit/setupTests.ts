import { vi } from 'vitest';

vi.mock('firebase/compat/app', () => ({
  default: {
    app: vi.fn(() => ({
      options: { databaseURL: 'https://example.test' },
      storage: vi.fn(() => ({ ref: vi.fn() })),
    })),
    auth: vi.fn(() => ({
      signOut: vi.fn(),
    })),
    database: vi.fn(() => ({
      ref: vi.fn(() => ({
        off: vi.fn(),
        on: vi.fn(),
        once: vi.fn(async () => ({ val: () => null })),
      })),
    })),
  },
}));

vi.mock('firebase/compat/auth', () => ({}));
vi.mock('firebase/compat/database', () => ({}));
vi.mock('firebase/compat/storage', () => ({}));
vi.mock('firebase/compat/functions', () => ({}));
