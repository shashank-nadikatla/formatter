import React from 'react'
import {
	Upload, CheckCircle2, Braces, AlignLeft,
	ArrowDownAZ, ArrowUpAZ, Download, Copy, Check, Search,
	FileCode2, Trash2, Minimize2,
} from 'lucide-react'
import { iconBtn } from '../ui/styles'
import { SlidingSegmented, SegmentedOption } from '../ui/SlidingSegmented'
import { ActionButton } from '../ui/ActionButton'

export type Mode = 'json' | 'xml'
export type RightPanel = 'paths' | 'yaml' | 'parsed'

export interface EditorToolbarVisualState {
	editorCopied: boolean
	rightPanel: RightPanel
	showXmlJson: boolean
}

export interface EditorToolbarSearch {
	value: string
	onChange: (v: string) => void
	onSubmit: () => void | boolean | Promise<void | boolean>
}

export interface EditorToolbarActions {
	onSwitchMode: (nextMode: Mode) => void
	onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void
	onValidate: () => void
	onFormat: () => void
	onCompact: () => void
	onSort: (order: 'asc' | 'desc') => void
	onCopy: () => void
	onDownload: () => void
	onClear: () => void
	onParseStringified: () => void
	onToYaml: () => void
	onXmlToJson: () => void
}

interface EditorToolbarProps {
	mode: Mode
	loading: boolean
	visualState: EditorToolbarVisualState
	search: EditorToolbarSearch
	actions: EditorToolbarActions
}

const MODE_OPTIONS: SegmentedOption<Mode>[] = [
	{ value: 'json', label: 'JSON' },
	{ value: 'xml', label: 'XML' },
]

export const EditorToolbar = React.memo(function EditorToolbar({
	mode, loading, visualState, search, actions,
}: EditorToolbarProps) {
	const { editorCopied, rightPanel, showXmlJson } = visualState

	return (
		<div className="flex flex-col gap-2.5 border-b border-[var(--border-hairline)] bg-[var(--surface-card)] px-3.5 py-3 sm:px-4">
			<div className="flex items-center justify-between gap-2">
				<SlidingSegmented
					options={MODE_OPTIONS}
					value={mode}
					onChange={actions.onSwitchMode}
					variant="segmented"
					size="sm"
					ariaLabel="Document format"
				/>

				<div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
					<label className={iconBtn} title="Upload file" aria-label="Upload file">
						<Upload className="h-4 w-4" />
						<input
							type="file"
							accept={mode === 'json' ? 'application/json,.json' : 'text/xml,.xml'}
							className="hidden"
							onChange={actions.onUpload}
						/>
					</label>

					<button
						type="button"
						className={iconBtn}
						disabled={loading}
						onClick={actions.onValidate}
						title="Validate"
						aria-label="Validate"
					>
						<CheckCircle2 className="h-4 w-4" />
					</button>

					<button
						type="button"
						className={iconBtn}
						disabled={loading}
						onClick={actions.onCompact}
						title="Compact"
						aria-label="Compact"
					>
						<Minimize2 className="h-4 w-4" />
					</button>

					<button
						type="button"
						className={iconBtn}
						disabled={loading}
						onClick={actions.onFormat}
						title="Format"
						aria-label="Format"
					>
						<AlignLeft className="h-4 w-4" />
					</button>

					{mode === 'json' && (
						<>
							<button
								type="button"
								className={iconBtn}
								disabled={loading}
								onClick={() => actions.onSort('asc')}
								title="Sort keys A–Z"
								aria-label="Sort keys A–Z"
							>
								<ArrowDownAZ className="h-4 w-4" />
							</button>
							<button
								type="button"
								className={iconBtn}
								disabled={loading}
								onClick={() => actions.onSort('desc')}
								title="Sort keys Z–A"
								aria-label="Sort keys Z–A"
							>
								<ArrowUpAZ className="h-4 w-4" />
							</button>
						</>
					)}

					<button
						type="button"
						className={`${iconBtn} ${editorCopied ? '!bg-[var(--app-accent-soft)] !text-[var(--app-accent)]' : ''}`}
						onClick={actions.onCopy}
						title={editorCopied ? 'Copied' : 'Copy'}
						aria-label={editorCopied ? 'Copied' : 'Copy'}
					>
						{editorCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
					</button>

					<button
						type="button"
						className={iconBtn}
						onClick={actions.onDownload}
						title="Download"
						aria-label="Download"
					>
						<Download className="h-4 w-4" />
					</button>

					<button
						type="button"
						className={`${iconBtn} !text-red-500 hover:!bg-red-500/10`}
						onClick={actions.onClear}
						title="Clear"
						aria-label="Clear"
					>
						<Trash2 className="h-4 w-4" />
					</button>

					{mode === 'json' && (
						<>
							<div className="mx-1 h-4 w-px shrink-0 bg-[var(--border-hairline)]" />
							<button
								type="button"
								className={`${iconBtn} ${rightPanel === 'parsed' ? '!bg-[var(--app-accent-soft)] !text-[var(--app-accent)]' : ''}`}
								disabled={loading}
								onClick={actions.onParseStringified}
								title="Unescape JSON"
								aria-label="Unescape JSON"
							>
								<Braces className="h-4 w-4" />
							</button>
							<button
								type="button"
								className={`${iconBtn} ${rightPanel === 'yaml' ? '!bg-[var(--app-accent-soft)] !text-[var(--app-accent)]' : ''}`}
								disabled={loading}
								onClick={actions.onToYaml}
								title="Convert to YAML"
								aria-label="Convert to YAML"
							>
								<FileCode2 className="h-4 w-4" />
							</button>
						</>
					)}

					{mode === 'xml' && (
						<>
							<div className="mx-1 h-4 w-px shrink-0 bg-[var(--border-hairline)]" />
							<button
								type="button"
								className={`${iconBtn} ${showXmlJson ? '!bg-[var(--app-accent-soft)] !text-[var(--app-accent)]' : ''}`}
								disabled={loading}
								onClick={actions.onXmlToJson}
								title="Convert to JSON"
								aria-label="Convert to JSON"
							>
								<Braces className="h-4 w-4" />
							</button>
						</>
					)}
				</div>
			</div>

			{mode === 'json' && (
				<div className="flex items-center gap-2">
					<div className="relative flex flex-1 items-center">
						<Search className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--text-tertiary)]" />
						<input
							type="text"
							className="h-9 w-full rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] pr-3.5 pl-9 font-mono text-[13px] text-[var(--text-primary)] placeholder:font-sans placeholder:text-[var(--text-tertiary)] transition-colors focus:border-[var(--app-accent)] focus:bg-[var(--surface-card)] focus:outline-none focus:ring-2 focus:ring-[var(--app-accent)]/20"
							placeholder="Search by key name…"
							value={search.value}
							onChange={e => search.onChange(e.target.value)}
							onKeyDown={e => {
								if (e.key === 'Enter') {
									e.preventDefault()
									void search.onSubmit()
								}
							}}
						/>
					</div>
					<ActionButton
						label="Find"
						icon={<Search className="h-3.5 w-3.5" />}
						onClick={search.onSubmit}
						disabled={loading}
						ariaLabel="Find matching paths"
					/>
				</div>
			)}
		</div>
	)
})
