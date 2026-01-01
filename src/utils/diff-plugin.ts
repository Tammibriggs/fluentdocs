import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { EditorView } from "@tiptap/pm/view";
import { EditorState } from "@tiptap/pm/state";

export const diffPluginKey = new PluginKey("diff");

export interface Change {
  id: string;
  type: "insert" | "delete";
  from: number;
  to: number;
  text: string;
  nodeType?: string;
}

type ChangeHandler = (changeId: string, type: "insert" | "delete") => void;

let onAcceptChange: ChangeHandler | null = null;
let onDiscardChange: ChangeHandler | null = null;

export const setChangeHandlers = (
  onAccept: ChangeHandler,
  onDiscard: ChangeHandler
) => {
  onAcceptChange = onAccept;
  onDiscardChange = onDiscard;
};

/**
 * Creates action buttons element for diff highlights
 */
const createActionButtons = (
  changeId: string,
  changeType: "insert" | "delete"
): HTMLElement => {
  const buttonGroup = document.createElement("div");
  buttonGroup.className = `diff-buttons diff-${changeType}-buttons`;
  buttonGroup.contentEditable = "false";
  buttonGroup.setAttribute("data-change-id", changeId);
  buttonGroup.setAttribute("data-change-type", changeType);

  // Accept button
  const acceptBtn = document.createElement("button");
  acceptBtn.className = "diff-action-btn diff-accept-btn";
  acceptBtn.textContent = "Accept";
  acceptBtn.contentEditable = "false";
  acceptBtn.type = "button";
  acceptBtn.setAttribute("data-action", "accept");
  acceptBtn.setAttribute("data-change-id", changeId);

  // Discard button
  const discardBtn = document.createElement("button");
  discardBtn.className = "diff-action-btn diff-discard-btn";
  discardBtn.textContent = "Discard";
  discardBtn.contentEditable = "false";
  discardBtn.type = "button";
  discardBtn.setAttribute("data-action", "discard");
  discardBtn.setAttribute("data-change-id", changeId);

  buttonGroup.appendChild(acceptBtn);
  buttonGroup.appendChild(discardBtn);

  return buttonGroup;
};

/**
 * Creates a DOM element for deleted text with action buttons
 */
const createDeletedTextWidget = (
  text: string,
  changeId: string,
  nodeType?: string
): HTMLElement => {
  const container = document.createElement("span");
  container.className = "diff-delete-container";
  container.contentEditable = "false";
  container.style.userSelect = "none";
  container.setAttribute("data-change-id", changeId);
  container.setAttribute("data-change-type", "delete");

  const span = document.createElement("span");
  span.className = `diff-delete ${
    nodeType ? `diff-delete-${nodeType}` : ""
  }`.trim();
  span.textContent = text;
  span.contentEditable = "false";
  span.style.userSelect = "none";

  const buttons = createActionButtons(changeId, "delete");

  container.appendChild(span);
  container.appendChild(buttons);

  // Position buttons on hover using fixed positioning
  container.addEventListener("mouseenter", () => {
    const rect = container.getBoundingClientRect();
    buttons.style.top = `${rect.top - 36}px`;
    buttons.style.left = `${rect.left}px`;
    buttons.style.display = "flex";
  });

  container.addEventListener("mouseleave", (e) => {
    const relatedTarget = e.relatedTarget as HTMLElement;
    // Don't hide if moving to buttons
    if (!buttons.contains(relatedTarget)) {
      buttons.style.display = "none";
    }
  });

  // Keep buttons visible when hovering on them
  buttons.addEventListener("mouseenter", () => {
    buttons.style.display = "flex";
  });

  buttons.addEventListener("mouseleave", (e) => {
    const relatedTarget = e.relatedTarget as HTMLElement;
    // Don't hide if moving back to container
    if (!container.contains(relatedTarget)) {
      buttons.style.display = "none";
    }
  });

  return container;
};

/**
 * Creates a wrapper widget for inserted text with action buttons
 */
const createInsertButtonWidget = (changeId: string): HTMLElement => {
  const container = document.createElement("span");
  container.className = "diff-insert-button-container";
  container.contentEditable = "false";
  container.style.position = "relative";
  container.style.display = "inline";
  container.setAttribute("data-change-id", changeId);

  const buttons = createActionButtons(changeId, "insert");
  container.appendChild(buttons);

  return container;
};

