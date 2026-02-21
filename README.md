# 📱 Mobile Code Editor

A powerful, lightweight code editor built specifically for mobile devices. Code on-the-go with a full-featured Monaco editor, live HTML preview, and offline PWA support.

![Mobile Code Editor](https://img.shields.io/badge/PWA-Ready-blue) ![License](https://img.shields.io/badge/license-MIT-green) ![Built with](https://img.shields.io/badge/Built%20with-Vite-646CFF)

## ✨ Features

- 🎨 **Monaco Editor** - The same editor that powers VS Code
- 📁 **Multi-file Management** - Create, rename, delete, and organize files
- 👁️ **Live Preview** - Real-time HTML/CSS/JS rendering with split-screen view
- 💾 **Auto-save** - Never lose your work with IndexedDB persistence
- 📱 **PWA Support** - Install as a native app, works offline
- 🎯 **Mobile-optimized** - Custom keyboard toolbar for mobile coding
- 🔍 **Syntax Highlighting** - Support for JavaScript, HTML, CSS, TypeScript, Python, and more
- 📥 **Download Files** - Export your code to your device
- 🖱️ **Resizable Panes** - Drag to adjust editor and preview sizes
- ⌨️ **Keyboard Shortcuts** - Power-user features with Ctrl+S, Ctrl+N, etc.
- 🐛 **Console Output** - See logs, errors, and warnings from your code

## 🚀 Demo

**[Live Demo](https://github.com/codingrot17/mobile-code-editor)**

### Screenshots

| Editor View | Live Preview | Mobile View |
|------------|--------------|-------------|
| ![Editor](screenshots/editor.png) | ![Preview](screenshots/preview.png) | ![Mobile](screenshots/mobile.png) |

## 🛠️ Built With

- **[Vite](https://vitejs.dev/)** - Lightning-fast build tool
- **[Monaco Editor](https://microsoft.github.io/monaco-editor/)** - VS Code's editor
- **[LocalForage](https://localforage.github.io/localForage/)** - Offline storage
- **Vanilla JavaScript** - No framework overhead
- **Service Workers** - PWA and offline support

## 📦 Installation

### Prerequisites

- Node.js 16+ (or use Termux on Android)
- npm or yarn

### Clone & Install
```bash
# Clone the repository
git clone https://github.com/codingrot17/mobile-code-editor.git
cd mobile-code-editor

# Install dependencies
npm install

# Start development server
npm run dev
```

Visit `http://localhost:5173` in your browser.

### Build for Production
```bash
npm run build
npm run preview
```

## 📱 Mobile Development Setup (Termux)

This project was built entirely on Android using Termux! Here's how:
```bash
# In Termux
pkg install nodejs git
git clone https://github.com/codingrot17/mobile-code-editor.git
cd mobile-code-editor
npm install
npm run dev
```

Open in **Kiwi Browser** for best mobile experience.

## 🎯 Usage

### Basic Workflow

1. **Create a file** - Click the `+` button or press `Ctrl+N`
2. **Start coding** - Type in the Monaco editor
3. **See live preview** - For HTML files, preview renders automatically
4. **Save** - Auto-saves as you type, or press `Ctrl+S`
5. **Download** - Click the download button to export files

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+S` | Save file |
| `Ctrl+N` | New file |
| `Ctrl+R` | Refresh preview |
| `Double-click tab` | Rename file |
| `Right-click tab` | Context menu |

### Mobile Toolbar

Use the bottom toolbar to insert common coding characters:
- `( ) { } [ ]` - Brackets
- `;` - Semicolon
- `:` - Colon
- `Tab` - Indentation

## 🎨 Supported Languages

- JavaScript (.js, .jsx)
- TypeScript (.ts, .tsx)
- HTML (.html)
- CSS (.css)
- JSON (.json)
- Markdown (.md)
- Python (.py)

## 🔧 Configuration

### Custom Themes

Edit `main.js` to change the editor theme:
```javascript
editor = monaco.editor.create(document.getElementById('editor-container'), {
  theme: 'vs-dark', // Change to 'vs-light', 'hc-black', etc.
  // ... other options
});
```

### Add More Languages

The Monaco editor supports 70+ languages. To add more:
```javascript
import pythonWorker from 'monaco-editor/esm/vs/language/python/python.worker?worker';

self.MonacoEnvironment = {
  getWorker(_, label) {
    if (label === 'python') return new pythonWorker();
    // ... other workers
  }
};
```

## 📂 Project Structure
```
mobile-code-editor/
├── public/
│   ├── manifest.json      # PWA manifest
│   ├── sw.js              # Service worker
│   ├── icon-192.png       # App icon (small)
│   └── icon-512.png       # App icon (large)
├── index.html             # Main HTML
├── main.js                # Application logic
├── style.css              # Styles
├── vite.config.js         # Vite configuration
└── package.json           # Dependencies
```

## 🌟 Key Features Explained

### Live Preview System

The preview uses an iframe sandbox with console interception:
```javascript
// Console messages from iframe are captured
window.addEventListener('message', (e) => {
  if (e.data.type === 'console') {
    addConsoleLog(e.data.level, e.data.message);
  }
});
```

### File Persistence

Files are stored in IndexedDB using LocalForage:
```javascript
const storage = localforage.createInstance({
  name: 'mobile-code-editor'
});

await storage.setItem(`file-${id}`, fileData);
```

### PWA Installation

Service worker caches assets for offline use:
```javascript
const CACHE_NAME = 'mobile-code-editor-v1';
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
    .then(response => response || fetch(event.request))
  );
});
```

## 🤝 Contributing

Contributions are welcome! Here's how:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Ideas for Contributions

- [ ] Vim/Emacs keybindings
- [ ] Custom theme builder
- [ ] Git integration
- [ ] Folder/directory support
- [ ] Multi-cursor editing
- [ ] Code snippets library
- [ ] Collaborative editing (WebRTC)
- [ ] Export as ZIP
- [ ] Import from GitHub Gist

## 🐛 Known Issues

- Large files (>5MB) may cause performance issues
- Preview only supports client-side code (HTML/CSS/JS)
- Mobile keyboard may obscure code on small screens

## 📜 License

MIT License

Copyright (c) 2025 codingrot17

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## 🙏 Acknowledgments

- **Microsoft** for Monaco Editor
- **Anthropic** for Claude (helped with development)
- **Open source community** for inspiration

## 📞 Contact

**codingrot17** - [@codingrot001](https://codecapt-portfolio.vercel.app/)

Project Link: [https://github.com/codingrot17/mobile-code-editor](https://github.com/codingrot17/mobile-code-editor)

---

⭐ **If you found this helpful, consider giving it a star!** ⭐

Made with ❤️ for mobile developers