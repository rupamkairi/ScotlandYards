import { createContext, ReactNode, useContext } from "react";
import { db, isDevDatabase, resetDevelopmentDatabase } from "../db/config";

interface DatabaseContextType {
  db: typeof db;
  isDevelopment: boolean;
  resetDatabase: () => Promise<void>;
}

const DatabaseContext = createContext<DatabaseContextType | undefined>(
  undefined
);

export function DatabaseProvider({ children }: { children: ReactNode }) {
  const resetDatabase = async () => {
    await resetDevelopmentDatabase();
  };

  const value: DatabaseContextType = {
    db,
    isDevelopment: isDevDatabase(),
    resetDatabase,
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
