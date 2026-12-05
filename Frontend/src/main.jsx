import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { loader } from "@monaco-editor/react"
import * as monaco from "monaco-editor"
import "@fontsource-variable/instrument-sans"
import "@fontsource/instrument-serif/400.css"
import "@fontsource/instrument-serif/400-italic.css"
import "@fontsource-variable/jetbrains-mono"
import editorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker"
import jsonWorker from "monaco-editor/esm/vs/language/json/json.worker?worker"
import cssWorker from "monaco-editor/esm/vs/language/css/css.worker?worker"
import htmlWorker from "monaco-editor/esm/vs/language/html/html.worker?worker"
import tsWorker from "monaco-editor/esm/vs/language/typescript/ts.worker?worker"
import App from "./app/App.jsx"


self.MonacoEnvironment = {
  getWorker(_workerId, label) {
    if (label === "json") return new jsonWorker()
    if (label === "css" || label === "scss" || label === "less") return new cssWorker()
    if (label === "html" || label === "handlebars" || label === "razor") return new htmlWorker()
    if (label === "typescript" || label === "javascript") return new tsWorker()
    return new editorWorker()
  },
}

// Use the locally bundled Monaco instead of the CDN copy.
loader.config({ monaco })


createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
