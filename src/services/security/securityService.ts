import {
  AccessAction,
  AccessControl,
  AccessLevel,
  AccessRequest,
  AccessResult,
  createAccessControl,
} from "./accessControl";
import { createPINManager, PIN, PINManager } from "./pinManager";
import {
  createSessionManager,
  Session,
  SessionID,
  SessionManager,
  SessionToken,
} from "./sessionManager";

export type SecurityService = {
  // PIN Management
  createPIN: (gameId: number) => Promise<PIN>;
  validatePIN: (gameId: number, pin: string) => Promise<boolean>;
  changePIN: (
    gameId: number,
    oldPin: string,
    newPin: string
  ) => Promise<boolean>;

  // Session Management
  createSession: (
    gameId: number,
    ipAddress?: string,
    userAgent?: string
  ) => Promise<Session>;
  validateSession: (
    sessionId: SessionID,
    token: SessionToken
  ) => Promise<boolean>;
  refreshSession: (sessionId: SessionID) => Promise<boolean>;
  invalidateSession: (sessionId: SessionID) => Promise<void>;

  // Access Control
  checkAccess: (request: AccessRequest) => Promise<AccessResult>;
  requirePIN: (action: AccessAction) => Promise<boolean>;
  requireSession: (action: AccessAction) => Promise<boolean>;

  // Data Filtering
  filterPlayerData: (
    players: any[],
    accessLevel: AccessLevel
  ) => Promise<any[]>;
  filterMoveData: (
    moves: any[],
    accessLevel: AccessLevel,
    currentRound: number
  ) => Promise<any[]>;
  filterTicketData: (
    players: any[],
    accessLevel: AccessLevel
  ) => Promise<any[]>;

  // Security Monitoring
  detectSuspiciousActivity: (gameId: number) => Promise<string[]>;
  logAccessAttempt: (
    request: AccessRequest,
    result: AccessResult
  ) => Promise<void>;
};

class SecurityServiceImpl implements SecurityService {
  private pinManager: PINManager;
  private sessionManager: SessionManager;
  private accessControl: AccessControl;

  constructor() {
    this.pinManager = createPINManager();
    this.sessionManager = createSessionManager();
    this.accessControl = createAccessControl(
      this.pinManager,
      this.sessionManager
    );
  }

  // PIN Management
  async createPIN(gameId: number): Promise<PIN> {
    return this.pinManager.createPIN(gameId);
  }

  async validatePIN(gameId: number, pin: string): Promise<boolean> {
    return this.pinManager.validatePIN(gameId, pin);
  }

  async changePIN(
    gameId: number,
    oldPin: string,
    newPin: string
  ): Promise<boolean> {
    return this.pinManager.changePIN(gameId, oldPin, newPin);
  }

  // Session Management
  async createSession(
    gameId: number,
    ipAddress?: string,
    userAgent?: string
  ): Promise<Session> {
    return this.sessionManager.createSession(gameId, ipAddress, userAgent);
  }

  async validateSession(
    sessionId: SessionID,
    token: SessionToken
  ): Promise<boolean> {
    return this.sessionManager.validateSession(sessionId, token);
  }

  async refreshSession(sessionId: SessionID): Promise<boolean> {
    return this.sessionManager.refreshSession(sessionId);
  }

  async invalidateSession(sessionId: SessionID): Promise<void> {
    await this.sessionManager.invalidateSession(sessionId);
  }

  // Access Control
  async checkAccess(request: AccessRequest): Promise<AccessResult> {
    const result = await this.accessControl.checkAccess(request);

    // Log the access attempt for security auditing
    console.log("Access attempt:", { request, result });

    return result;
  }

  async requirePIN(action: AccessAction): Promise<boolean> {
    const request: AccessRequest = {
      gameId: 0, // Dummy gameId for requirement check
      action,
    };
    return this.accessControl.requirePIN(request);
  }

  async requireSession(action: AccessAction): Promise<boolean> {
    const request: AccessRequest = {
      gameId: 0, // Dummy gameId for requirement check
      action,
    };
    return this.accessControl.requireSession(request);
  }

