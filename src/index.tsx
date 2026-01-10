import React from "react";
import App from "./App";
import DrizzleDatabaseTest from "./components/DrizzleDatabaseTest";

const MainApp: React.FC = () => {
  return <DrizzleDatabaseTest />;
};

const AppWrapper: React.FC = () => {
  return (
    <App>
      <MainApp />
    </App>
  );
};

export default AppWrapper;
