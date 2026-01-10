import { Move, Player } from "../../types";
import { PINManager } from "./pinManager";
import { Session, SessionManager } from "./sessionManager";

export type AccessLevel = "public" | "detective" | "mrx" | "admin";

export type AccessRequest = {
  gameId: number;
  action: AccessAction;
  sessionId?: string;
  sessionToken?: string;
  pin?: string;
  ipAddress?: string;
};

export type AccessAction =
  | "view_game"
  | "view_mrx_details"
  | "create_mrx_move"
  | "view_revelations"
  | "review_game"
  | "manage_game"
  | "view_all_moves";

export type AccessResult = {
  granted: boolean;
  level: AccessLevel;
  requiresPIN: boolean;
  requiresSession: boolean;
  reason?: string;
  session?: Session;
};

export type AccessControl = {
  checkAccess: (request: AccessRequest) => Promise<AccessResult>;
  requirePIN: (request: AccessRequest) => Promise<boolean>;
  requireSession: (request: AccessRequest) => Promise<boolean>;
  grantAccess: (request: AccessRequest, pin?: string) => Promise<AccessResult>;
  revokeAccess: (sessionId: string) => Promise<void>;
  getPlayerAccessLevel: (player: Player) => AccessLevel;
  canAccessGameData: (action: AccessAction, level: AccessLevel) => boolean;
  filterGameData: <T>(data: T, action: AccessAction, level: AccessLevel) => T;
};

class AccessControlImpl implements AccessControl {
  constructor(
    private pinManager: PINManager,
    private sessionManager: SessionManager
  ) {}

  async checkAccess(request: AccessRequest): Promise<AccessResult> {
    const { action, sessionId, sessionToken, pin, gameId } = request;

    // Define access requirements for each action
    const requirements = this.getActionRequirements(action);

    // Check if session is required and valid
    let session: Session | null = null;
    if (requirements.requiresSession && sessionId && sessionToken) {
      const isValidSession = await this.sessionManager.validateSession(
        sessionId,
        sessionToken
      );
      if (!isValidSession) {
        return {
          granted: false,
          level: "public",
          requiresPIN: requirements.requiresPIN,
          requiresSession: true,
          reason: "Invalid or expired session",
        };
      }
      session = await this.sessionManager.getSession(sessionId);
    }

    // Check if PIN is required and valid
    if (requirements.requiresPIN && pin) {
      const isValidPIN = await this.pinManager.validatePIN(gameId, pin);
      if (!isValidPIN) {
        return {
          granted: false,
          level: "public",
          requiresPIN: true,
          requiresSession: requirements.requiresSession,
          reason: "Invalid PIN",
        };
      }
    }

    // Determine access level
    let accessLevel: AccessLevel = "public";

    if (session) {
      // Session-based access (detective level)
      accessLevel = "detective";

      // If PIN was provided and valid, elevate to Mr X level
      if (requirements.requiresPIN && pin) {
        const isValidPIN = await this.pinManager.validatePIN(gameId, pin);
        if (isValidPIN) {
          accessLevel = "mrx";
        }
      }
    } else if (requirements.requiresPIN && pin) {
      // PIN-only access (Mr X level)
      const isValidPIN = await this.pinManager.validatePIN(gameId, pin);
      if (isValidPIN) {
        accessLevel = "mrx";
      }
    }

    // Check if the access level can perform the requested action
    const canPerform = this.canAccessGameData(action, accessLevel);

    if (!canPerform) {
      return {
        granted: false,
        level: accessLevel,
        requiresPIN: requirements.requiresPIN,
        requiresSession: requirements.requiresSession,
        reason: `Access level '${accessLevel}' cannot perform action '${action}'`,
      };
    }

    return {
      granted: true,
      level: accessLevel,
      requiresPIN: requirements.requiresPIN,
      requiresSession: requirements.requiresSession,
      session: session || undefined,
    };
  }

  async requirePIN(request: AccessRequest): Promise<boolean> {
    const requirements = this.getActionRequirements(request.action);
    return requirements.requiresPIN;
  }

  async requireSession(request: AccessRequest): Promise<boolean> {
    const requirements = this.getActionRequirements(request.action);
    return requirements.requiresSession;
  }

  async grantAccess(
    request: AccessRequest,
    pin?: string
  ): Promise<AccessResult> {
    // If no session exists, create one
    if (!request.sessionId) {
      const session = await this.sessionManager.createSession(
        request.gameId,
        request.ipAddress
      );
      request.sessionId = session.id;
      request.sessionToken = session.token;
    }

    return this.checkAccess({ ...request, pin });
  }

  async revokeAccess(sessionId: string): Promise<void> {
    await this.sessionManager.invalidateSession(sessionId);
  }

  getPlayerAccessLevel(player: Player): AccessLevel {
    switch (player.role) {
      case "mrx":
        return "mrx";
      case "detective":
        return player.isBobby ? "admin" : "detective";
      default:
        return "public";
    }
  }

  canAccessGameData(action: AccessAction, level: AccessLevel): boolean {
    const accessMatrix: Record<AccessAction, Record<AccessLevel, boolean>> = {
      view_game: {
        public: true,
        detective: true,
        mrx: true,
        admin: true,
      },
      view_mrx_details: {
        public: false,
        detective: false,
        mrx: true,
        admin: true,
      },
      create_mrx_move: {
        public: false,
        detective: false,
        mrx: true,
        admin: true,
      },
      view_revelations: {
        public: false,
        detective: true,
        mrx: true,
        admin: true,
      },
      review_game: {
        public: false,
        detective: false,
        mrx: true,
        admin: true,
      },
      manage_game: {
        public: false,
        detective: false,
        mrx: true,
        admin: true,
      },
      view_all_moves: {
        public: false,
        detective: false,
        mrx: true,
        admin: true,
      },
    };

    return accessMatrix[action][level];
  }

