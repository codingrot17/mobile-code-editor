import "./style.css";
import localforage from "localforage";

// Import Monaco with worker setup
import * as monaco from "monaco-editor";
import editorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";
import jsonWorker from "monaco-editor/esm/vs/language/json/json.worker?worker";
import cssWorker from "monaco-editor/esm/vs/language/css/css.worker?worker";
import htmlWorker from "monaco-editor/esm/vs/language/html/html.worker?worker";
import tsWorker from "monaco-editor/esm/vs/language/typescript/ts.worker?worker";

// Configure Monaco workers
self.MonacoEnvironment = {
    getWorker(_, label) {
        if (label === "json") return new jsonWorker();
        if (label === "css" || label === "scss" || label === "less")
            return new cssWorker();
        if (label === "html" || label === "handlebars" || label === "razor")
            return new htmlWorker();
        if (label === "typescript" || label === "javascript")
            return new tsWorker();
        return new editorWorker();
    }
};

// ============================================
// STATE MANAGEMENT
// ============================================
let editor = null;
let currentFileId = null;
const files = new Map();

// ============================================
// STORAGE SETUP
// ============================================
const storage = localforage.createInstance({
    name: "mobile-code-editor"
});

// ============================================
// INITIALIZE EDITOR
// ============================================
async function initEditor() {
    editor = monaco.editor.create(document.getElementById("editor-container"), {
        value: "// Welcome to Mobile Code Editor\n// Start coding...\n",
        language: "javascript",
        theme: "vs-dark",
        fontSize: 14,
        minimap: { enabled: false },
        scrollbar: {
            verticalScrollbarSize: 8,
            horizontalScrollbarSize: 8
        },
        automaticLayout: true,
        tabSize: 2,
        wordWrap: "on"
    });

    // Auto-save on change
    editor.onDidChangeModelContent(() => {
        if (currentFileId) {
            const file = files.get(currentFileId);
            file.content = editor.getValue();
            saveFile(currentFileId);
        }
    });
}

// ============================================
// FILE MANAGEMENT
// ============================================
async function createFile(name = null) {
    const id = Date.now().toString();
    const fileName = name || `untitled-${files.size + 1}.js`;

    const file = {
        id,
        name: fileName,
        content: "",
        language: detectLanguage(fileName)
    };

    files.set(id, file);
    await storage.setItem(`file-${id}`, file);

    renderTabs();
    switchToFile(id);
}

async function deleteFile(fileId) {
    if (files.size === 1) {
        alert("Cannot delete the last file!");
        return;
    }

    const file = files.get(fileId);
    const confirmDelete = confirm(`Delete "${file.name}"?`);

    if (!confirmDelete) return;

    files.delete(fileId);
    await storage.removeItem(`file-${fileId}`);

    // Switch to another file
    if (currentFileId === fileId) {
        const nextFile = Array.from(files.values())[0];
        switchToFile(nextFile.id);
    } else {
        renderTabs();
    }
}

async function renameFile(fileId, newName) {
    const file = files.get(fileId);
    if (!file) return;

    file.name = newName;
    file.language = detectLanguage(newName);

    await saveFile(fileId);

    // Update Monaco language if this is the current file
    if (currentFileId === fileId && editor) {
        monaco.editor.setModelLanguage(editor.getModel(), file.language);
    }

    renderTabs();
}

