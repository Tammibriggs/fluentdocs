import { useState, useRef, useEffect, useCallback } from "react";
import { ChevronDown } from "lucide-react";
import debounce from "lodash.debounce";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface SelectOption {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  value: any;
  label: string;
  isDisabled?: boolean;
  installUrl?: string;
}

interface CustomSelectProps {
  options: SelectOption[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  value: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onChange: (value: any) => void;
  placeholder?: string;
  disabled?: boolean;
  isLoading?: boolean;
  isSearchable?: boolean;
  onSearch?: (searchTerm: string) => Promise<SelectOption[]>;
}

export default function CustomSelect({
  options,
  value,
  onChange,
  placeholder = "Select an option",
  disabled = false,
  isLoading = false,
  isSearchable = false,
  onSearch,
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [asyncOptions, setAsyncOptions] = useState<SelectOption[]>([]);
  const [selectedOption, setSelectedOption] = useState<
    SelectOption | undefined
  >(undefined);
  const selectRef = useRef<HTMLDivElement>(null);

  // Ensure selected option is always present
  let allOptions = [...options, ...asyncOptions];

  useEffect(() => {
    let foundOption = allOptions.find((option) => option.value === value);
    if (!foundOption && value !== undefined && value !== null) {
      foundOption = { value, label: String(value) };
      allOptions = [...allOptions, foundOption];
    }
    setSelectedOption(foundOption);
  }, [options, asyncOptions, value]);

  const debouncedSearch = useCallback(
    debounce(async (search: string) => {
      if (onSearch && search.trim() !== "") {
        setIsSearching(true);
        try {
          const newOptions = await onSearch(search);
          setAsyncOptions(newOptions);
        } catch (error) {
          console.error("Error during onSearch:", error);
          setAsyncOptions([]);
        } finally {
          setIsSearching(false);
        }
      } else {
        setAsyncOptions([]);
      }
    }, 500),
    [onSearch]
  );

  useEffect(() => {
    if (isSearchable && onSearch) {
      debouncedSearch(searchTerm);
    }
  }, [searchTerm, isSearchable, onSearch, debouncedSearch]);

  const displayOptions =
    isSearchable && onSearch
      ? searchTerm.trim() === ""
        ? options // Show initial options when no search term
        : asyncOptions // Show search results when searching
      : options.filter((option) =>
          option.label.toLowerCase().includes(searchTerm.toLowerCase())
        );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        selectRef.current &&
        !selectRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setSearchTerm("");
      setAsyncOptions([]);
    }
  }, [isOpen]);

  const handleSelect = (option: SelectOption) => {
    if (option.isDisabled) return;
    console.log(option);
    onChange(option.value); // Pass only the value, not the whole option object
    setSelectedOption(option);
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={selectRef}>
      <button
        type="button"
        disabled={disabled || isLoading}
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <span className={selectedOption ? "text-white" : "text-slate-400"}>
          {isLoading
            ? "Loading..."
            : selectedOption
            ? selectedOption.label
            : placeholder}
        </span>
        <ChevronDown
          className={`w-5 h-5 text-slate-400 transition-transform ${
            isOpen ? "transform rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && !disabled && !isLoading && (
        <div className="absolute z-10 mt-1 w-full bg-slate-800 border border-slate-700 rounded-md shadow-lg">
          {isSearchable && (
            <div className="p-2">
              <input
                type="text"
                placeholder="Search..."
                className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          )}
          <ul className="max-h-60 overflow-auto">
            {isSearching ? (
              <li className="px-3 py-2 text-slate-400">Searching...</li>
            ) : displayOptions.length > 0 ? (
              displayOptions.map((option) => (
                <li
                  key={option.value}
                  onClick={() => !option.isDisabled && handleSelect(option)}
                  className={`px-3 py-2 text-white ${
                    option.isDisabled
                      ? "opacity-70 cursor-default"
                      : "hover:bg-slate-700 cursor-pointer"
                  }`}
                >
                  {option.isDisabled && option.installUrl ? (
                    <span>
                      {option.label}
                      <a
                        href={option.installUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 underline ml-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Install GitHub App
                      </a>
                    </span>
                  ) : (
                    option.label
                  )}
                </li>
              ))
            ) : (
              <li className="px-3 py-2 text-slate-400">
                {isSearchable && onSearch && searchTerm.trim() !== ""
                  ? "No repositories found. Try a different search term."
                  : searchTerm
                  ? "No results found"
                  : "No options available"}
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
