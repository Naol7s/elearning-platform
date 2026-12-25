
import { useState } from "react";
import {
  Code2,
  Eye,
  Play,
  RotateCcw,
  Send,
} from "lucide-react";

import CodeEditor from "./CodeEditor";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";

const DEFAULT_CODE = {
  html: `<main class="container">
  <h1>Hello, SyntaxCraft!</h1>
  <p>Start building something amazing.</p>
  <button id="demoButton">Click me</button>
  <p id="message"></p>
</main>`,

  css: `body {
  font-family: Arial, sans-serif;
  padding: 24px;
}

.container {
  max-width: 600px;
  margin: auto;
}

h1 {
  color: #059669;
}

button {
  padding: 10px 18px;
  border: none;
  border-radius: 6px;
  background: #059669;
  color: white;
  cursor: pointer;
}`,

  javascript: `const button = document.getElementById("demoButton");
const message = document.getElementById("message");

button.addEventListener("click", () => {
  message.textContent = "Great! JavaScript is working.";
});`,
};

function createPreviewDocument(code) {
  const safeCss = code.css.replace(/<\/style/gi, "<\\/style");
  const safeJavaScript = code.javascript.replace(
    /<\/script/gi,
    "<\\/script"
  );

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>${safeCss}</style>
</head>
<body>
  ${code.html}

  <script>
    try {
      ${safeJavaScript}
    } catch (error) {
      document.body.insertAdjacentHTML(
        "beforeend",
        "<pre style='color:red'></pre>"
      );

      document.querySelector("body > pre").textContent = error.message;
    }
  <\/script>
</body>
</html>`;
}

export default function CodePlayground({
  initialCode = {},
  onSubmit,
  isSubmitting = false,
}) {
  const [code, setCode] = useState(() => ({
    html: initialCode.html ?? DEFAULT_CODE.html,
    css: initialCode.css ?? DEFAULT_CODE.css,
    javascript: initialCode.javascript ?? DEFAULT_CODE.javascript,
  }));

  const [activeTab, setActiveTab] = useState("html");
  const [showPreview, setShowPreview] = useState(false);
  const [previewVersion, setPreviewVersion] = useState(0);

  function updateCode(language, value) {
    setCode((previous) => ({
      ...previous,
      [language]: value,
    }));
  }

  function handleRunPreview() {
    setPreviewVersion((previous) => previous + 1);
    setShowPreview(true);
  }

  function handleReset() {
    const confirmed = window.confirm(
      "Reset all three editors to their original starter code?"
    );

    if (!confirmed) return;

    setCode({
      html: initialCode.html ?? DEFAULT_CODE.html,
      css: initialCode.css ?? DEFAULT_CODE.css,
      javascript:
        initialCode.javascript ?? DEFAULT_CODE.javascript,
    });

    setShowPreview(false);
    setPreviewVersion(0);
  }

  const tabs = [
    { id: "html", label: "HTML", language: "html" },
    { id: "css", label: "CSS", language: "css" },
    {
      id: "javascript",
      label: "JavaScript",
      language: "javascript",
    },
  ];

  return (
    <div className="space-y-4">
      {/* Workspace Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 font-semibold">
            <Code2 className="h-5 w-5 text-emerald-600" />
            Code Playground
          </h3>

          <p className="text-xs text-muted-foreground">
            Write HTML, style it with CSS, and add JavaScript behavior.
          </p>
        </div>

        <Badge variant="outline">HTML + CSS + JavaScript</Badge>
      </div>

      {/* Editor Tabs */}
      <div className="flex flex-wrap gap-2 border-b pb-2">
        {tabs.map((tab) => (
          <Button
            key={tab.id}
            type="button"
            size="sm"
            variant={activeTab === tab.id ? "default" : "outline"}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Active Editor */}
      {tabs.map(
        (tab) =>
          activeTab === tab.id && (
            <div key={tab.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">
                  {tab.label} Editor
                </p>

                <Badge variant="secondary">
                  {tab.language}
                </Badge>
              </div>

              <CodeEditor
                language={tab.language}
                value={code[tab.id]}
                onChange={(value) => updateCode(tab.id, value)}
                height="420px"
              />
            </div>
          )
      )}

      {/* Workspace Actions */}
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={handleReset}
        >
          <RotateCcw className="mr-2 h-4 w-4" />
          Reset All
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={handleRunPreview}
        >
          <Play className="mr-2 h-4 w-4" />
          Run Preview
        </Button>

        {onSubmit && (
          <Button
            type="button"
            onClick={() => onSubmit(code)}
            disabled={isSubmitting}
          >
            <Send className="mr-2 h-4 w-4" />
            {isSubmitting ? "Submitting..." : "Submit Solution"}
          </Button>
        )}
      </div>

      {/* Shared Preview */}
      {showPreview && (
        <div className="space-y-3 rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <h4 className="flex items-center gap-2 text-sm font-semibold">
              <Eye className="h-4 w-4" />
              Live Preview
            </h4>

            <Badge variant="outline">Sandbox</Badge>
          </div>

          <iframe
            key={previewVersion}
            title="Code Playground Preview"
            srcDoc={createPreviewDocument(code)}
            sandbox="allow-scripts"
            referrerPolicy="no-referrer"
            className="h-[450px] w-full rounded-md border bg-white"
          />
        </div>
      )}
    </div>
  );
}
