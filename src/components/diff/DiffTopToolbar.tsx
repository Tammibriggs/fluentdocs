// filepath: src/components/diff/DiffTopToolbar.tsx
import { FC, useState, useCallback } from "react";
import { Copy, CheckCircle, Menu } from "lucide-react";
import { DocChangeData } from "./types";

interface DiffTopToolbarProps {
  docChange: DocChangeData;
  onCopyContent: () => void;
  onToggleSidebar: () => void;
  isSidebarOpen: boolean;
}

const DiffTopToolbar: FC<DiffTopToolbarProps> = ({
  docChange,
  onCopyContent,
  onToggleSidebar,
  isSidebarOpen,
}) => {
  const [isCopied, setIsCopied] = useState(false);

  const getFileExtension = (path: string): string => {
    return path.split(".").pop() || "md";
  };

  const handleCopyClick = useCallback(() => {
    onCopyContent();
    setIsCopied(true);

    // Reset the checkmark after 2 seconds
    setTimeout(() => {
      setIsCopied(false);
    }, 2000);
  }, [onCopyContent]);

  return (
    <div className="bg-slate-800 border-b border-slate-700 p-4 shrink-0">
      <div className=" ">
        {/* File and Metadata */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-start gap-3">
            <button
              onClick={onToggleSidebar}
              className={`p-2 rounded-lg lg:hidden transition-colors bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white`}
              title={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
            >
              <Menu size={18} />
            </button>
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-xl sm:text-2xl font-bold text-white truncate max-w-[180px] sm:max-w-none">
                  {docChange.docPath}
                </h1>
                <span className="px-2 py-1 bg-slate-700 text-slate-300 text-xs rounded font-mono">
                  {getFileExtension(docChange.docPath)}
                </span>
              </div>
              {docChange.diffSummary && (
                <p className="text-slate-400 text-sm line-clamp-2">
                  {docChange.diffSummary}
                </p>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyClick}
              className={`p-2 rounded-lg transition-colors ${
                isCopied
                  ? "bg-green-600 text-green-50"
                  : "bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white"
              }`}
              title="Copy AI suggestion"
            >
              {isCopied ? <CheckCircle size={18} /> : <Copy size={18} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DiffTopToolbar;
