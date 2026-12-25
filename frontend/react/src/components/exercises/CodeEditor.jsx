
import Editor from "@monaco-editor/react";

export default function CodeEditor({
  language = "javascript",
  value = "",
  onChange,
  height = "400px",
  readOnly = false,
}) {
  const normalizedLanguage = String(language).toLowerCase();

  const editorLanguage =
    normalizedLanguage === "js"
      ? "javascript"
      : normalizedLanguage === "html"
        ? "html"
        : normalizedLanguage === "css"
          ? "css"
          : "javascript";

  return (
    <div className="overflow-hidden rounded-lg border border-slate-700">
      <Editor
        height={height}
        language={editorLanguage}
        theme="vs-dark"
        value={value}
        onChange={(newValue) => onChange?.(newValue ?? "")}
        options={{
          readOnly,
          automaticLayout: true,
          minimap: {
            enabled: false,
          },
          fontSize: 14,
          fontFamily: "Consolas, 'Courier New', monospace",
          lineNumbers: "on",
          scrollBeyondLastLine: false,
          wordWrap: "on",
          tabSize: 2,
          insertSpaces: true,
          formatOnPaste: true,
          formatOnType: true,
          suggestOnTriggerCharacters: true,
          quickSuggestions: true,
          padding: {
            top: 12,
            bottom: 12,
          },
        }}
      />
    </div>
  );
}
