import { useState, useEffect } from "react";
import axios, { AxiosError } from "axios";
import Button from "@/components/Button";
import CustomSelect from "@/components/CustomSelect";
import { X, Key, CheckCircle, AlertCircle } from "lucide-react";
import { toast } from "react-toastify";

interface LLMSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function LLMSettingsModal({
  isOpen,
  onClose,
  onSuccess,
}: LLMSettingsModalProps) {
  const [provider, setProvider] = useState("gemini");
  const [apiKey, setApiKey] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasApiKey, setHasApiKey] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchSettings();
    }
  }, [isOpen]);

  const fetchSettings = async () => {
    setIsLoading(true);
    try {
      const res = await axios.get("/api/user/settings");
      const { llmSettings } = res.data;
      if (llmSettings.provider) {
        setProvider(llmSettings.provider);
      } else {
        setProvider("gemini"); // Default to gemini if not set
      }
      setHasApiKey(llmSettings.hasApiKey);
      setApiKey(""); // Clear API key input on load
    } catch (error) {
      console.error("Error fetching settings:", error);
      toast.error("Failed to load settings");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await axios.patch("/api/user/settings", {
        provider,
        apiKey: apiKey || undefined, // Only send if not empty
      });
      toast.success("Settings saved successfully");
      setHasApiKey(!!apiKey || hasApiKey);
      setApiKey("");
      if (onSuccess) onSuccess();
      onClose();
    } catch (error) {
      console.error("Error saving settings:", error);
      if (error instanceof AxiosError) {
        toast.error(error.response?.data.message);
      } else {
        toast.error(`Failed to save setteing`);
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  const providerOptions = [{ value: "gemini", label: "Google Gemini" }];

  const getProviderModels = () => {
    return ["gemini-3-flash-preview", "gemini-2.5-flash"];
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-md p-6 relative border border-gray-200 dark:border-gray-700">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Key className="w-5 h-5 text-blue-600" />
            LLM Settings
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Configure your AI provider and API key for generating documentation.
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Provider
              </label>
              <CustomSelect
                options={providerOptions}
                value={provider}
                onChange={setProvider}
              />
            </div>

            <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-3 border border-gray-100 dark:border-gray-800">
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
                Included Models
              </label>
              <div className="flex flex-wrap gap-2">
                {getProviderModels().map((model) => (
                  <span
                    key={model}
                    className="px-2 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 text-[10px] font-medium rounded-md border border-blue-100 dark:border-blue-800"
                  >
                    {model}
                  </span>
                ))}
              </div>
              <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-2">
                The system will automatically use these models for documentation
                generation.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                API Key
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={hasApiKey ? "••••••••••••••••" : "sk-..."}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                {hasApiKey && !apiKey && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500 flex items-center gap-1 text-xs font-medium bg-green-50 dark:bg-green-900/20 px-2 py-0.5 rounded-full border border-green-200 dark:border-green-800">
                    <CheckCircle className="w-3 h-3" />
                    Configured
                  </div>
                )}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {hasApiKey
                  ? "Leave blank to keep existing key."
                  : "Your API key is stored securely and never shared."}
              </p>
            </div>

            {!hasApiKey && !apiKey && (
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  You need to configure an API key to generate documentation
                  updates.
                </p>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            isLoading={isSaving}
            disabled={isLoading || (!hasApiKey && !apiKey.trim())}
          >
            Save Settings
          </Button>
        </div>
      </div>
    </div>
  );
}
