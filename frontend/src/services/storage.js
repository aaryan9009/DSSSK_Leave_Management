
// ============================================================================
import { Preferences } from '@capacitor/preferences';

export async function getItem(key) {
  const { value } = await Preferences.get({ key });
  return value;
}

export async function setItem(key, value) {
  await Preferences.set({ key, value });
}

export async function removeItem(key) {
  await Preferences.remove({ key });
}
