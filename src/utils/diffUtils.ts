import { diffWords } from "diff";

export interface DiffPart {
  type: "added" | "removed" | "unchanged";
  value: string;
}

/**
 * Computes the diff between two strings and returns diff parts
 */
export const computeDiff = (
  originalDoc: string,
  suggestedDoc: string
): DiffPart[] => {
  if (!originalDoc) {
    return [{ type: "added", value: suggestedDoc }];
  }
  if (!suggestedDoc) {
    return [{ type: "removed", value: originalDoc }];
  }

  if (originalDoc === suggestedDoc) {
    return [{ type: "unchanged", value: suggestedDoc }];
  }

  const diffs = diffWords(originalDoc, suggestedDoc);
  return diffs.map((part) => ({
    type: part.added ? "added" : part.removed ? "removed" : "unchanged",
    value: part.value,
  }));
};
