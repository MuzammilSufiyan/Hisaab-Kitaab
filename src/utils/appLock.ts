import { Capacitor, registerPlugin } from '@capacitor/core';

export type LockTimeout = 'immediate' | '1min' | 'launch';

export interface AppLockConfig {
  enabled: boolean;
  pinHash: string | null; // "saltHex:digestHex"
  biometricEnabled: boolean;
  timeout: LockTimeout;
}

export interface BiometricSupport {
  available: boolean;
  hasBiometric: boolean;
  hasDeviceCredential: boolean;
}

interface HisabBiometricPlugin {
  isAvailable(): Promise<BiometricSupport>;
  authenticate(options?: {
    title?: string;
    subtitle?: string;
    allowDeviceCredential?: boolean;
  }): Promise<void>;
}

const HisabBiometric = registerPlugin<HisabBiometricPlugin>('HisabBiometric');

const LOCK_STORAGE_KEY = 'hisab_kitab_lock_v1';

const DEFAULT_LOCK_CONFIG: AppLockConfig = {
  enabled: false,
  pinHash: null,
  biometricEnabled: false,
  timeout: 'immediate',
};

export function loadAppLockConfig(): AppLockConfig {
  try {
    const raw = localStorage.getItem(LOCK_STORAGE_KEY);
    if (!raw) return DEFAULT_LOCK_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AppLockConfig>;
    return {
      enabled: Boolean(parsed.enabled && parsed.pinHash),
      pinHash: typeof parsed.pinHash === 'string' ? parsed.pinHash : null,
      biometricEnabled: Boolean(parsed.biometricEnabled),
      timeout:
        parsed.timeout === '1min' || parsed.timeout === 'launch'
          ? parsed.timeout
          : 'immediate',
    };
  } catch {
    return DEFAULT_LOCK_CONFIG;
  }
}

export function saveAppLockConfig(config: AppLockConfig): void {
  try {
    localStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

function generateSaltHex(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function digestHex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const buffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Deterministic fallback hash if WebCrypto subtle is unavailable on non-HTTPS origin
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + ((h1 >>> 0) & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export async function hashPin(pin: string, existingSalt?: string): Promise<string> {
  const salt = existingSalt || generateSaltHex();
  const digest = await digestHex(`${salt}:${pin}:hisab-kitab`);
  return `${salt}:${digest}`;
}

export async function verifyPin(pin: string, storedPinHash: string | null): Promise<boolean> {
  if (!storedPinHash || !storedPinHash.includes(':')) return false;
  const [salt, expectedDigest] = storedPinHash.split(':');
  if (!salt || !expectedDigest) return false;
  const candidate = await hashPin(pin, salt);
  const candidateDigest = candidate.split(':')[1] || '';
  if (candidateDigest.length !== expectedDigest.length) return false;
  let diff = 0;
  for (let i = 0; i < expectedDigest.length; i++) {
    diff |= candidateDigest.charCodeAt(i) ^ expectedDigest.charCodeAt(i);
  }
  return diff === 0;
}

export async function checkBiometricSupport(): Promise<BiometricSupport> {
  if (!Capacitor.isNativePlatform()) {
    return { available: false, hasBiometric: false, hasDeviceCredential: false };
  }
  try {
    return await HisabBiometric.isAvailable();
  } catch {
    return { available: false, hasBiometric: false, hasDeviceCredential: false };
  }
}

export async function promptBiometricAuth(
  allowDeviceCredential = false
): Promise<{ success: boolean; error?: string }> {
  if (!Capacitor.isNativePlatform()) {
    return { success: false, error: 'Biometric prompt is available on Android device.' };
  }
  try {
    await HisabBiometric.authenticate({
      title: 'Unlock Hisab Kitab',
      subtitle: 'Verify your fingerprint to open your ledger',
      allowDeviceCredential,
    });
    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Authentication cancelled';
    return { success: false, error: message };
  }
}
