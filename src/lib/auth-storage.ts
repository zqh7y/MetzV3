// Where the Supabase login session is kept on Android and iOS: encrypted, with the key in the
// Keychain / Keystore. See encrypted-storage.ts for how it works.
import 'expo-sqlite/localStorage/install';
import {
  AESEncryptionKey,
  AESKeySize,
  AESSealedData,
  aesDecryptAsync,
  aesEncryptAsync,
} from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

import { createEncryptedStorage } from './encrypted-storage';

// Readable once the phone has been unlocked after a restart, and never copied to another device
// by backups (iOS). On Android, app.json turns cloud backups off, and the expo-secure-store config
// plugin adds backup and phone-to-phone transfer rules that leave these keys (and the SQLite file
// holding the ciphertext) out; the Keystore key that protects them never leaves the phone.
const secureOptions: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

export const authStorage = createEncryptedStorage({
  keys: {
    get: (name) => SecureStore.getItemAsync(name, secureOptions),
    set: (name, value) => SecureStore.setItemAsync(name, value, secureOptions),
    remove: (name) => SecureStore.deleteItemAsync(name, secureOptions),
  },
  data: localStorage,
  cipher: {
    async newKey() {
      const key = await AESEncryptionKey.generate(AESKeySize.AES256);
      return key.encoded('base64');
    },
    async encrypt(plaintext, key, additionalData) {
      const sealed = await aesEncryptAsync(
        plaintext,
        await AESEncryptionKey.import(key, 'base64'),
        {
          additionalData,
        },
      );
      const combined = await sealed.combined('base64');
      if (typeof combined !== 'string') throw new Error('expected base64 output');
      return combined;
    },
    async decrypt(sealed, key, additionalData) {
      const plaintext = await aesDecryptAsync(
        AESSealedData.fromCombined(sealed),
        await AESEncryptionKey.import(key, 'base64'),
        { output: 'bytes', additionalData },
      );
      if (typeof plaintext === 'string') throw new Error('expected bytes output');
      return plaintext;
    },
  },
  onError: (error) => {
    // Only the error's type and message: never the stored value.
    if (__DEV__) console.warn('Session storage:', error instanceof Error ? error.message : error);
  },
});
