export interface RawFirebaseConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId: string;
  storageBucket: string;
  messagingSenderId: string;
  measurementId?: string;
  oAuthClientId?: string;
  recaptchaSiteKey?: string;
}

export interface FirebaseEnvOverrides {
  VITE_FIREBASE_PROJECT_ID?: string;
  VITE_FIREBASE_APP_ID?: string;
  VITE_FIREBASE_API_KEY?: string;
  VITE_FIREBASE_AUTH_DOMAIN?: string;
  VITE_FIREBASE_DATABASE_ID?: string;
  VITE_FIREBASE_STORAGE_BUCKET?: string;
  VITE_FIREBASE_MESSAGING_SENDER_ID?: string;
  VITE_FIREBASE_MEASUREMENT_ID?: string;
}

function pick(override: string | undefined, fallback: string | undefined): string {
  const trimmed = typeof override === 'string' ? override.trim() : '';
  if (trimmed) return trimmed;
  return typeof fallback === 'string' ? fallback.trim() : '';
}

/**
 * Resolves Firebase configuration with optional VITE_FIREBASE_* environment overrides,
 * falling back to the bundled firebase-applet-config.json so exported ZIP builds keep
 * working with zero manual changes.
 */
export function resolveFirebaseConfig(
  baseConfig: RawFirebaseConfig,
  env: FirebaseEnvOverrides = {},
): RawFirebaseConfig {
  const databaseId =
    pick(env.VITE_FIREBASE_DATABASE_ID, baseConfig.firestoreDatabaseId) ||
    '(default)';

  return {
    projectId: pick(env.VITE_FIREBASE_PROJECT_ID, baseConfig.projectId),
    appId: pick(env.VITE_FIREBASE_APP_ID, baseConfig.appId),
    apiKey: pick(env.VITE_FIREBASE_API_KEY, baseConfig.apiKey),
    authDomain: pick(env.VITE_FIREBASE_AUTH_DOMAIN, baseConfig.authDomain),
    firestoreDatabaseId: databaseId,
    storageBucket: pick(env.VITE_FIREBASE_STORAGE_BUCKET, baseConfig.storageBucket),
    messagingSenderId: pick(
      env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      baseConfig.messagingSenderId,
    ),
    measurementId: pick(env.VITE_FIREBASE_MEASUREMENT_ID, baseConfig.measurementId),
    oAuthClientId: baseConfig.oAuthClientId ?? '',
    recaptchaSiteKey: baseConfig.recaptchaSiteKey ?? '',
  };
}
