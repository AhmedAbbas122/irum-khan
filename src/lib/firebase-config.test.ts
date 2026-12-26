import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveFirebaseConfig, type RawFirebaseConfig } from './firebase-config';

const BASE_CONFIG: RawFirebaseConfig = {
  projectId: 'base-project',
  appId: '1:123:web:abc',
  apiKey: 'base-key',
  authDomain: 'base-project.firebaseapp.com',
  firestoreDatabaseId: 'named-db-id',
  storageBucket: 'base-project.firebasestorage.app',
  messagingSenderId: '123456',
  measurementId: '',
  oAuthClientId: 'oauth-id',
  recaptchaSiteKey: '',
};

test('preserves bundled firebase-applet-config values when no env overrides exist', () => {
  const resolved = resolveFirebaseConfig(BASE_CONFIG, {});
  assert.equal(resolved.projectId, 'base-project');
  assert.equal(resolved.firestoreDatabaseId, 'named-db-id');
  assert.equal(resolved.apiKey, 'base-key');
  assert.equal(resolved.oAuthClientId, 'oauth-id');
});

test('ignores blank or whitespace-only env overrides', () => {
  const resolved = resolveFirebaseConfig(BASE_CONFIG, {
    VITE_FIREBASE_PROJECT_ID: '   ',
    VITE_FIREBASE_DATABASE_ID: '',
    VITE_FIREBASE_API_KEY: '\t\n',
  });
  assert.equal(resolved.projectId, 'base-project');
  assert.equal(resolved.firestoreDatabaseId, 'named-db-id');
  assert.equal(resolved.apiKey, 'base-key');
});

test('applies valid env overrides for targeting another Firebase project after export', () => {
  const resolved = resolveFirebaseConfig(BASE_CONFIG, {
    VITE_FIREBASE_PROJECT_ID: ' custom-project ',
    VITE_FIREBASE_DATABASE_ID: 'custom-db',
    VITE_FIREBASE_API_KEY: 'custom-key',
  });
  assert.equal(resolved.projectId, 'custom-project');
  assert.equal(resolved.firestoreDatabaseId, 'custom-db');
  assert.equal(resolved.apiKey, 'custom-key');
  assert.equal(resolved.authDomain, 'base-project.firebaseapp.com');
});

test('falls back to (default) database only if both override and base database ID are empty', () => {
  const resolved = resolveFirebaseConfig(
    { ...BASE_CONFIG, firestoreDatabaseId: '' },
    {},
  );
  assert.equal(resolved.firestoreDatabaseId, '(default)');
});
