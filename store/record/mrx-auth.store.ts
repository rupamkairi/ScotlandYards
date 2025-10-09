import { create } from "zustand";

// ============================================
// CONSTANTS
// ============================================

const SESSION_DURATION = 5 * 60 * 1000; // 5 minutes in milliseconds
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION = 2 * 60 * 1000; // 2 minutes lockout after max failed attempts

// ============================================
// TYPES & INTERFACES
// ============================================

interface MrXAuthState {
  // State
  pin: string | null; // Stored in-memory (simple approach)
  hasPin: boolean;
  isAuthenticated: boolean;
  sessionExpiry: number | null;
  failedAttempts: number;
  lockoutUntil: number | null;

  // Actions
  createPin: (pin: string) => boolean;
  authenticate: (pin: string) => boolean;
  logout: () => void;
  checkSession: () => boolean;
  clearPin: () => void;
  isLocked: () => boolean;
  getRemainingLockoutTime: () => number;
  resetFailedAttempts: () => void;
}

// ============================================
// HELPER FUNCTIONS
// ============================================

const validatePin = (pin: string): { valid: boolean; error?: string } => {
  // Must be exactly 4 characters
  if (pin.length !== 4) {
    return { valid: false, error: "PIN must be exactly 4 digits" };
  }

  // Must be numeric only (simplified from alphanumeric)
  const numericRegex = /^[0-9]+$/;
  if (!numericRegex.test(pin)) {
    return { valid: false, error: "PIN must contain only numbers (0-9)" };
  }

  return { valid: true };
};

// Simple obfuscation (NOT cryptographically secure, but better than plain text)
// For a real production app, consider adding expo-secure-store later
const obfuscatePin = (pin: string): string => {
  return btoa(pin); // Base64 encode for basic obfuscation
};

const deobfuscatePin = (obfuscated: string): string => {
  return atob(obfuscated); // Base64 decode
};

// ============================================
// STORE IMPLEMENTATION
// ============================================

export const useMrXAuthStore = create<MrXAuthState>()((set, get) => ({
  // Initial State

  pin: null, // Stored obfuscated in-memory
  hasPin: false,
  isAuthenticated: false,
  sessionExpiry: null,
  failedAttempts: 0,
  lockoutUntil: null,

  // Create and store a new PIN
  createPin: (pin: string): boolean => {
    // Edge case: Validate PIN format
    const validation = validatePin(pin);
    if (!validation.valid) {
      console.error(`Cannot create PIN: ${validation.error}`);
      return false;
    }

    // Edge case: PIN already exists
    const { hasPin } = get();
    if (hasPin) {
      console.error(
        "Cannot create PIN: PIN already exists. Clear existing PIN first."
      );
      return false;
    }

    // Store PIN with basic obfuscation
    const obfuscated = obfuscatePin(pin);

    set({
      pin: obfuscated,
      hasPin: true,
    });

    return true;
  },

  // Authenticate with PIN
  authenticate: (pin: string): boolean => {
    // Edge case: Check if locked out
    if (get().isLocked()) {
      const remainingTime = get().getRemainingLockoutTime();
      console.error(
        `Authentication locked. Try again in ${Math.ceil(
          remainingTime / 1000
        )} seconds`
      );
      return false;
    }

    // Edge case: No PIN set
    const { hasPin, pin: storedPin } = get();
    if (!hasPin || !storedPin) {
      console.error("Cannot authenticate: No PIN has been set");
      return false;
    }

    // Edge case: Validate PIN format
    const validation = validatePin(pin);
    if (!validation.valid) {
      console.error(`Cannot authenticate: ${validation.error}`);

      // Increment failed attempts even for invalid format
      set((state) => ({
        failedAttempts: state.failedAttempts + 1,
      }));

      return false;
    }

    // Compare PINs
    const actualPin = deobfuscatePin(storedPin);
    const isCorrect = pin === actualPin;

    if (isCorrect) {
      // Success: Set session
      const now = Date.now();
      const expiry = now + SESSION_DURATION;

      set({
        isAuthenticated: true,
        sessionExpiry: expiry,
        failedAttempts: 0,
        lockoutUntil: null,
      });

      return true;
    } else {
      // Failed attempt
      const { failedAttempts } = get();
      const newFailedAttempts = failedAttempts + 1;

      // Edge case: Max failed attempts reached - initiate lockout
      if (newFailedAttempts >= MAX_FAILED_ATTEMPTS) {
        const lockoutUntil = Date.now() + LOCKOUT_DURATION;

        set({
          failedAttempts: newFailedAttempts,
          lockoutUntil,
          isAuthenticated: false,
          sessionExpiry: null,
        });

        console.error(
          "Max failed attempts reached. Account locked temporarily."
        );
      } else {
        set({ failedAttempts: newFailedAttempts });
        console.error(
          `Incorrect PIN. ${
            MAX_FAILED_ATTEMPTS - newFailedAttempts
          } attempts remaining`
        );
      }

      return false;
    }
  },

  // Logout (end session)
  logout: () => {
    set({
      isAuthenticated: false,
      sessionExpiry: null,
    });
  },

  // Check if current session is still valid
  checkSession: (): boolean => {
    const { isAuthenticated, sessionExpiry } = get();

    // Edge case: Not authenticated
    if (!isAuthenticated || !sessionExpiry) {
      return false;
    }

    const now = Date.now();

    // Edge case: Session expired
    if (now >= sessionExpiry) {
      set({
        isAuthenticated: false,
        sessionExpiry: null,
      });
      return false;
    }

    return true;
  },

  // Clear PIN (for new game)
  clearPin: (): void => {
    set({
      pin: null,
      hasPin: false,
      isAuthenticated: false,
      sessionExpiry: null,
      failedAttempts: 0,
      lockoutUntil: null,
    });
  },

  // Check if account is currently locked
  isLocked: (): boolean => {
    const { lockoutUntil } = get();

    if (!lockoutUntil) return false;

    const now = Date.now();

    // Edge case: Lockout period ended
    if (now >= lockoutUntil) {
      set({
        lockoutUntil: null,
        failedAttempts: 0,
      });
      return false;
    }

    return true;
  },

  // Get remaining lockout time in milliseconds
  getRemainingLockoutTime: (): number => {
    const { lockoutUntil } = get();

    if (!lockoutUntil) return 0;

    const now = Date.now();
    const remaining = lockoutUntil - now;

    return Math.max(0, remaining);
  },

  // Reset failed attempts (admin/debug function)
  resetFailedAttempts: () => {
    set({
      failedAttempts: 0,
      lockoutUntil: null,
    });
  },
}));

