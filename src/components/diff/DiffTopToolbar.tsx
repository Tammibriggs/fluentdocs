// filepath: src/components/diff/DiffTopToolbar.tsx
import { FC, useState, useCallback, useEffect } from "react";
import {
  Copy,
  CheckCircle,
  Menu,
  CloudUpload,
  CloudCheck,
  CloudOff,
} from "lucide-react";
import { DocChangeData } from "./types";

interface DiffTopToolbarProps {
  docChange: DocChangeData;
  onCopyContent: () => void;
  onToggleSidebar: () => void;
  isSidebarOpen: boolean;
  isSaving?: boolean;
  saveError?: string | null;
}

const DiffTopToolbar: FC<DiffTopToolbarProps> = ({
  docChange,
  onCopyContent,
  onToggleSidebar,
  isSidebarOpen,
  isSaving = false,
  saveError = null,
}) => {
  const [isCopied, setIsCopied] = useState(false);
  const [showSaved, setShowSaved] = useState(false);

  // Show "Saved" indicator briefly after saving finishes
  useEffect(() => {
    if (!isSaving) {
      setShowSaved(true);
      const timer = setTimeout(() => setShowSaved(false), 3000);
      return () => clearTimeout(timer);
    } else {
      setShowSaved(false);
    }
  }, [isSaving]);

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
          <div className="flex items-center gap-4">
            {/* Saving Indicator */}
            <div className="flex w-[80px] items-center gap-2 text-xs font-medium transition-all duration-300 whitespace-nowrap">
              {isSaving ? (
                <div className="flex items-center gap-2 text-blue-400 animate-pulse">
                  <CloudUpload size={16} />
                  <span className="hidden sm:inline">Saving...</span>
                </div>
              ) : saveError ? (
                <div
                  className="flex items-center gap-2 text-red-400"
                  title={saveError}
                >
                  <CloudOff size={16} />
                  <span className="hidden sm:inline">Saving failed</span>
                </div>
              ) : showSaved ? (
                <div className="flex items-center gap-2 text-green-400">
                  <CloudCheck size={16} />
                  <span className="hidden sm:inline">Saved</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-slate-500">
                  <CloudCheck size={16} />
                  <span className="hidden sm:inline ">Up to date</span>
                </div>
              )}
            </div>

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
