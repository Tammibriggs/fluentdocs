// filepath: src/components/diff/index.ts
export { default as DiffEditorLayout } from "./DiffEditorLayout";
export { default as FileNavigationPanel } from "./FileNavigationPanel";
export { default as DiffTopToolbar } from "./DiffTopToolbar";
export { default as UnifiedDiffEditor } from "./UnifiedDiffEditor";
export { default as DiffBottomActions } from "./DiffBottomActions";
export { default as TiptapEditor } from "./TiptapEditor";
export { default as StatusBadge } from "./StatusBadge";
export { default as PreviewModal } from "./PreviewModal";
export { default as ConfirmDialog } from "./ConfirmDialog";

export type {
  DiffBlock,
  DocChangeData,
  DiffEditorContextType,
  DocChangeStatus,
} from "./types";
