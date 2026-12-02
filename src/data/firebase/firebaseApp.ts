import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../../firebase-applet-config.json';

export const firebaseApp = initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);

const YOUTUBE_SCOPE = 'https://www.googleapis.com/auth/youtube';

// Keep YouTube OAuth access token strictly in memory — never persist to localStorage/sessionStorage
let cachedYouTubeAccessToken: string | null = null;
let cachedYouTubeTokenExpiryMs = 0;

export function getCachedYouTubeAccessToken(): string | null {
  if (!cachedYouTubeAccessToken) return null;
  if (Date.now() >= cachedYouTubeTokenExpiryMs) {
    cachedYouTubeAccessToken = null;
    cachedYouTubeTokenExpiryMs = 0;
    return null;
  }
  return cachedYouTubeAccessToken;
}

export function clearCachedYouTubeAccessToken(): void {
  cachedYouTubeAccessToken = null;
  cachedYouTubeTokenExpiryMs = 0;
}

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

/**
 * Incremental OAuth authorization for YouTube Music playlist creation.
 * Prompts Google consent with the `youtube` scope only when the user exports their Top 27.
 */
export async function authorizeYouTubeAccess(): Promise<string> {
  const existing = getCachedYouTubeAccessToken();
  if (existing) return existing;

  const provider = new GoogleAuthProvider();
  provider.addScope(YOUTUBE_SCOPE);
  if (auth.currentUser?.email) {
    provider.setCustomParameters({
      login_hint: auth.currentUser.email,
      prompt: 'consent',
    });
  }
  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const accessToken = credential?.accessToken;
  if (!accessToken) {
    throw new Error('Google did not return a YouTube access token. Please try again.');
  }
  cachedYouTubeAccessToken = accessToken;
  // Google OAuth access tokens typically last 60 minutes; refresh proactively after 50 minutes.
  cachedYouTubeTokenExpiryMs = Date.now() + 50 * 60 * 1000;
  return accessToken;
}

export async function signOutGoogle(): Promise<void> {
  clearCachedYouTubeAccessToken();
  await firebaseSignOut(auth);
}

/**
 * Validates initial Firestore connectivity on startup.
 */
export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration — Firestore client is offline.');
    }
    // Permission errors on test/connection are expected when rules deny unspecified paths.
  }
}
