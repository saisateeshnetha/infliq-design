import { describe, expect, it } from 'vitest';
import { getFirebaseApp, logFirebaseEvent } from '../lib/firebase';

describe('firebase integration', () => {
  it('initializes Firebase app with the infliq-12e15 project config', () => {
    const app = getFirebaseApp();
    expect(app.options.projectId).toBe('infliq-12e15');
    expect(app.options.authDomain).toBe('infliq-12e15.firebaseapp.com');
    expect(app.options.storageBucket).toBe('infliq-12e15.firebasestorage.app');
    expect(app.options.messagingSenderId).toBe('808188218779');
    expect(app.options.appId).toBe('1:808188218779:web:5f89b2a49b78ae1a0d653e');
  });

  it('safely handles logFirebaseEvent when analytics is not active', () => {
    expect(() => logFirebaseEvent('page_view', { route: '/feed' })).not.toThrow();
  });
});