// ============================================
// COMMENTED: EXPO-SECURE-STORE IMPLEMENTATION
// ============================================
// This is the more secure approach using expo-secure-store
// Uncomment and use this when you want production-grade security
//
// import * as SecureStore from 'expo-secure-store';
//
// const MRX_PIN_KEY = 'scotland_yard_mrx_pin';
//
// const hashPin = (pin: string): string => {
//   // Simple hash for demonstration - in production, use a proper crypto library
//   let hash = 0;
//   for (let i = 0; i < pin.length; i++) {
//     const char = pin.charCodeAt(i);
//     hash = ((hash << 5) - hash) + char;
//     hash = hash & hash; // Convert to 32-bit integer
//   }
//   return hash.toString(36);
// };
//
// const securelyStorePin = async (pin: string): Promise<boolean> => {
//   try {
//     const hashedPin = hashPin(pin);
//     await SecureStore.setItemAsync(MRX_PIN_KEY, hashedPin, {
//       keychainAccessible: SecureStore.WHEN_UNLOCKED,
//     });
//     return true;
//   } catch (error) {
//     console.error('Failed to store PIN securely:', error);
//     return false;
//   }
// };
//
// const securelyRetrievePin = async (): Promise<string | null> => {
//   try {
//     const hashedPin = await SecureStore.getItemAsync(MRX_PIN_KEY);
//     return hashedPin;
//   } catch (error) {
//     console.error('Failed to retrieve PIN:', error);
//     return null;
//   }
// };
//
// const securelyDeletePin = async (): Promise<void> => {
//   try {
//     await SecureStore.deleteItemAsync(MRX_PIN_KEY);
//   } catch (error) {
//     console.error('Failed to delete PIN:', error);
//   }
// };
//
// // Then modify createPin to be async:
// // createPin: async (pin: string): Promise<boolean> => {
// //   const validation = validatePin(pin);
// //   if (!validation.valid) {
// //     console.error(`Cannot create PIN: ${validation.error}`);
// //     return false;
// //   }
// //   const success = await securelyStorePin(pin);
// //   if (success) {
// //     set({ hasPin: true });
// //     return true;
// //   }
// //   return false;
// // }
//
// // And modify authenticate to be async:
// // authenticate: async (pin: string): Promise<boolean> => {
// //   if (get().isLocked()) { /* ... */ return false; }
// //   const storedHashedPin = await securelyRetrievePin();
// //   if (!storedHashedPin) { /* ... */ return false; }
// //   const enteredHashedPin = hashPin(pin);
// //   const isCorrect = enteredHashedPin === storedHashedPin;
// //   // ... rest of authentication logic
// // }
//
// // And modify clearPin to be async:
// // clearPin: async (): Promise<void> => {
// //   await securelyDeletePin();
// //   set({ hasPin: false, isAuthenticated: false, ... });
// // }