  filterGameData<T>(data: T, action: AccessAction, level: AccessLevel): T {
    // This is a simplified version - in practice, you'd need to handle different data types
    // and filter sensitive information based on access level

    if (level === "mrx" || level === "admin") {
      return data; // Full access
    }

    // For detective level, filter out sensitive information
    if (level === "detective") {
      return this.filterForDetectives(data, action);
    }

    // For public level, minimal information
    return this.filterForPublic(data, action);
  }

  // Private helper methods

  private getActionRequirements(action: AccessAction): {
    requiresPIN: boolean;
    requiresSession: boolean;
  } {
    const requirements: Record<
      AccessAction,
      { requiresPIN: boolean; requiresSession: boolean }
    > = {
      view_game: { requiresPIN: false, requiresSession: false },
      view_mrx_details: { requiresPIN: true, requiresSession: true },
      create_mrx_move: { requiresPIN: true, requiresSession: true },
      view_revelations: { requiresPIN: false, requiresSession: true },
      review_game: { requiresPIN: true, requiresSession: true },
      manage_game: { requiresPIN: true, requiresSession: true },
      view_all_moves: { requiresPIN: true, requiresSession: true },
    };

    return requirements[action];
  }

  private filterForDetectives<T>(data: T, action: AccessAction): T {
    // In a real implementation, this would filter out Mr X's current location
    // and other sensitive information
    return data;
  }

  private filterForPublic<T>(data: T, action: AccessAction): T {
    // In a real implementation, this would show minimal game information
    return data;
  }

  // Specialized filtering methods

  filterPlayerData(players: Player[], accessLevel: AccessLevel): Player[] {
    if (accessLevel === "mrx" || accessLevel === "admin") {
      return players; // Full access to all player data
    }

    // For detectives, hide Mr X's current station
    return players.map((player) => {
      if (player.role === "mrx") {
        return {
          ...player,
          currentStation: null, // Hide Mr X location
          taxiTickets: 0,
          busTickets: 0,
          undergroundTickets: 0,
          blackTickets: 0,
          doubleTickets: 0,
        };
      }
      return player;
    });
  }

  filterMoveData(
    moves: Move[],
    accessLevel: AccessLevel,
    currentRound: number
  ): Move[] {
    if (accessLevel === "mrx" || accessLevel === "admin") {
      return moves; // Full access to all moves
    }

    // For detectives, only show revealed Mr X moves and all detective moves
    return moves.filter((move) => {
      // Always show detective moves - need to get player role from player data
      // This is simplified - in practice you'd need to join with player data
      if (move.ticketType !== "black") {
        // Simplified check
        return true;
      }

      // Only show Mr X moves that are revealed
      return move.isRevealed;
    });
  }

  filterTicketData(players: Player[], accessLevel: AccessLevel): Player[] {
    if (accessLevel === "mrx" || accessLevel === "admin") {
      return players; // Full access to ticket information
    }

    // For detectives, only show their own tickets and ticket counts (not destinations)
    return players.map((player) => ({
      ...player,
      // Show ticket counts but not specific usage details
      taxiTickets: player.role === "detective" ? player.taxiTickets : 0,
      busTickets: player.role === "detective" ? player.busTickets : 0,
      undergroundTickets:
        player.role === "detective" ? player.undergroundTickets : 0,
      blackTickets: player.role === "detective" ? player.blackTickets : 0,
      doubleTickets: player.role === "detective" ? player.doubleTickets : 0,
    }));
  }

  // Access logging for security auditing

  async logAccessAttempt(
    request: AccessRequest,
    result: AccessResult
  ): Promise<void> {
    const logEntry = {
      timestamp: new Date().toISOString(),
      gameId: request.gameId,
      action: request.action,
      sessionId: request.sessionId,
      granted: result.granted,
      level: result.level,
      ipAddress: request.ipAddress,
      reason: result.reason,
    };

    console.log("Access attempt:", logEntry);

    // In production, this would be stored in an audit log
    // await database.logAccessAttempt(logEntry);
  }

  // Security monitoring

  async detectSuspiciousActivity(gameId: number): Promise<string[]> {
    const suspicious: string[] = [];

    // Check for multiple failed PIN attempts
    // Note: getPINInfo method doesn't exist, this would need to be implemented
    // const pinInfo = await this.pinManager.getPINInfo(gameId);
    // if (pinInfo && pinInfo.isLocked) {
    //   suspicious.push("Multiple failed PIN attempts detected");
    // }

    // Check for multiple concurrent sessions
    const sessions = await this.sessionManager.getActiveSessions(gameId);
    if (sessions.length > 3) {
      suspicious.push("Unusual number of concurrent sessions");
    }

    // Check for rapid session creation
    const recentSessions = sessions.filter((session) => {
      const created = new Date(session.createdAt).getTime();
      const now = new Date().getTime();
      const fiveMinutesAgo = now - 5 * 60 * 1000;
      return created > fiveMinutesAgo;
    });

    if (recentSessions.length > 2) {
      suspicious.push("Rapid session creation detected");
    }

    return suspicious;
  }
}

export function createAccessControl(
  pinManager: PINManager,
  sessionManager: SessionManager
): AccessControl {
  return new AccessControlImpl(pinManager, sessionManager);
}
