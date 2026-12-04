import React from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import Editor from '@monaco-editor/react'
import { readOnlyEditorOptions } from '../ui/styles'
import { defineEditorThemes } from '../JsonPathFinder/editorOptions'

interface ReadOnlyEditorPanelProps {
	title: string
	language: 'yaml' | 'json'
	value: string
	placeholder: string
	copied: boolean
	onCopy: () => void
	onDownload: () => void
	onClear: () => void
	copyTitle: string
	downloadTitle: string
	theme?: 'light' | 'dark'
}

export const ReadOnlyEditorPanel = React.memo(function ReadOnlyEditorPanel({
	title, language, value, placeholder,
	copied, onCopy, onDownload, onClear,
	copyTitle, downloadTitle, theme = 'light',
}: ReadOnlyEditorPanelProps) {
	return (
		<div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-[var(--card-shadow)]">
			<div className="flex shrink-0 flex-nowrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-3">
				<h2 className="truncate text-sm font-semibold text-[var(--text-primary)]">{title}</h2>
				<div className="flex shrink-0 items-center gap-1">
					<button
						type="button"
						className={`optical-center h-8 w-8 rounded-lg transition-colors duration-150 ${
							copied ? 'bg-[var(--app-accent-soft)] text-[var(--app-accent)]' : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
						}`}
						onClick={onCopy}
						title={copied ? 'Copied' : copyTitle}
						aria-label={copied ? 'Copied' : copyTitle}
					>
						{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
					</button>
					<button
						type="button"
						className="optical-center h-8 w-8 rounded-lg text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
						onClick={onDownload}
						title={downloadTitle}
						aria-label={downloadTitle}
					>
						<Download className="h-4 w-4" />
					</button>
					<button
						type="button"
						className="optical-center h-8 w-8 rounded-lg text-red-500 transition-colors duration-150 hover:bg-red-500/10"
						onClick={onClear}
						title="Clear"
						aria-label="Clear"
					>
						<Trash2 className="h-4 w-4" />
					</button>
				</div>
			</div>

			<div className="h-[28rem] flex-1 sm:h-[42rem] lg:h-auto lg:min-h-0">
				<Editor
					height="100%"
					language={language}
					theme={theme === 'dark' ? 'jpf-dark' : 'jpf-light'}
					beforeMount={defineEditorThemes}
					value={value || placeholder}
					options={readOnlyEditorOptions}
				/>
			</div>
		</div>
	)
})
