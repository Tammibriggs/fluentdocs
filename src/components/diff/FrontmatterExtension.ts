import { Node, mergeAttributes } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

export const Frontmatter = Node.create({
  name: "frontmatter",
  group: "block",
  content: "text*",
  marks: "",
  code: true,
  defining: true,
  isolating: true,

  parseHTML() {
    return [
      {
        tag: 'div[data-type="frontmatter"]',
        preserveWhitespace: "full",
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "frontmatter",
        class: "frontmatter-block",
      }),
      [
        "div",
        { class: "frontmatter-header", contenteditable: "false" },
        "Metadata",
      ],
      ["pre", { class: "frontmatter-content" }, ["code", 0]],
    ];
  },

  addNodeView() {
    return ({ node }) => {
      const dom = document.createElement("div");
      dom.classList.add("frontmatter-block");
      dom.setAttribute("data-type", "frontmatter");

      const header = document.createElement("div");
      header.classList.add("frontmatter-header");
      header.textContent = "Metadata";
      header.contentEditable = "false";
      dom.appendChild(header);

      const contentDOM = document.createElement("pre");
      contentDOM.classList.add("frontmatter-content");
      const code = document.createElement("code");
      contentDOM.appendChild(code);
      dom.appendChild(contentDOM);

      return {
        dom,
        contentDOM: code,
      };
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("frontmatter-highlight"),
        props: {
          decorations: (state) => {
            const { doc } = state;
            const decorations: Decoration[] = [];

            doc.descendants((node, pos) => {
              if (node.type.name === this.name) {
                const text = node.textContent;
                const regex = /^([\w-]+):/gm;
                let match;
                while ((match = regex.exec(text)) !== null) {
                  const start = pos + 1 + match.index;
                  const end = start + match[1].length;
                  decorations.push(
                    Decoration.inline(start, end, {
                      class: "frontmatter-key",
                    })
                  );
                }
              }
            });

            return DecorationSet.create(doc, decorations);
          },
        },
      }),
    ];
  },

  addCommands() {
    return {
      setFrontmatter:
        // eslint-disable-next-line @typescript-eslint/no-explicit-any

          (attributes: any) =>
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          ({ commands }: any) => {
            return commands.setNode(this.name, attributes);
          },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any;
  },
});
