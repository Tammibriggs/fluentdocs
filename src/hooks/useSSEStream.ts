import { useEffect, useRef, useCallback } from "react";

export interface SSEProgress {
  step: string;
  status: "pending" | "processing" | "skipped" | "completed" | "failed";
  message: string;
  timestamp: string;
  details: Record<string, any>;
}

export interface WorkspaceNotification {
  snapshot: boolean;
  payload: {
    type: string;
    workspace_id: string;
    data: {
      changeEventId: string;
      status: string;
      type: string;
    };
    timestamp: string;
  };
}

export interface UseSSEOptions {
  agentUrl?: string;
}

/**
 * Hook to manage workspace-level SSE stream
 * Listens for new change events in a workspace
 */
export function useWorkspaceStream(
  workspaceId: string | null,
  onNewChangeEvent: (notification: WorkspaceNotification) => void,
  onError?: (error: Error) => void,
  options: UseSSEOptions = {}
) {
  const eventSourceRef = useRef<EventSource | null>(null);
  const isConnectedRef = useRef(false);

  useEffect(() => {
    if (!workspaceId) return;

    const agentUrl =
      options.agentUrl ||
      process.env.NEXT_PUBLIC_AGENT_URL ||
      "http://localhost:3001";
    const streamUrl = `${agentUrl}/events/workspace/${workspaceId}`;

    console.log("[WorkspaceStream] Connecting to:", streamUrl);

    try {
      eventSourceRef.current = new EventSource(streamUrl);
      isConnectedRef.current = true;

      eventSourceRef.current.onopen = () => {
        console.log("[WorkspaceStream] Connected");
      };

      eventSourceRef.current.onmessage = (event) => {
        console.log(event);
        try {
          const data = JSON.parse(event.data);
          console.log("[WorkspaceStream] Received:", data);
          onNewChangeEvent(data);
        } catch (err) {
          console.error("[WorkspaceStream] Parse error:", err);
        }
      };

      eventSourceRef.current.onerror = (error) => {
        console.error("[WorkspaceStream] Error:", error);
        isConnectedRef.current = false;
        if (onError) {
          onError(new Error("Workspace stream connection error"));
        }
        // Browser will auto-reconnect
      };
    } catch (err) {
      console.error("[WorkspaceStream] Setup error:", err);
      if (onError && err instanceof Error) {
        onError(err);
      }
    }

    return () => {
      if (eventSourceRef.current) {
        console.log("[WorkspaceStream] Disconnecting");
        eventSourceRef.current.close();
        eventSourceRef.current = null;
        isConnectedRef.current = false;
      }
    };
  }, [workspaceId, onNewChangeEvent, onError, options]);

  return {
    isConnected: isConnectedRef.current,
    disconnect: useCallback(() => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
        isConnectedRef.current = false;
      }
    }, []),
  };
}

/**
 * Hook to manage change event progress SSE stream
 * Listens for real-time progress updates of a specific change event
 */
export function useChangeEventStream(
  changeEventId: string | null,
  onProgress: (progress: SSEProgress) => void,
  onError?: (error: Error) => void,
  options: UseSSEOptions = {}
) {
  const eventSourceRef = useRef<EventSource | null>(null);
  const isConnectedRef = useRef(false);
  const onProgressRef = useRef(onProgress);
  const onErrorRef = useRef(onError);

  // keep refs up to date without re-running effect
  useEffect(() => {
    onProgressRef.current = onProgress;
    onErrorRef.current = onError;
  }, [onProgress, onError]);

  useEffect(() => {
    if (!changeEventId) return;

    const agentUrl =
      options.agentUrl ||
      process.env.NEXT_PUBLIC_AGENT_URL ||
      "http://localhost:3001";
    const streamUrl = `${agentUrl}/events/changeevent/${changeEventId}`;

    try {
      eventSourceRef.current = new EventSource(streamUrl);
      isConnectedRef.current = true;

      eventSourceRef.current.onopen = () => {
        console.log("[ChangeEventStream] Connected");
      };

      eventSourceRef.current.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          const payload = message.payload || message;
          // call latest handler from ref
          onProgressRef.current?.(payload);
        } catch (err) {
          console.error("[ChangeEventStream] Parse error:", err);
        }
      };

      eventSourceRef.current.onerror = (error) => {
        isConnectedRef.current = false;
        // Brower will auto-reconnect
        onErrorRef.current?.(new Error("Change event stream connection error"));
      };
    } catch (err) {
      if (onError && err instanceof Error) {
        onError(err);
      }
    }

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
        isConnectedRef.current = false;
      }
    };
  }, [changeEventId, options]);

  return {
    isConnected: isConnectedRef.current,
    disconnect: useCallback(() => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
        isConnectedRef.current = false;
      }
    }, []),
  };
}
