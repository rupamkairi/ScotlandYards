export type PIN = string; // 4-digit string "1000" to "9999"

export type PINAttempt = {
  timestamp: string;
  success: boolean;
  ip?: string; // Optional IP tracking for additional security
};

export type PINInfo = {
  gameId: number;
  pin: PIN;
  createdAt: string;
  lastChanged?: string;
  attempts: PINAttempt[];
  isLocked: boolean;
  lockUntil?: string;
};

export type PINManager = {
  createPIN: (gameId: number) => Promise<PIN>;
  validatePIN: (gameId: number, pin: string) => Promise<boolean>;
  changePIN: (
    gameId: number,
    oldPin: string,
    newPin: string
  ) => Promise<boolean>;
  recordAttempt: (
    gameId: number,
    pin: string,
    success: boolean,
    ip?: string
  ) => Promise<void>;
  isLocked: (gameId: number) => Promise<boolean>;
  getRemainingAttempts: (gameId: number) => Promise<number>;
  getTimeUntilUnlock: (gameId: number) => Promise<number>; // minutes
  generateRandomPIN: () => PIN;
  isValidPIN: (pin: string) => boolean;
};

class PINManagerImpl implements PINManager {
  private readonly MIN_PIN = 1000;
  private readonly MAX_PIN = 9999;
  private readonly MAX_ATTEMPTS = 5;
  private readonly LOCKOUT_DURATION_MINUTES = 15;

  // In-memory storage for demo purposes
  // In production, this would be stored in the database
  private pinStore: Map<number, PINInfo> = new Map();

  async createPIN(gameId: number): Promise<PIN> {
    const pin = this.generateRandomPIN();
    const pinInfo: PINInfo = {
      gameId,
      pin,
      createdAt: new Date().toISOString(),
      attempts: [],
      isLocked: false,
    };

    this.pinStore.set(gameId, pinInfo);

    // In production, store in database
    // await database.updateGamePIN(gameId, pin);

    console.log(`Created PIN ${pin} for game ${gameId}`);
    return pin;
  }

  async validatePIN(gameId: number, pin: string): Promise<boolean> {
    const pinInfo = this.pinStore.get(gameId);

    if (!pinInfo) {
      console.warn(`No PIN found for game ${gameId}`);
      return false;
    }

    // Check if account is locked
    if (await this.isLocked(gameId)) {
      console.warn(`Game ${gameId} is locked due to too many failed attempts`);
      return false;
    }

    const isValid = pinInfo.pin === pin;

    // Record the attempt
    await this.recordAttempt(gameId, pin, isValid);

    if (isValid) {
      console.log(`Valid PIN provided for game ${gameId}`);
    } else {
      console.warn(`Invalid PIN provided for game ${gameId}`);
    }

    return isValid;
  }

  async changePIN(
    gameId: number,
    oldPin: string,
    newPin: string
  ): Promise<boolean> {
    const pinInfo = this.pinStore.get(gameId);

    if (!pinInfo) {
      console.error(`No PIN found for game ${gameId}`);
      return false;
    }

    // Validate old PIN
    if (pinInfo.pin !== oldPin) {
      console.warn(`Invalid old PIN for game ${gameId}`);
      await this.recordAttempt(gameId, oldPin, false);
      return false;
    }

    // Validate new PIN
    if (!this.isValidPIN(newPin)) {
      console.error(`Invalid new PIN format: ${newPin}`);
      return false;
    }

    // Update PIN
    pinInfo.pin = newPin;
    pinInfo.lastChanged = new Date().toISOString();
    pinInfo.attempts = []; // Clear attempt history on successful change

    this.pinStore.set(gameId, pinInfo);

    // In production, update in database
    // await database.updateGamePIN(gameId, newPin);

    console.log(`Changed PIN for game ${gameId}`);
    return true;
  }

  async recordAttempt(
    gameId: number,
    pin: string,
    success: boolean,
    ip?: string
  ): Promise<void> {
    const pinInfo = this.pinStore.get(gameId);

    if (!pinInfo) {
      return;
    }

    const attempt: PINAttempt = {
      timestamp: new Date().toISOString(),
      success,
      ip,
    };

    pinInfo.attempts.push(attempt);

    // Keep only last 10 attempts to prevent memory bloat
    if (pinInfo.attempts.length > 10) {
      pinInfo.attempts = pinInfo.attempts.slice(-10);
    }

    // Check if we need to lock the account
    if (!success) {
      const recentFailures = pinInfo.attempts
        .filter((a) => !a.success)
        .filter((a) => {
          const attemptTime = new Date(a.timestamp).getTime();
          const now = new Date().getTime();
          const fiveMinutesAgo = now - 5 * 60 * 1000;
          return attemptTime > fiveMinutesAgo;
        });

      if (recentFailures.length >= this.MAX_ATTEMPTS) {
        pinInfo.isLocked = true;
        pinInfo.lockUntil = new Date(
          Date.now() + this.LOCKOUT_DURATION_MINUTES * 60 * 1000
        ).toISOString();

        console.warn(
          `Game ${gameId} locked for ${this.LOCKOUT_DURATION_MINUTES} minutes due to too many failed attempts`
        );
      }
    } else {
      // Reset lock on successful attempt
      pinInfo.isLocked = false;
      pinInfo.lockUntil = undefined;
    }

    this.pinStore.set(gameId, pinInfo);
  }

