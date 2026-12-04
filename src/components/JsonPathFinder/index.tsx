import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import { Sun, Moon } from 'lucide-react'
import { normalizeKey, SearchMatch } from '../../utils/findPaths'
import { useJsonWorker } from '../../hooks/useJsonWorker'
import { useTransientFlag } from '../../hooks/useTransientFlag'
import { Toast } from '../ui/Toast'
import { DownloadModal } from '../ui/DownloadModal'
import { ErrorBoundary } from '../ui/ErrorBoundary'
import { SlidingSegmented, SegmentedOption } from '../ui/SlidingSegmented'
import {
	EditorToolbar, Mode, RightPanel,
	EditorToolbarActions, EditorToolbarSearch, EditorToolbarVisualState,
} from '../Editor/EditorToolbar'
import { ResultsPanel } from '../Panels/ResultsPanel'
import { YamlPanel } from '../Panels/YamlPanel'
import { JsonOutputPanel } from '../Panels/JsonOutputPanel'
import { EDITOR_OPTIONS, defineEditorThemes } from './editorOptions'
import { useToast } from './useToast'
import { useEditorRefs } from './useEditorRefs'
import { useEditorActions } from './useEditorActions'
import { useEditorMount, DocStats } from './useEditorMount'
import { useFileUpload } from './useFileUpload'
import { useDownload } from './useDownload'
import { useRightPanel } from './useRightPanel'

type ThemeMode = 'light' | 'dark'

const THEME_STORAGE_KEY = 'jpf-theme'

function getInitialTheme(): ThemeMode {
	try {
		const saved = localStorage.getItem(THEME_STORAGE_KEY)
		if (saved === 'dark' || saved === 'light') return saved
	} catch {
		// ignore storage errors
	}
	return 'light'
}

