export type SessionToken = string;
export type SessionID = string;

export type Session = {
  id: SessionID;
  gameId: number;
  token: SessionToken;
  createdAt: string;
  expiresAt: string;
  lastAccessed: string;
  ipAddress?: string;
  userAgent?: string;
  isActive: boolean;
};

export type SessionManager = {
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
  invalidateAllSessions: (gameId: number) => Promise<void>;
  getSession: (sessionId: SessionID) => Promise<Session | null>;
  getActiveSessions: (gameId: number) => Promise<Session[]>;
  cleanupExpiredSessions: () => Promise<void>;
  isSessionValid: (session: Session) => boolean;
  generateSessionToken: () => SessionToken;
  generateSessionID: () => SessionID;
};

class SessionManagerImpl implements SessionManager {
  private readonly SESSION_DURATION_MINUTES = 5;
  private readonly TOKEN_LENGTH = 32;
  private readonly SESSION_ID_LENGTH = 16;

  // In-memory storage for demo purposes
  // In production, this would be stored in Redis or database
  private sessionStore: Map<SessionID, Session> = new Map();
  private gameSessions: Map<number, Set<SessionID>> = new Map();

  async createSession(
    gameId: number,
    ipAddress?: string,
    userAgent?: string
  ): Promise<Session> {
    const sessionId = this.generateSessionID();
    const token = this.generateSessionToken();
    const now = new Date();
    const expiresAt = new Date(
      now.getTime() + this.SESSION_DURATION_MINUTES * 60 * 1000
    );

    const session: Session = {
      id: sessionId,
      gameId,
      token,
      createdAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      lastAccessed: now.toISOString(),
      ipAddress,
      userAgent,
      isActive: true,
    };

    // Store session
    this.sessionStore.set(sessionId, session);

    // Track sessions by game
    if (!this.gameSessions.has(gameId)) {
      this.gameSessions.set(gameId, new Set());
    }
    this.gameSessions.get(gameId)!.add(sessionId);

    console.log(
      `Created session ${sessionId} for game ${gameId}, expires at ${expiresAt.toISOString()}`
    );
    return session;
  }

  async validateSession(
    sessionId: SessionID,
    token: SessionToken
  ): Promise<boolean> {
    const session = this.sessionStore.get(sessionId);

    if (!session) {
      console.warn(`Session ${sessionId} not found`);
      return false;
    }

    // Check if session is active
    if (!session.isActive) {
      console.warn(`Session ${sessionId} is inactive`);
      return false;
    }

    // Check if session has expired
    if (!this.isSessionValid(session)) {
      console.warn(`Session ${sessionId} has expired`);
      await this.invalidateSession(sessionId);
      return false;
    }

    // Check token match
    if (session.token !== token) {
      console.warn(`Invalid token for session ${sessionId}`);
      return false;
    }

    // Update last accessed time
    session.lastAccessed = new Date().toISOString();
    this.sessionStore.set(sessionId, session);

    console.log(`Validated session ${sessionId} for game ${session.gameId}`);
    return true;
  }

  async refreshSession(sessionId: SessionID): Promise<boolean> {
    const session = this.sessionStore.get(sessionId);

    if (!session || !session.isActive) {
      return false;
    }

    // Extend expiration
    const now = new Date();
    const newExpiresAt = new Date(
      now.getTime() + this.SESSION_DURATION_MINUTES * 60 * 1000
    );

    session.expiresAt = newExpiresAt.toISOString();
    session.lastAccessed = now.toISOString();

    this.sessionStore.set(sessionId, session);

    console.log(
      `Refreshed session ${sessionId}, new expiry: ${newExpiresAt.toISOString()}`
    );
    return true;
  }

  async invalidateSession(sessionId: SessionID): Promise<void> {
    const session = this.sessionStore.get(sessionId);

    if (session) {
      session.isActive = false;
      this.sessionStore.set(sessionId, session);

      // Remove from game sessions tracking
      const gameSessionSet = this.gameSessions.get(session.gameId);
      if (gameSessionSet) {
        gameSessionSet.delete(sessionId);
      }

      console.log(`Invalidated session ${sessionId}`);
    }
  }