  async isLocked(gameId: number): Promise<boolean> {
    const pinInfo = this.pinStore.get(gameId);

    if (!pinInfo || !pinInfo.isLocked || !pinInfo.lockUntil) {
      return false;
    }

    // Check if lock has expired
    const lockUntil = new Date(pinInfo.lockUntil);
    const now = new Date();

    if (now > lockUntil) {
      // Lock has expired, unlock the account
      pinInfo.isLocked = false;
      pinInfo.lockUntil = undefined;
      this.pinStore.set(gameId, pinInfo);
      return false;
    }

    return true;
  }

  async getRemainingAttempts(gameId: number): Promise<number> {
    const pinInfo = this.pinStore.get(gameId);

    if (!pinInfo) {
      return this.MAX_ATTEMPTS;
    }

    if (await this.isLocked(gameId)) {
      return 0;
    }

    const recentFailures = pinInfo.attempts
      .filter((a) => !a.success)
      .filter((a) => {
        const attemptTime = new Date(a.timestamp).getTime();
        const now = new Date().getTime();
        const fiveMinutesAgo = now - 5 * 60 * 1000;
        return attemptTime > fiveMinutesAgo;
      });

    return Math.max(0, this.MAX_ATTEMPTS - recentFailures.length);
  }

  async getTimeUntilUnlock(gameId: number): Promise<number> {
    const pinInfo = this.pinStore.get(gameId);

    if (!pinInfo || !pinInfo.isLocked || !pinInfo.lockUntil) {
      return 0;
    }

    const lockUntil = new Date(pinInfo.lockUntil).getTime();
    const now = new Date().getTime();
    const remainingMs = lockUntil - now;

    return Math.max(0, Math.ceil(remainingMs / (60 * 1000))); // Convert to minutes
  }

  generateRandomPIN(): PIN {
    const pin =
      Math.floor(Math.random() * (this.MAX_PIN - this.MIN_PIN + 1)) +
      this.MIN_PIN;
    return pin.toString();
  }

  isValidPIN(pin: string): boolean {
    // Must be exactly 4 digits and between 1000-9999
    if (!/^\d{4}$/.test(pin)) {
      return false;
    }

    const pinNum = parseInt(pin, 10);
    return pinNum >= this.MIN_PIN && pinNum <= this.MAX_PIN;
  }

  // Additional helper methods

  async getPINInfo(gameId: number): Promise<PINInfo | null> {
    return this.pinStore.get(gameId) || null;
  }

  async clearAttempts(gameId: number): Promise<void> {
    const pinInfo = this.pinStore.get(gameId);
    if (pinInfo) {
      pinInfo.attempts = [];
      this.pinStore.set(gameId, pinInfo);
    }
  }

  async getAttemptHistory(gameId: number): Promise<PINAttempt[]> {
    const pinInfo = this.pinStore.get(gameId);
    return pinInfo ? [...pinInfo.attempts] : [];
  }

  // Security utilities

  isWeakPIN(pin: string): boolean {
    const pinNum = parseInt(pin, 10);

    // Avoid sequential numbers (1234, 2345, etc.)
    const digits = pin.split("").map((d) => parseInt(d, 10));
    let isSequential = true;
    for (let i = 1; i < digits.length; i++) {
      if (digits[i] !== digits[i - 1] + 1) {
        isSequential = false;
        break;
      }
    }

    // Avoid repeated numbers (1111, 2222, etc.)
    const isRepeated = digits.every((d) => d === digits[0]);

    // Avoid common patterns
    const commonPatterns = ["1234", "4321", "0000"];
    const isCommon = commonPatterns.includes(pin);

    return isSequential || isRepeated || isCommon;
  }

  generateSecurePIN(): PIN {
    let pin: PIN;
    let attempts = 0;
    const maxAttempts = 10;

    do {
      pin = this.generateRandomPIN();
      attempts++;
    } while (this.isWeakPIN(pin) && attempts < maxAttempts);

    // If we can't generate a secure PIN after maxAttempts, just use any PIN
    return pin;
  }
}

export function createPINManager(): PINManager {
  return new PINManagerImpl();
}
