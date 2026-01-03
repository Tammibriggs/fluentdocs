import {
  useCallback,
  useEffect,
  useRef,
  forwardRef,
  useImperativeHandle,
} from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { createLowlight, common } from "lowlight";
import { marked } from "marked";
import TurndownService from "turndown";
import { Frontmatter } from "./FrontmatterExtension";
import { DOMParser as ProseMirrorDOMParser } from "@tiptap/pm/model";
import { computeDiff } from "@/utils/diffUtils";
import {
  DiffExtension,
  diffPluginKey,
  Change,
  setChangeHandlers,
} from "@/utils/diff-plugin";

// Initialize lowlight with common languages
const lowlight = createLowlight(common);

// Initialize turndown for HTML to Markdown conversion
const turndownService = new TurndownService({
  headingStyle: "atx",
  codeBlockStyle: "fenced",
  bulletListMarker: "-",
  hr: "---",
});

// Add custom rule for list items to prevent extra spacing and use correct marker
turndownService.addRule("listItem", {
  filter: "li",
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  replacement: (content: string, node: any, options: any) => {
    content = content
      .replace(/^\n+/, "") // remove leading newlines
      .replace(/\n+$/, "") // remove trailing newlines
      .replace(/\n/gm, "\n    "); // indent nested content
    let prefix = options.bulletListMarker + " ";
    const parent = node.parentNode;
    if (parent && parent.nodeName === "OL") {
      const start = parent.getAttribute("start");
      const index = Array.prototype.indexOf.call(parent.children, node);
      prefix = (start ? Number(start) + index : index + 1) + ". ";
    }
    return prefix + content + (node.nextSibling ? "\n" : "");
  },
});

// Add custom rule for headings to prevent extra newlines
turndownService.addRule("heading", {
  filter: ["h1", "h2", "h3", "h4", "h5", "h6"],
  replacement: (content, node) => {
    const level = node.nodeName.charAt(1);
    const prefix = "#".repeat(Number(level));
    return `\n\n${prefix} ${content.trim()}`;
  },
});

// Add custom rule for frontmatter
turndownService.addRule("frontmatter", {
  filter: (node: HTMLElement) => {
    return (
      node.nodeName === "DIV" &&
      node.getAttribute("data-type") === "frontmatter"
    );
  },
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  replacement: (content: string, node: any) => {
    // The content might contain HTML tags if there are diff decorations
    // We need to extract just the text content
    const codeElement = node.querySelector("code");
    const raw = codeElement ? codeElement.innerText : node.innerText;
    return `---\n${raw.trim()}\n---\n\n`;
  },
});

// Utility function to convert markdown to HTML
const markdownToHtml = (markdown: string): string => {
  try {
    // Check for frontmatter
    const frontmatterMatch = markdown.match(/^---\s*\n([\s\S]*?)\n---\s*\n/);
    let html = "";
    let contentToParse = markdown;

    if (frontmatterMatch) {
      const frontmatterContent = frontmatterMatch[1];
      html += `<div data-type="frontmatter"><code>${frontmatterContent}</code></div>`;
      contentToParse = markdown.replace(frontmatterMatch[0], "");
    }

    html += marked(contentToParse) as string;
    return html;
  } catch (error) {
    console.error("Error converting markdown to HTML:", error);
    return `<p>${markdown}</p>`;
  }
};

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getPlainTextAndMap(doc: any) {
  const pieces: string[] = [];
  const positions: number[] = [];
  const nodeTypes: string[] = []; // Track node types

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  doc.descendants((node: any, pos: number) => {
    if (node.isText) {
      const text = node.text + " " || "";
      for (let i = 0; i < text.length; i++) {
        pieces.push(text[i]);
        positions.push(pos + i);
        // Store the parent node type
        nodeTypes.push(doc.resolve(pos).parent.type.name);
      }
    }
  });

  return {
    text: pieces.join(""),
    positions,
    nodeTypes,
  };
}

interface TiptapEditorProps {
  content: string;
  onChange?: (content: string) => void;
  readOnly?: boolean;
  isMarkdown?: boolean; // Whether content is in markdown format
  showDiff?: boolean; // Whether to show diff highlighting
  originalContent?: string; // Original content to compare against (for diff mode)
}

// Methods exposed via ref for parent components
export interface TiptapEditorRef {
  acceptAllInserts: () => void;
  discardAllDeletes: () => void;
  saveAllChanges: () => void;
  resetContent: (newContent: string) => void;
}