// Store hide timeouts for each change id
const hideTimeouts: Map<string, NodeJS.Timeout> = new Map();
const HIDE_DELAY = 150; // ms delay before hiding buttons

/**
 * Adds active class to all inserted text elements with the same changeId
 */
const highlightInsertedText = (view: EditorView, changeId: string) => {
  const insertedElements = view.dom.querySelectorAll(
    `.diff-insert[data-change-id="${changeId}"]`
  );

  insertedElements.forEach((el) => {
    el.classList.add("diff-insert-active");
  });
};

/**
 * Removes active class from all inserted text elements with the same changeId
 */
const unhighlightInsertedText = (view: EditorView, changeId: string) => {
  const insertedElements = view.dom.querySelectorAll(
    `.diff-insert[data-change-id="${changeId}"]`
  );
  insertedElements.forEach((el) => {
    el.classList.remove("diff-insert-active");
  });
};

/**
 * Shows buttons for a given change id
 */
const showButtonsForChange = (view: EditorView, changeId: string) => {
  // Clear any pending hide timeout
  const existingTimeout = hideTimeouts.get(changeId);
  if (existingTimeout) {
    clearTimeout(existingTimeout);
    hideTimeouts.delete(changeId);
  }

  // Highlight all inserted text with the same changeId
  // highlightInsertedText(view, changeId);

  // Find the first inserted text element to position buttons relative to it
  const insertedText = view.dom.querySelector(
    `.diff-insert[data-change-id="${changeId}"]`
  ) as HTMLElement;

  const buttonContainer = view.dom.querySelector(
    `.diff-insert-button-container[data-change-id="${changeId}"] .diff-buttons`
  ) as HTMLElement;

  if (buttonContainer && insertedText) {
    const rect = insertedText.getBoundingClientRect();
    // Check if we are inside a frontmatter block
    const isFrontmatter = insertedText.closest('[data-type="frontmatter"]');

    buttonContainer.style.top = `${rect.top - 36}px`;
    buttonContainer.style.left = `${rect.left}px`;
    buttonContainer.style.display = "flex";

    if (isFrontmatter) {
      buttonContainer.style.zIndex = "10001"; // Ensure it's above frontmatter header
    }
  }
};

/**
 * Hides buttons for a given change id with a delay
 */
const hideButtonsForChange = (view: EditorView, changeId: string) => {
  // Set a timeout to hide the buttons
  const timeout = setTimeout(() => {
    const buttonContainer = view.dom.querySelector(
      `.diff-insert-button-container[data-change-id="${changeId}"] .diff-buttons`
    ) as HTMLElement;
    if (buttonContainer) {
      buttonContainer.style.display = "none";
    }
    // Remove highlight from all inserted text with the same changeId
    // unhighlightInsertedText(view, changeId);
    hideTimeouts.delete(changeId);
  }, HIDE_DELAY);

  hideTimeouts.set(changeId, timeout);
};

