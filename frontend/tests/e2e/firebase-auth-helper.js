import { getApp } from 'firebase/app';
import { getAuth, signInWithCustomToken } from 'firebase/auth';

export function signInWithE2eToken(token) {
  return signInWithCustomToken(getAuth(getApp()), token);
}
