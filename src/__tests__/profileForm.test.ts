import { expect, it } from 'vitest';
import { personalProfileSchema, profilePhotoError, validateWithSchema } from '@/schemas/validationSchemas';
import profileReducer, { hydrateProfileFromApi, setPersonalForm } from '@/store/slices/profileSlice';

const load = (id: string, name: string) =>
  hydrateProfileFromApi({ id, name, username: 'maya', email: 'm@example.com', phone: null, location: null, bio: null });

it('lets a user without a phone number, place or bio save', () => {
  const state = profileReducer(undefined, load('u1', 'Maya'));
  expect(state.personalForm).toMatchObject({ phone: '', location: '', bio: '' });
  expect(validateWithSchema(personalProfileSchema, state.personalForm).success).toBe(true);
});

it('keeps unsaved text when the profile reloads, but not for another account', () => {
  let state = profileReducer(undefined, load('u1', 'Maya'));
  state = profileReducer(state, setPersonalForm({ ...state.personalForm, bio: 'typing' }));
  state = profileReducer(state, load('u1', 'Maya R'));
  expect(state.personalForm).toMatchObject({ name: 'Maya R', bio: 'typing' });
  state = profileReducer(state, load('u2', 'Omar'));
  expect(state.personalForm).toMatchObject({ name: 'Omar', bio: '' });
});

it('refuses a name made only of symbols', () => {
  const form = { name: '@@@###', username: 'maya', email: '', phone: '', location: '', bio: '' };
  expect(validateWithSchema(personalProfileSchema, form)).toEqual({ success: false, error: 'Name must contain letters.' });
  expect(validateWithSchema(personalProfileSchema, { ...form, name: 'माया' }).success).toBe(true);
});

it('checks the type and size of a profile photo', () => {
  const photo = (type: string, size: number) => ({ type, size }) as File;
  expect(profilePhotoError(photo('text/plain', 10))).toBe('Use JPG or PNG.');
  expect(profilePhotoError(photo('image/png', 6 * 1024 * 1024))).toBe('Photo must be 5 MB or smaller.');
  expect(profilePhotoError(photo('image/jpeg', 5 * 1024 * 1024))).toBe('');
});