export const DiffExtension = Extension.create({
  name: "diffExtension",

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: diffPluginKey,
        state: {
          init: () => ({
            changes: [] as Change[],
            decorations: DecorationSet.empty,
          }),
          apply(tr, pluginState, oldState, newState) {
            // Check if diff was explicitly set
            const meta = tr.getMeta(diffPluginKey);
            if (meta?.setChanges) {
              // Recompute decorations from new changes
              const newDecorations = createDecorationsFromChanges(
                meta.setChanges,
                newState
              );
              return {
                changes: meta.setChanges,
                decorations: newDecorations,
              };
            }

            // If the document hasn't changed, return the existing state
            if (!tr.docChanged) {
              return pluginState;
            }

            // Otherwise, map existing decorations and changes to new positions
            const mappedDecorations = pluginState.decorations.map(
              tr.mapping,
              newState.doc
            );

            // Map the changes' positions to account for document modifications
            const mappedChanges = pluginState.changes.map((change: Change) => {
              const mappedFrom = tr.mapping.map(change.from);
              const mappedTo = tr.mapping.map(change.to);
              return {
                ...change,
                from: mappedFrom,
                to: mappedTo,
              };
            });

            return {
              changes: mappedChanges,
              decorations: mappedDecorations,
            };
          },
        },
        props: {
          decorations(state) {
            return this.getState(state)?.decorations || DecorationSet.empty;
          },
          handleDOMEvents: {
            mouseover(view: EditorView, event: MouseEvent) {
              const target = event.target as HTMLElement;

              // Check if hovering on inserted text
              if (target.classList.contains("diff-insert")) {
                const changeId = target.getAttribute("data-change-id");
                if (changeId) {
                  showButtonsForChange(view, changeId);
                }
              }

              // Check if hovering on button container or its children
              const buttonContainer = target.closest(
                ".diff-insert-button-container"
              );
              if (buttonContainer) {
                const changeId = buttonContainer.getAttribute("data-change-id");
                if (changeId) {
                  showButtonsForChange(view, changeId);
                }
              }

              return false;
            },
            mouseout(view: EditorView, event: MouseEvent) {
              const target = event.target as HTMLElement;
              const relatedTarget = event.relatedTarget as HTMLElement;

              // Check if leaving inserted text
              if (target.classList.contains("diff-insert")) {
                const changeId = target.getAttribute("data-change-id");
                if (changeId) {
                  // Check if moving to the button container or its children
                  const buttonContainer = view.dom.querySelector(
                    `.diff-insert-button-container[data-change-id="${changeId}"]`
                  );

                  // Only hide with delay if not moving to button container
                  if (!buttonContainer?.contains(relatedTarget)) {
                    hideButtonsForChange(view, changeId);
                  }
                }
              }

              // Check if leaving button container
              const buttonContainer = target.closest(
                ".diff-insert-button-container"
              );
              if (buttonContainer) {
                const changeId = buttonContainer.getAttribute("data-change-id");
                if (changeId) {
                  // Check if moving back to the inserted text
                  const insertedText = view.dom.querySelector(
                    `.diff-insert[data-change-id="${changeId}"]`
                  );

                  // Only hide with delay if not moving to inserted text or staying in button container
                  if (
                    !insertedText?.contains(relatedTarget) &&
                    !buttonContainer.contains(relatedTarget)
                  ) {
                    hideButtonsForChange(view, changeId);
                  }
                }
              }

              return false;
            },
            click(view: EditorView, event: MouseEvent) {
              const target = event.target as HTMLElement;

              // Check if clicked on an action button
              if (target.classList.contains("diff-action-btn")) {
                const action = target.getAttribute("data-action");
                const changeId = target.getAttribute("data-change-id");
                const buttonGroup = target.closest(".diff-buttons");
                const changeType = buttonGroup?.getAttribute(
                  "data-change-type"
                ) as "insert" | "delete";

                if (changeId && action && changeType) {
                  event.preventDefault();
                  event.stopPropagation();

                  if (action === "accept" && onAcceptChange) {
                    onAcceptChange(changeId, changeType);
                  } else if (action === "discard" && onDiscardChange) {
                    onDiscardChange(changeId, changeType);
                  }
                  return true;
                }
              }
              return false;
            },
          },
        },
      }),
    ];
  },
});

// Helper function to create decorations from changes
function createDecorationsFromChanges(
  changes: Change[],
  state: EditorState
): DecorationSet {
  let decorationSet = DecorationSet.empty;

  changes.forEach((change) => {
    if (change.type === "insert") {
      const decoration = Decoration.inline(change.from, change.to, {
        class: `diff-insert`,
        "data-change-id": change.id,
        "data-change-type": "insert",
      });
      decorationSet = decorationSet.add(state.doc, [decoration]);

      // Add button widget using the helper function
      const widgetDeco = Decoration.widget(
        change.to,
        () => createInsertButtonWidget(change.id),
        {
          side: 1,
        }
      );
      decorationSet = decorationSet.add(state.doc, [widgetDeco]);
    } else if (change.type === "delete") {
      const widgetDeco = Decoration.widget(change.from, () => {
        return createDeletedTextWidget(change.text, change.id, change.nodeType);
      });
      decorationSet = decorationSet.add(state.doc, [widgetDeco]);
    }
  });

  return decorationSet;
}
