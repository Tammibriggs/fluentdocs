import { createContext, useContext, useRef, useCallback } from "react";

/**
 * Context to manage EventSource connections across the dashboard
 * Allows cleanup of all streams when navigating away
 */
interface SSEContextType {
  registerStream: (id: string, eventSource: EventSource) => void;
  unregisterStream: (id: string) => void;
  closeAllStreams: () => void;
}

const SSEContext = createContext<SSEContextType | null>(null);

export function SSEProvider({ children }: { children: React.ReactNode }) {
  const eventSourcesRef = useRef<Map<string, EventSource>>(new Map());

  const registerStream = useCallback((id: string, eventSource: EventSource) => {
    console.log(`[SSEProvider] Registering stream for ${id}`);
    eventSourcesRef.current.set(id, eventSource);
  }, []);

  const unregisterStream = useCallback((id: string) => {
    console.log(`[SSEProvider] Unregistering stream for ${id}`);
    eventSourcesRef.current.delete(id);
  }, []);

  const closeAllStreams = useCallback(() => {
    console.log(
      `[SSEProvider] Closing ${eventSourcesRef.current.size} streams`
    );
    eventSourcesRef.current.forEach((eventSource, id) => {
      try {
        console.log(`[SSEProvider] Closing stream for ${id}`);
        eventSource.close();
      } catch (err) {
        console.error(`[SSEProvider] Error closing stream for ${id}:`, err);
      }
    });
    eventSourcesRef.current.clear();
  }, []);

  return (
    <SSEContext.Provider
      value={{ registerStream, unregisterStream, closeAllStreams }}
    >
      {children}
    </SSEContext.Provider>
  );
}

export function useSSEContext() {
  const context = useContext(SSEContext);
  if (!context) {
    throw new Error("useSSEContext must be used within SSEProvider");
  }
  return context;
}
