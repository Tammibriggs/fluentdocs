// filepath: src/components/diff/FileNavigationPanel.tsx
import { FC, useEffect, useState, ReactElement } from "react";
import { Search, ChevronDown, ChevronLeft, X } from "lucide-react";
import StatusBadge from "./StatusBadge";
import { DocChangeData } from "./types";
import Image from "next/image";
import { useRouter } from "next/router";

interface FileNavigationPanelProps {
  docChanges: DocChangeData[];
  currentDocId: string;
  onSelectDoc: (id: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

const FileNavigationPanel: FC<FileNavigationPanelProps> = ({
  docChanges,
  currentDocId,
  onSelectDoc,
  isOpen,
  onClose,
}) => {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedFolders, setExpandedFolders] = useState<
    Record<string, boolean>
  >({ root: true }); // Root folder expanded by default

  const filteredDocs = docChanges.filter((doc) =>
    doc.docPath.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleFolder = (folderPath: string) => {
    setExpandedFolders((prev) => ({
      ...prev,
      [folderPath]: !prev[folderPath],
    }));
  };

  const getFileName = (path: string): string => {
    return path.split("/").pop() || path;
  };

  // Build a hierarchical folder structure
  interface FolderNode {
    name: string;
    fullPath: string;
    children: Map<string, FolderNode>;
    files: DocChangeData[];
  }

  const buildFolderTree = (): FolderNode => {
    const root: FolderNode = {
      name: "root",
      fullPath: "",
      children: new Map(),
      files: [],
    };

    filteredDocs.forEach((doc) => {
      const parts = doc.docPath.split("/");
      const fileName = parts[parts.length - 1];
      const folderParts = parts.slice(0, -1);

      let currentNode = root;
      let currentPath = "";

      // Navigate/create folder structure
      folderParts.forEach((folderName, index) => {
        currentPath = currentPath ? `${currentPath}/${folderName}` : folderName;

        if (!currentNode.children.has(folderName)) {
          currentNode.children.set(folderName, {
            name: folderName,
            fullPath: currentPath,
            children: new Map(),
            files: [],
          });
        }
        currentNode = currentNode.children.get(folderName)!;
      });

      // Add file to the deepest folder
      currentNode.files.push(doc);
    });

    return root;
  };

  const folderTree = buildFolderTree();

  // Recursively expand all folders on mount
  useEffect(() => {
    const expandAllFolders = (node: FolderNode) => {
      if (node.fullPath) {
        setExpandedFolders((prev) => ({ ...prev, [node.fullPath]: true }));
      }
      node.children.forEach((child) => expandAllFolders(child));
    };
    expandAllFolders(folderTree);
  }, []);

  // Render folder tree recursively
  const renderFolderNode = (
    node: FolderNode,
    depth: number = 0
  ): ReactElement[] => {
    const elements: ReactElement[] = [];

    // Render subfolders
    Array.from(node.children.entries()).forEach(([folderName, childNode]) => {
      const isExpanded = expandedFolders[childNode.fullPath];

      elements.push(
        <div key={childNode.fullPath}>
          {/* Folder Header */}
          <button
            onClick={() => toggleFolder(childNode.fullPath)}
            className="w-full px-4 py-2 flex items-center gap-2 hover:bg-slate-700 text-slate-300 text-sm"
            style={{ paddingLeft: `${16 + depth * 16}px` }}
          >
            <ChevronDown
              size={16}
              className={`transform transition-transform ${
                isExpanded ? "" : "-rotate-90"
              }`}
            />
            <span className="font-medium">{folderName}</span>
          </button>

          {/* Render subfolder contents recursively */}
          {isExpanded && <div>{renderFolderNode(childNode, depth + 1)}</div>}
        </div>
      );
    });

    // Render files in this folder
    node.files.forEach((doc) => {
      elements.push(
        <button
          key={doc.id}
          onClick={() => onSelectDoc(doc.id)}
          className={`w-full px-4 py-3 text-left border-l-2 transition-colors ${
            currentDocId === doc.id
              ? "bg-slate-700 border-l-blue-500 text-white"
              : "border-l-transparent hover:bg-slate-700 text-slate-300"
          }`}
          style={{ paddingLeft: `${16 + depth * 16}px` }}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-sm font-medium truncate">
              {getFileName(doc.docPath)}
            </span>
            <StatusBadge status={doc.status} />
          </div>
          <p className="text-xs text-slate-400 truncate">{doc.docPath}</p>
          {doc.diffSummary && (
            <p className="text-xs text-slate-500 mt-1 line-clamp-2">
              {doc.diffSummary}
            </p>
          )}
        </button>
      );
    });

    return elements;
  };

  return (
    <div
      className={`fixed inset-y-0 left-0 z-50 w-80 bg-slate-800 border-r border-slate-700 flex shrink-0 pt-4 flex-col transition-transform duration-300 lg:relative lg:translate-x-0 ${
        isOpen ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      <div className="bg-slate-800 border-b border-slate-700 py-4 flex items-center justify-between pr-4">
        <div className="flex">
          <button
            onClick={() => router.back()}
            className="flex items-center  gap-2 px-3 py-2 rounded-lg hover:bg-slate-700 transition-colors text-slate-300 hover:text-white"
            title="Go back to previous page"
          >
            <ChevronLeft size={18} />
          </button>
          <div
            className="flex cursor-pointer items-center gap-3"
            onClick={() => router.push("/")}
          >
            <Image
              src="/fluent-docs-icon.png"
              alt="Fluent Docs"
              width={32}
              height={32}
              className="w-8 h-8"
            />
            <h1 className="text-lg font-semibold text-white">FluentDocs</h1>
          </div>
        </div>
        <button
          onClick={onClose}
          className="lg:hidden p-2 text-slate-400 hover:text-white"
        >
          <X size={20} />
        </button>
      </div>
      {/* Header */}
      <div className="p-4  border-slate-700">
        <h2 className="text-lg font-semibold text-white mb-4">Oudated Docs</h2>

        {/* Search */}
        <div className="relative">
          <Search
            className="absolute left-3 top-2.5 text-slate-400"
            size={18}
          />
          <input
            type="text"
            placeholder="Search files..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* File List */}
      <div className="flex-1 overflow-y-auto">
        {filteredDocs.length === 0 ? (
          <div className="p-4 text-slate-400 text-sm">No files found</div>
        ) : (
          <div>{renderFolderNode(folderTree)}</div>
        )}
      </div>
    </div>
  );
};

export default FileNavigationPanel;
