import { defineConfig } from "vite";

export default defineConfig({
    publicDir: "public",
    optimizeDeps: {
        include: ["monaco-editor"]
    },
    build: {
        target: "esnext",
        rollupOptions: {
            output: {
                manualChunks: {
                    monaco: ["monaco-editor"]
                }
            }
        }
    }
});
