// filepath: src/components/diff/types.ts

export type DocChangeStatus =
  | "pending"
  | "edited"
  | "reviewed"
  | "ready"
  | "applied";

export interface DiffBlock {
  id: string;
  type: "addition" | "deletion" | "modification";
  originalText: string;
  suggestedText: string;
  startLine: number;
  endLine: number;
  isResolved: boolean;
}

export interface DocChangeData {
  id: string;
  docPath: string;
  originalDoc: string;
  suggestedDoc: string;
  finalDoc?: string;
  diffSummary: string;
  status: DocChangeStatus;
  diffBlocks?: DiffBlock[];
}

export interface DiffEditorContextType {
  docChanges: DocChangeData[];
  currentDocId: string;
  setCurrentDocId: (id: string) => void;
  updateDocChange: (id: string, data: Partial<DocChangeData>) => void;
  getDocChange: (id: string) => DocChangeData | undefined;
}
