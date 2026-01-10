// Web-specific database implementation using localStorage fallback
// This is used when expo-sqlite web support is not available

export interface Database {
  execute(sql: string, params?: any[]): Promise<any[]>;
  transaction(callback: (tx: any) => void): Promise<void>;
  close(): Promise<void>;
}

export class WebDatabase implements Database {
  private dbName: string;
  private storage: Map<string, any> = new Map();

  constructor(dbName: string) {
    this.dbName = dbName;
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const data = localStorage.getItem(this.dbName);
      if (data) {
        const parsed = JSON.parse(data);
        this.storage = new Map(Object.entries(parsed));
      }
    } catch (error) {
      console.warn("Failed to load database from localStorage:", error);
    }
  }

  private saveToStorage(): void {
    try {
      const data = Object.fromEntries(this.storage);
      localStorage.setItem(this.dbName, JSON.stringify(data));
    } catch (error) {
      console.warn("Failed to save database to localStorage:", error);
    }
  }

  async execute(sql: string, params?: any[]): Promise<any[]> {
    // Simple mock implementation for web
    console.log("Web DB Execute:", sql, params);

    // For SELECT queries, return mock data
    if (sql.trim().toUpperCase().startsWith("SELECT")) {
      return [];
    }

    // For INSERT/UPDATE/DELETE queries, return mock result
    return [{ insertId: Date.now(), rowsAffected: 1, rows: [] }];
  }

  async transaction(callback: (tx: any) => void): Promise<void> {
    // Mock transaction for web
    console.log("Web DB Transaction");
    callback({
      execute: this.execute.bind(this),
    });
    this.saveToStorage();
  }

  async close(): Promise<void> {
    this.saveToStorage();
    console.log("Web DB Closed");
  }
}

export function createWebDatabase(dbName: string): Database {
  return new WebDatabase(dbName);
}
