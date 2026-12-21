import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { App } from "./app";
import { BootScreen } from "./boot-screen";
import { ApiError } from "./api/client";
import "./styles.css";

/**
 * QueryClient global: retry hanya untuk kegagalan jaringan; kegagalan
 * bermakna (envelope API) tidak diulang sia-sia.
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => !(error instanceof ApiError) && failureCount < 2,
      staleTime: 30_000,
    },
  },
});

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Element root tidak ditemukan.");
}

createRoot(rootElement).render(
  <StrictMode>
    <BootScreen />
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);