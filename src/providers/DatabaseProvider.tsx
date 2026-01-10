import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import database from "../services/database";

interface DatabaseContextType {
  database: typeof database;
  isInitialized: boolean;
  error: string | null;
}

const DatabaseContext = createContext<DatabaseContextType | undefined>(
  undefined
);

export function DatabaseProvider({ children }: { children: ReactNode }) {
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initializeDatabase = async () => {
      try {
        setError(null);
        await database.init();
        setIsInitialized(true);
        console.log("✅ Database initialized successfully");
      } catch (err) {
        console.error("❌ Database initialization failed:", err);
        setError(
          err instanceof Error ? err.message : "Failed to initialize database"
        );
      }
    };

    initializeDatabase();
  }, []);

  const value: DatabaseContextType = {
    database,
    isInitialized,
    error,
  };

  return (
    <DatabaseContext.Provider value={value}>
      {children}
    </DatabaseContext.Provider>
  );
}

export function useDatabase() {
  const context = useContext(DatabaseContext);
  if (context === undefined) {
    throw new Error("useDatabase must be used within a DatabaseProvider");
  }
  return context;
}
