// filepath: src/hooks/useDiffEditor.ts
import { useState, useCallback } from "react";
import { DocChangeData } from "@/components/diff/types";

interface UseDiffEditorReturn {
  docChanges: DocChangeData[];
  currentDocId: string;
  setCurrentDocId: (id: string) => void;
  updateDocChange: (id: string, data: Partial<DocChangeData>) => void;
  getDocChange: (id: string) => DocChangeData | undefined;
  getReadyCount: () => number;
  getAllReady: () => DocChangeData[];
}

export const useDiffEditor = (
  initialDocChanges: DocChangeData[]
): UseDiffEditorReturn => {
  const [docChanges, setDocChanges] =
    useState<DocChangeData[]>(initialDocChanges);
  const [currentDocId, setCurrentDocId] = useState(
    initialDocChanges[0]?.id || ""
  );

  const updateDocChange = useCallback(
    (id: string, data: Partial<DocChangeData>) => {
      setDocChanges((prev) =>
        prev.map((doc) => (doc.id === id ? { ...doc, ...data } : doc))
      );
    },
    []
  );

  const getDocChange = useCallback(
    (id: string) => docChanges.find((doc) => doc.id === id),
    [docChanges]
  );

  const getReadyCount = useCallback(
    () => docChanges.filter((doc) => doc.status === "ready").length,
    [docChanges]
  );

  const getAllReady = useCallback(
    () => docChanges.filter((doc) => doc.status === "ready"),
    [docChanges]
  );

  return {
    docChanges,
    currentDocId,
    setCurrentDocId,
    updateDocChange,
    getDocChange,
    getReadyCount,
    getAllReady,
  };
};