  // Data Filtering
  async filterPlayerData(
    players: any[],
    accessLevel: AccessLevel
  ): Promise<any[]> {
    // Use filterGameData with a placeholder action
    return Promise.resolve(
      this.accessControl.filterGameData(players, "view_game", accessLevel)
    );
  }

  async filterMoveData(
    moves: any[],
    accessLevel: AccessLevel,
    currentRound: number
  ): Promise<any[]> {
    // Use filterGameData with a placeholder action
    return Promise.resolve(
      this.accessControl.filterGameData(moves, "view_all_moves", accessLevel)
    );
  }

  async filterTicketData(
    players: any[],
    accessLevel: AccessLevel
  ): Promise<any[]> {
    // Use filterGameData with a placeholder action
    return Promise.resolve(
      this.accessControl.filterGameData(players, "view_game", accessLevel)
    );
  }

  // Security Monitoring
  async detectSuspiciousActivity(gameId: number): Promise<string[]> {
    // Simplified implementation
    return [];
  }

  async logAccessAttempt(
    request: AccessRequest,
    result: AccessResult
  ): Promise<void> {
    console.log("Access attempt:", { request, result });
  }

  // Additional convenience methods

  async authenticateAndCreateSession(
    gameId: number,
    pin: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<{ session: Session; accessResult: AccessResult }> {
    // Create session
    const session = await this.createSession(gameId, ipAddress, userAgent);

    // Check access with PIN
    const accessResult = await this.checkAccess({
      gameId,
      action: "view_mrx_details",
      sessionId: session.id,
      sessionToken: session.token,
      pin,
      ipAddress,
    });

    return { session, accessResult };
  }

  async isAccessGranted(
    gameId: number,
    action: AccessAction,
    sessionId?: SessionID,
    sessionToken?: SessionToken,
    pin?: string
  ): Promise<boolean> {
    const result = await this.checkAccess({
      gameId,
      action,
      sessionId,
      sessionToken,
      pin,
    });

    return result.granted;
  }

  async getAccessLevel(
    gameId: number,
    action: AccessAction,
    sessionId?: SessionID,
    sessionToken?: SessionToken,
    pin?: string
  ): Promise<AccessLevel> {
    const result = await this.checkAccess({
      gameId,
      action,
      sessionId,
      sessionToken,
      pin,
    });

    return result.level;
  }

  // PIN-specific convenience methods
  async getRemainingAttempts(gameId: number): Promise<number> {
    return this.pinManager.getRemainingAttempts(gameId);
  }

  async isLocked(gameId: number): Promise<boolean> {
    return this.pinManager.isLocked(gameId);
  }

  async getTimeUntilUnlock(gameId: number): Promise<number> {
    return this.pinManager.getTimeUntilUnlock(gameId);
  }

  // Session-specific convenience methods
  async getActiveSessions(gameId: number): Promise<Session[]> {
    return this.sessionManager.getActiveSessions(gameId);
  }

  async getSession(sessionId: SessionID): Promise<Session | null> {
    return this.sessionManager.getSession(sessionId);
  }

  async getTimeUntilExpiry(sessionId: SessionID): Promise<number> {
    const session = await this.sessionManager.getSession(sessionId);
    if (!session) return -1;

    const expires = new Date(session.expiresAt).getTime();
    const now = new Date().getTime();
    const remainingMs = expires - now;

    return Math.max(0, Math.ceil(remainingMs / (1000 * 60)));
  }

  async cleanupExpiredSessions(): Promise<void> {
    return this.sessionManager.cleanupExpiredSessions();
  }

  // Security utilities
  generateSecurePIN(): PIN {
    return this.pinManager.generateRandomPIN();
  }

  isValidPIN(pin: string): boolean {
    return this.pinManager.isValidPIN(pin);
  }

  isWeakPIN(pin: string): boolean {
    // Simplified implementation
    const commonPatterns = ["1234", "4321", "0000", "1111"];
    return commonPatterns.includes(pin);
  }
}

export function createSecurityService(): SecurityService {
  return new SecurityServiceImpl();
}
