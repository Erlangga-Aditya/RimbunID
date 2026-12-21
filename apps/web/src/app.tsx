import { Route, Routes } from "react-router";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { PwaUpdateBanner } from "./components/PwaUpdateBanner";
import { Home } from "./pages/Home";
import { History } from "./pages/History";
import { NotFound } from "./pages/NotFound";
import { Preview } from "./pages/Preview";
import { Result } from "./pages/Result";
import { Settings } from "./pages/Settings";

export function App() {
  return (
    <ErrorBoundary>
      <PwaUpdateBanner />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/home" element={<Home />} />
        <Route path="/preview" element={<Preview />} />
        <Route path="/result/:hash" element={<Result />} />
        <Route path="/history" element={<History />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </ErrorBoundary>
  );
}