function formatBytes(bytes: number): string {
	if (bytes <= 0) return '0 B'
	if (bytes < 1024) return `${bytes} B`
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
	return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function JsonPathFinder() {
	const send = useJsonWorker()
	const refs = useEditorRefs()
	const { toast, showToast, clearToast } = useToast()

	const modeRef = useRef<Mode>('json')

	const [loading,        setLoading]        = useState(false)
	const [mode,           setMode]           = useState<Mode>('json')
	const [searchKey,      setSearchKey]      = useState('')
	const [resultKey,      setResultKey]      = useState('')
	const [resultMatches,  setResultMatches]  = useState<SearchMatch[]>([])
	const [expandedIdx,    setExpandedIdx]    = useState<number | null>(null)
	const [editorError,    setEditorError]    = useState('')
	const [docStats,       setDocStats]       = useState<DocStats>({ bytes: 0, lines: 1 })
	const [theme,          setTheme]          = useState<ThemeMode>(getInitialTheme)

	useEffect(() => {
		document.documentElement.classList.toggle('dark', theme === 'dark')
		try {
			localStorage.setItem(THEME_STORAGE_KEY, theme)
		} catch {
			// ignore storage errors
		}
	}, [theme])

	const themeOptions = useMemo<SegmentedOption<ThemeMode>[]>(() => [
		{ value: 'light', ariaLabel: 'Light mode', icon: <Sun className="h-3.5 w-3.5" /> },
		{ value: 'dark', ariaLabel: 'Dark mode', icon: <Moon className="h-3.5 w-3.5" /> },
	], [])

	const [editorCopied, flashEditorCopied] = useTransientFlag()

	const actions = useEditorActions({
		send, showToast, refs, setEditorError, setLoading,
		resultKey, setResultMatches, setExpandedIdx,
	})

	const handleFileChange = useFileUpload({ send, showToast, refs, modeRef, setLoading })

	const right = useRightPanel({
		send, showToast, refs, setLoading,
		openDownloadModal: (source) => download.openDownloadModal(source),
	})

	const download = useDownload({
		syncTextRef: refs.syncTextRef, modeRef,
		yamlOutput: right.yamlOutput, jsonOutput: right.jsonOutput,
		showToast,
	})

	const onEditorMount = useEditorMount({
		refs, modeRef, setEditorError,
		handleJsonAction: actions.handleJsonAction,
		handleXmlFormat:  actions.handleXmlFormat,
		onStatsChange:    setDocStats,
	})

	const handleFind = useCallback(async () => {
		const key = normalizeKey(searchKey)
		if (!key) {
			setResultKey('')
			setResultMatches([])
			setExpandedIdx(null)
			return false
		}
		const text = refs.syncTextRef()
		setLoading(true)
		try {
			const res = await send({ type: 'find' as const, text, key })
			if (!res.ok) { showToast('error', res.error); return false }
			if (res.type === 'find' && 'matches' in res) {
				setResultKey(key)
				setResultMatches(res.matches)
				setExpandedIdx(null)
				right.setRightPanel('paths')
				return true
			}
			return false
		} finally { setLoading(false) }
	}, [searchKey, refs, send, showToast, right])

	const handleCopyEditor = useCallback(() => {
		const text = refs.syncTextRef()
		if (!text.trim()) return
		navigator.clipboard.writeText(text)
		flashEditorCopied()
		showToast('success', 'Copied to clipboard')
	}, [refs, showToast, flashEditorCopied])

	const switchMode = useCallback((next: Mode) => {
		if (next === mode) return
		modeRef.current = next
		setMode(next)
		clearToast()
		right.resetForModeSwitch()
		setEditorError('')
	}, [mode, clearToast, right])

	const onToolbarValidate = useCallback(
		() => { mode === 'json' ? actions.handleJsonAction('validate') : actions.handleXmlValidate() },
		[mode, actions],
	)
	const onToolbarCompact = useCallback(
		() => { mode === 'json' ? actions.handleJsonAction('compact') : actions.handleXmlCompact() },
		[mode, actions],
	)
	const onToolbarFormat = useCallback(
		() => {
			if (mode === 'json') return actions.handleJsonAction('format')
			actions.handleXmlFormat()
			return undefined
		},
		[mode, actions],
	)
	const onToolbarSort = useCallback(
		(order: 'asc' | 'desc') => { actions.handleJsonAction('sort', order) },
		[actions],
	)
	const onToolbarDownload = useCallback(() => download.openDownloadModal('editor'), [download])
	const onToolbarClear    = useCallback(() => refs.updateEditorContent(''), [refs])

	const toolbarActions = useMemo<EditorToolbarActions>(() => ({
		onSwitchMode:       switchMode,
		onUpload:           handleFileChange,
		onValidate:         onToolbarValidate,
		onFormat:           onToolbarFormat,
		onCompact:          onToolbarCompact,
		onSort:             onToolbarSort,
		onCopy:             handleCopyEditor,
		onDownload:         onToolbarDownload,
		onClear:            onToolbarClear,
		onParseStringified: right.handleParseStringified,
		onToYaml:           right.handleToYaml,
		onXmlToJson:        right.handleXmlToJson,
	}), [
		switchMode, handleFileChange,
		onToolbarValidate, onToolbarFormat, onToolbarCompact, onToolbarSort,
		handleCopyEditor, onToolbarDownload, onToolbarClear,
		right.handleParseStringified, right.handleToYaml, right.handleXmlToJson,
	])

	const toolbarSearch = useMemo<EditorToolbarSearch>(() => ({
		value: searchKey, onChange: setSearchKey, onSubmit: handleFind,
	}), [searchKey, handleFind])

	const toolbarVisualState = useMemo<EditorToolbarVisualState>(() => ({
		editorCopied, rightPanel: right.rightPanel, showXmlJson: right.showXmlJson,
	}), [editorCopied, right.rightPanel, right.showXmlJson])

	const rightTabOptions = useMemo<SegmentedOption<RightPanel>[]>(() => [
		{ value: 'paths', label: 'Paths', count: resultKey ? resultMatches.length : undefined },
		{ value: 'yaml', label: 'YAML' },
		{ value: 'parsed', label: 'Unescaped' },
	], [resultKey, resultMatches.length])

	const handleRightTabChange = useCallback((next: RightPanel) => {
		if (next === 'yaml' && !right.yamlOutput) {
			void right.handleToYaml()
			return
		}
		if (next === 'parsed' && !right.jsonOutput) {
			right.handleParseStringified()
			return
		}
		right.setRightPanel(next)
	}, [right])

	return (
		<>
			<Toast toast={toast} />

			<DownloadModal
				open={download.showDownload}
				name={download.downloadName}
				onNameChange={download.setDownloadName}
				onCancel={download.cancelDownload}
				onConfirm={download.confirmDownload}
			/>

			<header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--surface-header)] backdrop-blur-md">
				<div className="flex w-full flex-col gap-2.5 px-4 py-2.5 sm:flex-row sm:flex-nowrap sm:items-center sm:justify-between sm:gap-4 sm:px-6 sm:py-3">
					<div className="flex min-w-0 flex-nowrap items-center justify-between gap-3">
						<div className="flex min-w-0 flex-nowrap items-center gap-3">
							<div className="optical-center h-9 w-9 shrink-0 rounded-xl bg-[var(--app-accent)] shadow-[0_2px_6px_rgba(0,113,227,0.28)]">
								<svg className="h-5 w-5 text-white" viewBox="0 0 24 24" fill="none" aria-hidden="true">
									<path
										d="M9 5.5C7.3 5.5 6.5 6.3 6.5 8v2.2c0 1-.5 1.6-1.5 1.8 1 .2 1.5.8 1.5 1.8V16c0 1.7.8 2.5 2.5 2.5"
										stroke="currentColor"
										strokeWidth="2"
										strokeLinecap="round"
										strokeLinejoin="round"
									/>
									<path
										d="M15 5.5c1.7 0 2.5.8 2.5 2.5v2.2c0 1 .5 1.6 1.5 1.8-1 .2-1.5.8-1.5 1.8V16c0 1.7-.8 2.5-2.5 2.5"
										stroke="currentColor"
										strokeWidth="2"
										strokeLinecap="round"
										strokeLinejoin="round"
									/>
								</svg>
							</div>
							<h1 className="truncate text-base font-semibold tracking-tight text-[var(--text-primary)] sm:text-lg">
								Formatter &amp; Path Finder
							</h1>
						</div>

						<div className="shrink-0 sm:hidden">
							<SlidingSegmented
								options={themeOptions}
								value={theme}
								onChange={setTheme}
								variant="segmented"
								size="sm"
								ariaLabel="Color theme"
							/>
						</div>
					</div>

					<div className="flex shrink-0 items-center gap-2.5">
						{/* 3-card horizontal summary row (never wraps on mobile) */}
						<div className="grid flex-1 grid-cols-3 gap-2 sm:flex-none sm:gap-2.5">
							<div className="min-w-0 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/80 px-3 py-1.5 sm:min-w-[5.5rem]">
								<p className="truncate text-[10px] font-medium text-[var(--text-secondary)]">Size</p>
								<p className="truncate text-xs font-semibold text-[var(--text-primary)] tabular-nums sm:text-[13px]">
									{formatBytes(docStats.bytes)}
								</p>
							</div>
							<div className="min-w-0 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/80 px-3 py-1.5 sm:min-w-[5.5rem]">
								<p className="truncate text-[10px] font-medium text-[var(--text-secondary)]">Lines</p>
								<p className="truncate text-xs font-semibold text-[var(--text-primary)] tabular-nums sm:text-[13px]">
									{docStats.lines.toLocaleString()}
								</p>
							</div>
							<div className="min-w-0 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/80 px-3 py-1.5 sm:min-w-[5.5rem]">
								<p className="truncate text-[10px] font-medium text-[var(--text-secondary)]">Matches</p>
								<p className="truncate text-xs font-semibold text-[var(--text-primary)] tabular-nums sm:text-[13px]">
									{resultKey ? resultMatches.length.toLocaleString() : '—'}
								</p>
							</div>
						</div>

						<div className="hidden shrink-0 sm:block">
							<SlidingSegmented
								options={themeOptions}
								value={theme}
								onChange={setTheme}
								variant="segmented"
								size="sm"
								ariaLabel="Color theme"
							/>
						</div>
					</div>
				</div>
			</header>

			<main className="w-full px-4 py-4 sm:px-6 sm:py-5">
				{/* Main workspace grid */}
				<div className={`grid w-full grid-cols-1 gap-5 ${(mode === 'json' || right.showXmlJson) ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]' : ''}`}>
					<div className="flex h-[32rem] flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-[var(--card-shadow)] sm:h-[40rem] lg:h-[calc(100dvh-9rem)] lg:min-h-[38rem]">
					<EditorToolbar
						mode={mode}
						loading={loading}
						visualState={toolbarVisualState}
						search={toolbarSearch}
						actions={toolbarActions}
					/>

					<div className="relative flex min-h-0 flex-1 flex-col">
						<div className="relative min-h-0 flex-1">
							{loading && (
								<div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[var(--surface-card)]/75 backdrop-blur-sm">
									<div className="h-7 w-7 animate-spin rounded-full border-[3px] border-[var(--border-hairline)] border-t-[var(--app-accent)]" />
									<span className="text-xs font-medium text-[var(--text-secondary)]">Working…</span>
								</div>
							)}
							<Editor
								height="100%"
								language={mode}
								theme={theme === 'dark' ? 'jpf-dark' : 'jpf-light'}
								beforeMount={defineEditorThemes}
								onMount={onEditorMount}
								options={EDITOR_OPTIONS}
							/>
						</div>

						{editorError && (
							<div
								className="shrink-0 border-t border-red-500/25 bg-red-500/10 px-4 py-2.5 font-mono text-xs text-red-600 dark:text-red-300"
								role="alert"
							>
								{editorError}
							</div>
						)}
					</div>
				</div>

				{mode === 'json' && (
					<div className="flex flex-col gap-3 lg:h-[calc(100dvh-9rem)] lg:min-h-[38rem]">
						<div className="flex shrink-0 items-center justify-between">
							<SlidingSegmented
								options={rightTabOptions}
								value={right.rightPanel}
								onChange={handleRightTabChange}
								variant="segmented"
								size="sm"
								ariaLabel="Output view"
							/>
						</div>

						{right.rightPanel === 'yaml' ? (
							<ErrorBoundary label="YAML">
								<YamlPanel
									yamlOutput={right.yamlOutput}
									yamlCopied={right.yamlCopied}
									onCopy={right.handleCopyYaml}
									onDownload={right.handleDownloadYaml}
									onClear={right.clearYaml}
									theme={theme}
								/>
							</ErrorBoundary>
						) : right.rightPanel === 'parsed' ? (
							<ErrorBoundary label="Unescaped JSON">
								<JsonOutputPanel
									jsonOutput={right.jsonOutput}
									jsonCopied={right.jsonCopied}
									onCopy={right.handleCopyJson}
									onDownload={right.handleDownloadJson}
									onClear={right.clearParsedJson}
									title="Unescaped JSON"
									theme={theme}
								/>
							</ErrorBoundary>
						) : (
							<ErrorBoundary label="Results">
								<ResultsPanel
									resultKey={resultKey}
									resultCount={resultMatches.length}
									resultMatches={resultMatches}
									expandedIdx={expandedIdx}
									setExpandedIdx={setExpandedIdx}
								/>
							</ErrorBoundary>
						)}
					</div>
				)}

				{mode === 'xml' && right.showXmlJson && (
					<div className="flex flex-col lg:h-[calc(100dvh-9rem)] lg:min-h-[38rem]">
						<ErrorBoundary label="XML to JSON">
							<JsonOutputPanel
								jsonOutput={right.jsonOutput}
								jsonCopied={right.jsonCopied}
								onCopy={right.handleCopyJson}
								onDownload={right.handleDownloadJson}
								onClear={right.clearXmlJson}
								theme={theme}
							/>
						</ErrorBoundary>
					</div>
				)}
				</div>
			</main>
		</>
	)
}