function downloadFile(fileId) {
    const file = files.get(fileId);
    if (!file) return;

    const blob = new Blob([file.content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    URL.revokeObjectURL(url);
}

async function duplicateFile(fileId) {
    const original = files.get(fileId);
    if (!original) return;

    const newId = Date.now().toString();
    const baseName = original.name.replace(/\.[^/.]+$/, ""); // Remove extension
    const ext = original.name.match(/\.[^/.]+$/)?.[0] || "";
    const newName = `${baseName}-copy${ext}`;

    const file = {
        id: newId,
        name: newName,
        content: original.content,
        language: original.language
    };

    files.set(newId, file);
    await storage.setItem(`file-${newId}`, file);

    renderTabs();
    switchToFile(newId);
}

async function saveFile(fileId) {
    const file = files.get(fileId);
    if (file) {
        await storage.setItem(`file-${fileId}`, file);
    }
}

async function loadFiles() {
    const keys = await storage.keys();
    const fileKeys = keys.filter(k => k.startsWith("file-"));

    for (const key of fileKeys) {
        const file = await storage.getItem(key);
        files.set(file.id, file);
    }

    // Create default file if none exist
    if (files.size === 0) {
        await createFile("welcome.js");
    } else {
        renderTabs();
        const firstFile = Array.from(files.values())[0];
        switchToFile(firstFile.id);
    }
}

function switchToFile(fileId) {
    currentFileId = fileId;
    const file = files.get(fileId);

    if (file && editor) {
        const model = monaco.editor.createModel(file.content, file.language);
        editor.setModel(model);
    }

    renderTabs();

    function switchToFile(fileId) {
        currentFileId = fileId;
        const file = files.get(fileId);

        if (file && editor) {
            const model = monaco.editor.createModel(
                file.content,
                file.language
            );
            editor.setModel(model);
        }

        renderTabs();
        updatePreview(); // Add this line!
    }
}

function detectLanguage(fileName) {
    const ext = fileName.split(".").pop().toLowerCase();
    const langMap = {
        js: "javascript",
        ts: "typescript",
        html: "html",
        css: "css",
        json: "json",
        md: "markdown",
        py: "python",
        jsx: "javascript",
        tsx: "typescript"
    };
    return langMap[ext] || "plaintext";
}

// ============================================
// UI RENDERING
// ============================================
function renderTabs() {
    const container = document.getElementById("tabs-container");
    container.innerHTML = "";

    files.forEach((file, id) => {
        const tab = document.createElement("button");
        tab.className = "tab";
        tab.textContent = file.name;

        if (id === currentFileId) {
            tab.classList.add("active");
        }

        // Single click - switch file
        tab.addEventListener("click", () => switchToFile(id));

        // Double click - rename
        tab.addEventListener("dblclick", e => {
            e.stopPropagation();
            startRenaming(tab, id);
        });

        // Right click - context menu (mobile long press)
        tab.addEventListener("contextmenu", e => {
            e.preventDefault();
            showContextMenu(id, e);
        });

        container.appendChild(tab);
    });
}

function startRenaming(tabElement, fileId) {
    const file = files.get(fileId);
    if (!file) return;

    const input = document.createElement("input");
    input.type = "text";
    input.value = file.name;

    tabElement.textContent = "";
    tabElement.appendChild(input);
    tabElement.classList.add("editing");

    input.focus();
    input.select();

    const finishRename = async () => {
        const newName = input.value.trim();
        if (newName && newName !== file.name) {
            await renameFile(fileId, newName);
        } else {
            renderTabs();
        }
    };

    input.addEventListener("blur", finishRename);
    input.addEventListener("keydown", e => {
        if (e.key === "Enter") {
            finishRename();
        } else if (e.key === "Escape") {
            renderTabs();
        }
    });
}

function showContextMenu(fileId, event) {
    const menu = document.createElement("div");
    menu.style.cssText = `
    position: fixed;
    left: ${event.clientX}px;
    top: ${event.clientY}px;
    background: #252526;
    border: 1px solid #3e3e42;
    border-radius: 4px;
    padding: 4px 0;
    z-index: 1000;
    box-shadow: 0 4px 8px rgba(0,0,0,0.3);
  `;

    const actions = [
        {
            label: "Rename",
            action: () => {
                const tab = document.querySelector(".tab.active");
                if (tab) startRenaming(tab, fileId);
            }
        },
        { label: "Duplicate", action: () => duplicateFile(fileId) },
        { label: "Download", action: () => downloadFile(fileId) },
        { label: "Delete", action: () => deleteFile(fileId) }
    ];

    actions.forEach(({ label, action }) => {
        const item = document.createElement("div");
        item.textContent = label;
        item.style.cssText = `
      padding: 8px 16px;
      cursor: pointer;
      color: #cccccc;
      font-size: 13px;
    `;
        item.addEventListener(
            "mouseenter",
            () => (item.style.background = "#2a2d2e")
        );
        item.addEventListener(
            "mouseleave",
            () => (item.style.background = "transparent")
        );
        item.addEventListener("click", () => {
            action();
            menu.remove();
        });
        menu.appendChild(item);
    });

    document.body.appendChild(menu);

    const closeMenu = () => menu.remove();
    setTimeout(
        () => document.addEventListener("click", closeMenu, { once: true }),
        100
    );
}

// ============================================
// MOBILE TOOLBAR
// ============================================
function setupMobileToolbar() {
    const toolbar = document.getElementById("mobile-toolbar");

    toolbar.addEventListener("click", e => {
        if (e.target.classList.contains("toolbar-btn")) {
            const insert = e.target.dataset.insert;

            if (insert === "Tab") {
                editor.trigger("keyboard", "type", { text: "  " });
            } else {
                editor.trigger("keyboard", "type", { text: insert });
            }

            editor.focus();
        }
    });
}

// ============================================
// LIVE PREVIEW
// ============================================
let previewEnabled = true;
let previewTimeout = null;

function updatePreview() {
    if (!previewEnabled) return;

    const file = files.get(currentFileId);
    if (!file) return;

    // Only preview HTML files or files with HTML content
    const isHTML = file.language === "html" || file.content.includes("<html");

    if (!isHTML) {
        document.getElementById("preview-pane").classList.add("hidden");
        return;
    }

    document.getElementById("preview-pane").classList.remove("hidden");

    // Debounce preview updates
    clearTimeout(previewTimeout);
    previewTimeout = setTimeout(() => {
        renderPreview(file.content);
    }, 500);
}

function renderPreview(htmlContent) {
    const iframe = document.getElementById("preview-frame");
    const consoleOutput = document.getElementById("console-logs");

    // Inject console interceptor
    const wrappedContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body { margin: 0; padding: 16px; font-family: system-ui, -apple-system, sans-serif; }
      </style>
    </head>
    <body>
      <script>
        // Intercept console methods
        const originalConsole = {
          log: console.log,
          error: console.error,
          warn: console.warn,
          info: console.info
        };
        
        function sendToParent(type, args) {
          window.parent.postMessage({
            type: 'console',
            level: type,
            message: Array.from(args).map(arg => 
              typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
            ).join(' ')
          }, '*');
        }
        
        console.log = function(...args) {
          originalConsole.log(...args);
          sendToParent('log', args);
        };
        
        console.error = function(...args) {
          originalConsole.error(...args);
          sendToParent('error', args);
        };
        
        console.warn = function(...args) {
          originalConsole.warn(...args);
          sendToParent('warn', args);
        };
        
        console.info = function(...args) {
          originalConsole.info(...args);
          sendToParent('info', args);
        };
        
        // Catch runtime errors
        window.addEventListener('error', (e) => {
          sendToParent('error', [e.message + ' (Line ' + e.lineno + ')']);
        });
      </script>
      ${htmlContent}
    </body>
    </html>
  `;

    iframe.srcdoc = wrappedContent;
}

function addConsoleLog(level, message) {
    const consoleContainer = document.getElementById("console-logs");
    const logEntry = document.createElement("div");
    logEntry.className = `console-log ${level}`;
    logEntry.textContent = message;
    consoleContainer.appendChild(logEntry);
    consoleContainer.scrollTop = consoleContainer.scrollHeight;
}

// Listen for console messages from iframe
window.addEventListener("message", e => {
    if (e.data.type === "console") {
        addConsoleLog(e.data.level, e.data.message);
    }
});

// ============================================
// RESIZER
// ============================================
function setupResizer() {
    const resizer = document.getElementById("resizer");
    const editorPane = document.getElementById("editor-pane");
    const previewPane = document.getElementById("preview-pane");
    let isResizing = false;

    resizer.addEventListener("mousedown", e => {
        isResizing = true;
        resizer.classList.add("resizing");
        document.body.style.cursor = "col-resize";
        e.preventDefault();
    });

    document.addEventListener("mousemove", e => {
        if (!isResizing) return;

        const container = document.getElementById("split-container");
        const containerRect = container.getBoundingClientRect();
        const newWidth =
            ((e.clientX - containerRect.left) / containerRect.width) * 100;

        if (newWidth > 20 && newWidth < 80) {
            editorPane.style.flex = `0 0 ${newWidth}%`;
            previewPane.style.flex = `0 0 ${100 - newWidth}%`;
        }
    });

    document.addEventListener("mouseup", () => {
        if (isResizing) {
            isResizing = false;
            resizer.classList.remove("resizing");
            document.body.style.cursor = "default";
        }
    });

    // Touch support for mobile
    resizer.addEventListener("touchstart", e => {
        isResizing = true;
        resizer.classList.add("resizing");
    });

    document.addEventListener("touchmove", e => {
        if (!isResizing) return;

        const touch = e.touches[0];
        const container = document.getElementById("split-container");
        const containerRect = container.getBoundingClientRect();
        const newWidth =
            ((touch.clientX - containerRect.left) / containerRect.width) * 100;

        if (newWidth > 20 && newWidth < 80) {
            editorPane.style.flex = `0 0 ${newWidth}%`;
            previewPane.style.flex = `0 0 ${100 - newWidth}%`;
        }
    });

    document.addEventListener("touchend", () => {
        isResizing = false;
        resizer.classList.remove("resizing");
    });
}

// ============================================
// EVENT LISTENERS
// ============================================
document.getElementById("new-file-btn").addEventListener("click", () => {
    const fileName = prompt("File name:", `file-${files.size + 1}.js`);
    if (fileName) {
        createFile(fileName);
    }
});

document.getElementById("delete-btn").addEventListener("click", () => {
    if (currentFileId) {
        deleteFile(currentFileId);
    }
});

document.getElementById("download-btn").addEventListener("click", () => {
    if (currentFileId) {
        downloadFile(currentFileId);
    }
});

document.getElementById("refresh-preview").addEventListener("click", () => {
    document.getElementById("console-logs").innerHTML = "";
    updatePreview();
});

document.getElementById("toggle-preview").addEventListener("click", () => {
    previewEnabled = !previewEnabled;
    const previewPane = document.getElementById("preview-pane");
    const toggleBtn = document.getElementById("toggle-preview");

    if (previewEnabled) {
        previewPane.classList.remove("hidden");
        toggleBtn.textContent = "👁️";
        updatePreview();
    } else {
        previewPane.classList.add("hidden");
        toggleBtn.textContent = "🙈";
    }
});

document.getElementById("clear-console").addEventListener("click", () => {
    document.getElementById("console-logs").innerHTML = "";
});

// Keyboard shortcuts
document.addEventListener("keydown", e => {
    // Ctrl/Cmd + S = Save
    if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        if (currentFileId) {
            saveFile(currentFileId);
            showToast("✅ Saved!");
        }
    }

    // Ctrl/Cmd + N = New file
    if ((e.ctrlKey || e.metaKey) && e.key === "n") {
        e.preventDefault();
        const fileName = prompt("File name:", `file-${files.size + 1}.js`);
        if (fileName) createFile(fileName);
    }

    // Ctrl/Cmd + R = Refresh preview
    if ((e.ctrlKey || e.metaKey) && e.key === "r") {
        e.preventDefault();
        updatePreview();
    }
});

function showToast(message) {
    const toast = document.createElement("div");
    toast.textContent = message;
    toast.style.cssText = `
    position: fixed;
    bottom: 60px;
    left: 50%;
    transform: translateX(-50%);
    background: #007acc;
    color: white;
    padding: 8px 16px;
    border-radius: 4px;
    font-size: 14px;
    z-index: 1000;
    animation: fadeIn 0.3s, fadeOut 0.3s 2s;
  `;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2500);
}

// Add CSS animation
const style = document.createElement("style");
style.textContent = `
  @keyframes fadeIn {
    from { opacity: 0; transform: translateX(-50%) translateY(10px); }
    to { opacity: 1; transform: translateX(-50%) translateY(0); }
  }
  @keyframes fadeOut {
    from { opacity: 1; }
    to { opacity: 0; }
  }
`;
document.head.appendChild(style);

// ============================================
// INITIALIZE APP
// ============================================
async function init() {
    await initEditor();
    await loadFiles();
    setupMobileToolbar();
    setupResizer();

    // Listen for editor changes to update preview
    editor.onDidChangeModelContent(() => {
        if (currentFileId) {
            const file = files.get(currentFileId);
            file.content = editor.getValue();
            saveFile(currentFileId);
            updatePreview(); // Auto-update preview
        }
    });

    console.log("✅ Editor ready with live preview!");
}

init();

// ============================================
// PWA - SERVICE WORKER REGISTRATION
// ============================================
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker
            .register("/sw.js")
            .then(registration => {
                console.log(
                    "✅ Service Worker registered:",
                    registration.scope
                );
            })
            .catch(error => {
                console.log("❌ Service Worker registration failed:", error);
            });
    });
}

// ============================================
// PWA - INSTALL PROMPT
// ============================================
let deferredPrompt;

window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault();
    deferredPrompt = e;

    // Show install button
    showInstallPrompt();
});

function showInstallPrompt() {
    const installBtn = document.createElement("button");
    installBtn.id = "install-pwa-btn";
    installBtn.textContent = "📥 Install App";
    installBtn.style.cssText = `
    position: fixed;
    bottom: 80px;
    right: 20px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    border: none;
    padding: 12px 20px;
    border-radius: 25px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
    z-index: 1000;
    animation: slideIn 0.3s ease-out;
  `;

    installBtn.addEventListener("click", async () => {
        if (!deferredPrompt) return;

        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;

        console.log(`User response: ${outcome}`);

        if (outcome === "accepted") {
            showToast("🎉 App installed successfully!");
        }

        deferredPrompt = null;
        installBtn.remove();
    });

    document.body.appendChild(installBtn);
}

// Add slide-in animation
const pwaStyle = document.createElement("style");
pwaStyle.textContent = `
  @keyframes slideIn {
    from {
      transform: translateX(100px);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
`;
document.head.appendChild(pwaStyle);
