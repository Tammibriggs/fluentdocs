import { X } from "lucide-react";
import { useEffect, useState } from "react";

interface DocSourceInputProps {
  value: string[];
  onChange: (value: string[]) => void;
  detectedFiles: string[];
}

export default function DocSourceInput({
  value,
  onChange,
  detectedFiles,
}: DocSourceInputProps) {
  const [inputValue, setInputValue] = useState("");

  useEffect(() => {
    onChange(detectedFiles);
  }, [detectedFiles]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && inputValue.trim()) {
      e.preventDefault();
      const newPath = inputValue.trim();
      if (!value.includes(newPath)) {
        onChange([...value, newPath]);
      }
      setInputValue("");
    }
  };

  const removePath = (pathToRemove: string) => {
    onChange(value.filter((path) => path !== pathToRemove));
  };

  return (
    <div>
      <div className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 flex flex-wrap items-center gap-2">
        {value.map((path) => (
          <span
            key={path}
            className="flex items-center gap-1.5 bg-blue-600/50 text-white text-sm font-medium px-2 py-1 rounded"
          >
            {path}
            <button
              type="button"
              onClick={() => removePath(path)}
              className="text-blue-200 hover:text-white"
            >
              <X size={14} />
            </button>
          </span>
        ))}
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            value.length === 0 ? "e.g., /docs, README.md" : "Add more..."
          }
          className="bg-transparent flex-grow outline-none text-white placeholder-slate-500"
        />
      </div>
    </div>
  );
}