const TiptapEditor = forwardRef<TiptapEditorRef, TiptapEditorProps>(
  (
    {
      content,
      onChange,
      readOnly = false,
      isMarkdown = true,
      showDiff = false,
      originalContent,
    },
    ref
  ) => {
    const editor = useEditor({
      extensions: [
        StarterKit,
        Link.configure({
          openOnClick: false,
        }),
        CodeBlockLowlight.configure({
          lowlight,
        }),
        Frontmatter,
        DiffExtension,
      ],
      content: markdownToHtml(content),
      editable: !readOnly,
      immediatelyRender: false,
      onCreate: ({ editor }) => {
        if (showDiff) {
          computeDiffs(editor);
        }
      },
      onUpdate: ({ editor }) => {
        if (onChange) {
          const html = editor.getHTML();
          const markdown = turndownService.turndown(html);
          console.log(markdown);
          onChange(markdown);
        }
      },
    });

    console.log(showDiff);

    /**
     * Handles accepting a change:
     * - For insert: removes decorations but keeps the text
     * - For delete: inserts the deleted text back into the document
     */
    const handleAcceptChange = useCallback(
      (changeId: string, changeType: "insert" | "delete") => {
        if (!editor) return;

        const pluginState = diffPluginKey.getState(editor.state);
        if (!pluginState) return;

        if (changeType === "insert") {
          // For insert: just remove the decoration, keep the text
          const updatedChanges = pluginState.changes.filter(
            (change: Change) => change.id !== changeId
          );

          const tr = editor.state.tr.setMeta(diffPluginKey, {
            setChanges: updatedChanges,
          });
          editor.view.dispatch(tr);
        } else if (changeType === "delete") {
          // For delete: insert the deleted text back into the document
          const changeToAccept = pluginState.changes.find(
            (change: Change) =>
              change.id === changeId && change.type === "delete"
          );

          if (!changeToAccept) return;

          let tr = editor.state.tr;

          // Insert the deleted text at the specified position
          tr = tr.insertText(changeToAccept.text, changeToAccept.from);

          // Calculate how the insertion affects other changes' positions
          const insertionLength = changeToAccept.text.length;
          const insertionFrom = changeToAccept.from;

          // Update positions of remaining changes and filter out the accepted one
          const updatedChanges = pluginState.changes
            .filter((change: Change) => change.id !== changeId)
            .map((change: Change) => {
              // Adjust positions for changes that come after the inserted text
              if (change.from >= insertionFrom) {
                return {
                  ...change,
                  from: change.from + insertionLength,
                  to: change.to + insertionLength,
                };
              }
              // Adjust 'to' position if the change spans across the insertion point
              if (change.to > insertionFrom) {
                return {
                  ...change,
                  to: change.to + insertionLength,
                };
              }
              return change;
            });

          tr = tr.setMeta(diffPluginKey, { setChanges: updatedChanges });
          editor.view.dispatch(tr);
        }
      },
      [editor]
    );

    /**
     * Handles discarding a change:
     * - For insert: removes both decorations and the text content
     * - For delete: removes just the widget decoration (text stays removed)
     */
    const handleDiscardChange = useCallback(
      (changeId: string, changeType: "insert" | "delete") => {
        if (!editor) return;

        const pluginState = diffPluginKey.getState(editor.state);
        if (!pluginState) return;

        if (changeType === "insert") {
          // For insert: delete the text and remove the decoration
          const changeToDiscard = pluginState.changes.find(
            (change: Change) =>
              change.id === changeId && change.type === "insert"
          );

          if (!changeToDiscard) return;

          let tr = editor.state.tr;

          // Delete the inserted text from the document
          tr = tr.delete(changeToDiscard.from, changeToDiscard.to);

          // Calculate how the deletion affects other changes' positions
          const deletionLength = changeToDiscard.to - changeToDiscard.from;
          const deletionFrom = changeToDiscard.from;

          // Update positions of remaining changes and filter out the discarded one
          const updatedChanges = pluginState.changes
            .filter((change: Change) => change.id !== changeId)
            .map((change: Change) => {
              // Adjust positions for changes that come after the deleted text
              if (change.from >= deletionFrom) {
                return {
                  ...change,
                  from: change.from - deletionLength,
                  to: change.to - deletionLength,
                };
              }
              // Adjust 'to' position if the change spans across the deletion point
              if (change.to > deletionFrom) {
                return {
                  ...change,
                  to: change.to - deletionLength,
                };
              }
              return change;
            });

          tr = tr.setMeta(diffPluginKey, { setChanges: updatedChanges });
          editor.view.dispatch(tr);
        } else if (changeType === "delete") {
          // For delete: just remove the widget decoration, text stays removed
          const updatedChanges = pluginState.changes.filter(
            (change: Change) => change.id !== changeId
          );

          const tr = editor.state.tr.setMeta(diffPluginKey, {
            setChanges: updatedChanges,
          });
          editor.view.dispatch(tr);
        }
      },
      [editor]
    );

    // Set up the change handlers when the component mounts
    useEffect(() => {
      setChangeHandlers(handleAcceptChange, handleDiscardChange);

      return () => {
        // Clean up handlers on unmount
        setChangeHandlers(
          () => {},
          () => {}
        );
      };
    }, [handleAcceptChange, handleDiscardChange]);

    const computeDiffs = useCallback(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (targetEditor?: any) => {
        const e = targetEditor || editor;
        if (!e || !originalContent) return;

        const oldHTML = markdownToHtml(originalContent);

        // Create a temporary DOM element to parse the old HTML
        const tempDiv = document.createElement("div");
        tempDiv.innerHTML = oldHTML;

        // Use DOMParser to convert HTML to ProseMirror document
        const parser = ProseMirrorDOMParser.fromSchema(e.state.schema);
        const oldDocNode = parser.parse(tempDiv);
        const newDocNode = e.state.doc;

        const {
          text: oldText,
          positions: oldMap,
          nodeTypes: oldNodeTypes,
        } = getPlainTextAndMap(oldDocNode);
        const { text: newText, positions: newMap } =
          getPlainTextAndMap(newDocNode);

        const diffs = computeDiff(oldText, newText);
        const changes: Change[] = [];
        let oldIndex = 0;
        let newIndex = 0;

        for (const d of diffs) {
          const len = d.value.length;
          if (d.type === "added") {
            // For added text, mark the range in the new document
            if (len > 0 && newIndex < newMap.length) {
              const from = newMap[newIndex];
              const toIndex = Math.min(newIndex + len - 1, newMap.length - 1);
              const to = newMap[toIndex] + 1;

              if (from !== undefined && to !== undefined && from < to) {
                changes.push({
                  id: uid(),
                  type: "insert",
                  from,
                  to,
                  text: d.value,
                });
              }
            }
            newIndex += len;
          } else if (d.type === "removed") {
            // For removed text, insert a widget at the current position
            if (len > 0) {
              // Get the node type from the old document
              const nodeType =
                oldIndex < oldNodeTypes.length
                  ? oldNodeTypes[oldIndex]
                  : "paragraph";

              const from =
                newIndex < newMap.length
                  ? newMap[newIndex]
                  : e.state.doc.content.size;
              changes.push({
                id: uid(),
                type: "delete",
                from,
                to: from,
                text: d.value,
                nodeType, // Pass the original node type
              });
            }
            oldIndex += len;
          } else {
            // Unchanged text
            oldIndex += len;
            newIndex += len;
          }
        }

        const tr = e.state.tr.setMeta(diffPluginKey, {
          setChanges: changes,
        });
        e.view.dispatch(tr);
      },
      [editor, originalContent]
    );

    // Expose methods to parent components via ref
    useImperativeHandle(
      ref,
      () => ({
        /**
         * Accept all inserted text changes - removes decorations but keeps the text
         */
        acceptAllInserts: () => {
          if (!editor) return;

          const pluginState = diffPluginKey.getState(editor.state);
          if (!pluginState) return;

          // Filter out all insert changes (accept them by keeping the text)
          const updatedChanges = pluginState.changes.filter(
            (change: Change) => change.type !== "insert"
          );

          const tr = editor.state.tr.setMeta(diffPluginKey, {
            setChanges: updatedChanges,
          });
          editor.view.dispatch(tr);
        },

        /**
         * Discard all deleted text widgets - removes the widgets (text stays removed)
         */
        discardAllDeletes: () => {
          if (!editor) return;

          const pluginState = diffPluginKey.getState(editor.state);
          if (!pluginState) return;

          // Filter out all delete changes (discard them by removing the widgets)
          const updatedChanges = pluginState.changes.filter(
            (change: Change) => change.type !== "delete"
          );

          const tr = editor.state.tr.setMeta(diffPluginKey, {
            setChanges: updatedChanges,
          });
          editor.view.dispatch(tr);
        },

        /**
         * Save all changes - accept all inserts and discard all deletes
         */
        saveAllChanges: () => {
          if (!editor) return;

          // Clear all changes (accept inserts by keeping text, discard deletes by removing widgets)
          const tr = editor.state.tr.setMeta(diffPluginKey, {
            setChanges: [],
          });
          editor.view.dispatch(tr);
        },

        /**
         * Reset content to a specific string (used for Discard All)
         */
        resetContent: (newContent: string) => {
          if (editor) {
            editor.commands.setContent(markdownToHtml(newContent));
            // if (showDiff) {
            computeDiffs(editor);
            // }
          }
        },
      }),
      [editor, showDiff, computeDiffs]
    );

    const handleBold = useCallback(() => {
      editor?.chain().focus().toggleBold().run();
    }, [editor]);

    const handleItalic = useCallback(() => {
      editor?.chain().focus().toggleItalic().run();
    }, [editor]);

    const handleHeading = useCallback(
      (level: 1 | 2 | 3 | 4) => {
        editor?.chain().focus().toggleHeading({ level }).run();
      },
      [editor]
    );

    const handleBulletList = useCallback(() => {
      editor?.chain().focus().toggleBulletList().run();
    }, [editor]);

    const handleOrderedList = useCallback(() => {
      editor?.chain().focus().toggleOrderedList().run();
    }, [editor]);

    const handleCodeBlock = useCallback(() => {
      editor?.chain().focus().toggleCodeBlock().run();
    }, [editor]);

    if (!editor) {
      return (
        <div className="bg-slate-900 rounded-lg p-4 text-slate-400">
          Loading editor...
        </div>
      );
    }

    return (
      <div className="flex flex-col h-full bg-slate-900 rounded-lg overflow-hidden">
        {/* Toolbar */}
        {!readOnly && (
          <div className="bg-slate-800 border-b border-slate-700 p-3 flex flex-wrap gap-2">
            <button
              onClick={handleBold}
              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                editor.isActive("bold")
                  ? "bg-blue-600 text-white"
                  : "bg-slate-700 text-slate-300 hover:bg-slate-600"
              }`}
              title="Bold (Ctrl+B)"
            >
              <strong>B</strong>
            </button>

            <button
              onClick={handleItalic}
              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                editor.isActive("italic")
                  ? "bg-blue-600 text-white"
                  : "bg-slate-700 text-slate-300 hover:bg-slate-600"
              }`}
              title="Italic (Ctrl+I)"
            >
              <em>I</em>
            </button>

            <div className="w-px bg-slate-600"></div>

            <button
              onClick={() => handleHeading(1)}
              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                editor.isActive("heading", { level: 1 })
                  ? "bg-blue-600 text-white"
                  : "bg-slate-700 text-slate-300 hover:bg-slate-600"
              }`}
              title="Heading 1"
            >
              H1
            </button>

            <button
              onClick={() => handleHeading(2)}
              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                editor.isActive("heading", { level: 2 })
                  ? "bg-blue-600 text-white"
                  : "bg-slate-700 text-slate-300 hover:bg-slate-600"
              }`}
              title="Heading 2"
            >
              H2
            </button>

            <button
              onClick={() => handleHeading(3)}
              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                editor.isActive("heading", { level: 3 })
                  ? "bg-blue-600 text-white"
                  : "bg-slate-700 text-slate-300 hover:bg-slate-600"
              }`}
              title="Heading 3"
            >
              H3
            </button>

            <div className="w-px bg-slate-600"></div>

            <button
              onClick={handleBulletList}
              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                editor.isActive("bulletList")
                  ? "bg-blue-600 text-white"
                  : "bg-slate-700 text-slate-300 hover:bg-slate-600"
              }`}
              title="Bullet List"
            >
              •
            </button>

            <button
              onClick={handleOrderedList}
              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                editor.isActive("orderedList")
                  ? "bg-blue-600 text-white"
                  : "bg-slate-700 text-slate-300 hover:bg-slate-600"
              }`}
              title="Ordered List"
            >
              1.
            </button>

            <button
              onClick={handleCodeBlock}
              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                editor.isActive("codeBlock")
                  ? "bg-blue-600 text-white"
                  : "bg-slate-700 text-slate-300 hover:bg-slate-600"
              }`}
              title="Code Block"
            >
              &lt;&gt;
            </button>
          </div>
        )}

        {/* Editor */}
        <div className="flex-1 overflow-hidden">
          <EditorContent editor={editor} className="tiptap-editor h-full" />
        </div>
      </div>
    );
  }
);

TiptapEditor.displayName = "TiptapEditor";

export default TiptapEditor;
