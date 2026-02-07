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

// Keyboard shortcuts
document.addEventListener("keydown", e => {
    // Ctrl/Cmd + S = Save (already auto-saves, but give feedback)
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

    console.log("✅ Editor ready!");
}

init();
