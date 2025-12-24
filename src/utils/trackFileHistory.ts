/**
 * Tracks file history across commits to determine final state
 * Handles cases where files are added/modified/removed across multiple commits
 *
 * @param commitsInfo Array of commit information with file changes
 * @returns Object containing final state of files (added, modified, removed)
 */
export interface CommitInfo {
  sha: string;
  message: string;
  added: string[];
  modified: string[];
  removed: string[];
}

export interface FileChangesSummary {
  filesAdded: string[];
  filesModified: string[];
  filesRemoved: string[];
}

export function trackFileHistory(
  commitsInfo: CommitInfo[]
): FileChangesSummary {
  const fileStates = new Map<
    string,
    {
      initialAction: "added" | "modified" | "removed";
      wasRemoved: boolean;
    }
  >();

  // Process commits in order to track file history
  for (const commit of commitsInfo) {
    for (const file of commit.added) {
      if (!fileStates.has(file)) {
        fileStates.set(file, {
          initialAction: "added",
          wasRemoved: false,
        });
      } else {
        // File is being added back after being removed
        const state = fileStates.get(file)!;
        state.wasRemoved = false;
      }
    }

    for (const file of commit.modified) {
      if (!fileStates.has(file)) {
        fileStates.set(file, {
          initialAction: "modified",
          wasRemoved: false,
        });
      }
    }

    for (const file of commit.removed) {
      const state = fileStates.get(file);
      if (state) {
        state.wasRemoved = true;
      } else {
        // File was removed without being added/modified in this push
        fileStates.set(file, {
          initialAction: "removed",
          wasRemoved: true,
        });
      }
    }
  }

  // Determine final state of each file
  const filesAdded: string[] = [];
  const filesModified: string[] = [];
  const filesRemoved: string[] = [];

  for (const [file, state] of fileStates) {
    // Skip files that were added then removed
    if (state.initialAction === "added" && state.wasRemoved) {
      continue;
    }

    if (state.wasRemoved) {
      filesRemoved.push(file);
    } else if (state.initialAction === "added") {
      filesAdded.push(file);
    } else {
      filesModified.push(file);
    }
  }

  return {
    filesAdded,
    filesModified,
    filesRemoved,
  };
}
