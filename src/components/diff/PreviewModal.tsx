// filepath: src/components/diff/PreviewModal.tsx
import { FC } from "react";
import { X } from "lucide-react";

interface PreviewModalProps {
  content: string;
  fileName: string;
  onClose: () => void;
}

const PreviewModal: FC<PreviewModalProps> = ({
  content,
  fileName,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center">
      <div className="bg-slate-800 rounded-lg shadow-lg max-w-4xl w-full mx-4 max-h-96 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-700">
          <h2 className="text-lg font-semibold text-white">
            Preview: {fileName}
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-700 rounded text-slate-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="prose prose-invert max-w-none">
            <pre className="bg-slate-900 p-4 rounded text-sm text-slate-200 overflow-x-auto whitespace-pre-wrap break-words">
              {content}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-700 p-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-white transition-colors font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default PreviewModal;
