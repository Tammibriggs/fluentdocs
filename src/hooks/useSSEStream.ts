import { useEffect, useRef, useCallback } from "react";

export interface SSEProgress {
  step: string;
  status: "pending" | "processing" | "skipped" | "completed" | "failed";
  message: string;
  timestamp: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  details: {
    codeChanges: {
      added: string[];
      modified: string[];
      deleted: string[];
    };
    potentiallyOutdatedDocs: string[];
    outdatedDocs: string[];
    pullRequestUrl?: string;
  };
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
  const onNewChangeEventRef = useRef(onNewChangeEvent);
  const onErrorRef = useRef(onError);

  // keep refs up to date without re-running effect
  useEffect(() => {
    onNewChangeEventRef.current = onNewChangeEvent;
    onErrorRef.current = onError;
  }, [onNewChangeEvent, onError]);

  const agentUrl =
    options.agentUrl ||
    process.env.NEXT_PUBLIC_AGENT_URL ||
    "http://localhost:3001";

  useEffect(() => {
    if (!workspaceId) return;

    const streamUrl = `${agentUrl}/events/workspace/${workspaceId}`;

    console.log("[WorkspaceStream] Connecting to:", streamUrl);

    try {
      eventSourceRef.current = new EventSource(streamUrl);
      isConnectedRef.current = true;

      eventSourceRef.current.onopen = () => {
        console.log("[WorkspaceStream] Connected");
      };

      eventSourceRef.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          onNewChangeEventRef.current(data);
        } catch (err) {
          console.error("[WorkspaceStream] Parse error:", err);
        }
      };

      eventSourceRef.current.onerror = (error) => {
        console.error("[WorkspaceStream] Error:", error);
        isConnectedRef.current = false;
        onErrorRef.current?.(new Error("Workspace stream connection error"));
      };
    } catch (err) {
      console.error("[WorkspaceStream] Setup error:", err);
      if (onErrorRef.current && err instanceof Error) {
        onErrorRef.current(err);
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
  }, [workspaceId, agentUrl]);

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

  const agentUrl =
    options.agentUrl ||
    process.env.NEXT_PUBLIC_AGENT_URL ||
    "http://localhost:3001";

  useEffect(() => {
    if (!changeEventId) return;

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
      if (onErrorRef.current && err instanceof Error) {
        onErrorRef.current(err);
      }
    }

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
        isConnectedRef.current = false;
      }
    };
  }, [changeEventId, agentUrl]);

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