  async invalidateAllSessions(gameId: number): Promise<void> {
    const sessionIds = this.gameSessions.get(gameId);

    if (sessionIds) {
      for (const sessionId of sessionIds) {
        const session = this.sessionStore.get(sessionId);
        if (session) {
          session.isActive = false;
          this.sessionStore.set(sessionId, session);
        }
      }

      // Clear the game session set
      this.gameSessions.set(gameId, new Set());

      console.log(`Invalidated all sessions for game ${gameId}`);
    }
  }

  async getSession(sessionId: SessionID): Promise<Session | null> {
    const session = this.sessionStore.get(sessionId);

    if (!session || !session.isActive || !this.isSessionValid(session)) {
      return null;
    }

    return session;
  }

  async getActiveSessions(gameId: number): Promise<Session[]> {
    const sessionIds = this.gameSessions.get(gameId) || new Set();
    const activeSessions: Session[] = [];

    for (const sessionId of sessionIds) {
      const session = this.sessionStore.get(sessionId);
      if (session && session.isActive && this.isSessionValid(session)) {
        activeSessions.push(session);
      }
    }

    return activeSessions;
  }

  async cleanupExpiredSessions(): Promise<void> {
    const now = new Date();
    const expiredSessions: SessionID[] = [];

    for (const [sessionId, session] of this.sessionStore) {
      if (!this.isSessionValid(session)) {
        expiredSessions.push(sessionId);
      }
    }

    for (const sessionId of expiredSessions) {
      await this.invalidateSession(sessionId);
    }

    if (expiredSessions.length > 0) {
      console.log(`Cleaned up ${expiredSessions.length} expired sessions`);
    }
  }

  isSessionValid(session: Session): boolean {
    const now = new Date();
    const expiresAt = new Date(session.expiresAt);
    return now < expiresAt;
  }

  generateSessionToken(): SessionToken {
    const chars =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let token = "";

    for (let i = 0; i < this.TOKEN_LENGTH; i++) {
      token += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    return token;
  }

  generateSessionID(): SessionID {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let id = "";

    for (let i = 0; i < this.SESSION_ID_LENGTH; i++) {
      id += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    return id;
  }

  // Additional helper methods

  async getSessionCount(gameId: number): Promise<number> {
    const sessions = await this.getActiveSessions(gameId);
    return sessions.length;
  }

  async getSessionAge(sessionId: SessionID): Promise<number> {
    const session = this.sessionStore.get(sessionId);

    if (!session) {
      return -1;
    }

    const created = new Date(session.createdAt).getTime();
    const now = new Date().getTime();
    return Math.floor((now - created) / (1000 * 60)); // Age in minutes
  }

  async getTimeUntilExpiry(sessionId: SessionID): Promise<number> {
    const session = this.sessionStore.get(sessionId);

    if (!session) {
      return -1;
    }

    const expires = new Date(session.expiresAt).getTime();
    const now = new Date().getTime();
    const remainingMs = expires - now;

    return Math.max(0, Math.ceil(remainingMs / (1000 * 60))); // Minutes until expiry
  }

  async hasActiveSession(gameId: number): Promise<boolean> {
    const sessions = await this.getActiveSessions(gameId);
    return sessions.length > 0;
  }

  // Security utilities

  async isSessionFromSameIP(
    sessionId: SessionID,
    ipAddress: string
  ): Promise<boolean> {
    const session = this.sessionStore.get(sessionId);

    if (!session || !session.ipAddress) {
      return true; // Allow if no IP was stored
    }

    return session.ipAddress === ipAddress;
  }

  async getSessionsByIP(ipAddress: string): Promise<Session[]> {
    const sessions: Session[] = [];

    for (const session of this.sessionStore.values()) {
      if (
        session.ipAddress === ipAddress &&
        session.isActive &&
        this.isSessionValid(session)
      ) {
        sessions.push(session);
      }
    }

    return sessions;
  }

  // Cleanup method to prevent memory leaks
  async startCleanupTimer(): Promise<void> {
    // Run cleanup every minute
    setInterval(async () => {
      await this.cleanupExpiredSessions();
    }, 60 * 1000);
  }
}

export function createSessionManager(): SessionManager {
  const manager = new SessionManagerImpl();

  // Start automatic cleanup
  manager.startCleanupTimer().catch(console.error);

  return manager;
}
