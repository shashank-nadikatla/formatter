import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
	plugins: [react(), tailwindcss()],
	server: {
		port: 5173,
		strictPort: true,
	},
	build: {
		target: 'es2022',
		sourcemap: false,
		rollupOptions: {
			output: {
				manualChunks: (id) => {
					if (id.includes('monaco-editor') || id.includes('@monaco-editor/react')) return 'monaco'
					if (id.includes('react-dom') || /[\\/]react[\\/]/.test(id)) return 'react'
					if (id.includes('lucide-react')) return 'icons'
					return undefined
				},
			},
		},
	},
})
