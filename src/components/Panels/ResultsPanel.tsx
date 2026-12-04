import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronRight, Check, Copy } from 'lucide-react'
import { SearchMatch } from '../../utils/findPaths'
import { COPY_FLAG_MS } from '../../constants'
import { SlidingSegmented, SegmentedOption } from '../ui/SlidingSegmented'
import { CustomCheckbox } from '../ui/CustomCheckbox'

type MatchFilter = 'all' | 'values' | 'objects'

interface ResultsPanelProps {
	resultKey: string
	resultCount: number
	resultMatches: SearchMatch[]
	expandedIdx: number | null
	setExpandedIdx: (idx: number | null) => void
}

function getValueKind(value: unknown): { label: string; isObject: boolean; isSelectable: boolean } {
	if (value === null) return { label: 'null', isObject: false, isSelectable: false }
	if (Array.isArray(value)) return { label: `array (${value.length})`, isObject: true, isSelectable: value.length > 0 }
	if (typeof value === 'object') return { label: `object (${Object.keys(value as Record<string, unknown>).length})`, isObject: true, isSelectable: Object.keys(value as Record<string, unknown>).length > 0 }
	if (typeof value === 'string') return { label: 'text', isObject: false, isSelectable: value.length > 0 }
	if (typeof value === 'number') return { label: 'number', isObject: false, isSelectable: true }
	if (typeof value === 'boolean') return { label: 'boolean', isObject: false, isSelectable: true }
	return { label: typeof value, isObject: false, isSelectable: false }
}

function formatPreview(value: unknown): string {
	if (value === null) return 'null'
	if (typeof value === 'object') {
		const str = JSON.stringify(value)
		return str.length > 72 ? `${str.slice(0, 72)}…` : str
	}
	const str = String(value)
	return str.length > 72 ? `${str.slice(0, 72)}…` : str
}

export const ResultsPanel = React.memo(function ResultsPanel({
	resultKey,
	resultCount,
	resultMatches,
	setExpandedIdx,
}: ResultsPanelProps) {
	const [copiedIdx, setCopiedIdx] = useState<number | null>(null)
	const [copiedPathIdx, setCopiedPathIdx] = useState<number | null>(null)
	const [copiedSelected, setCopiedSelected] = useState(false)
	const [filter, setFilter] = useState<MatchFilter>('all')
	const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set())
	const [expandedIndices, setExpandedIndices] = useState<Set<number>>(new Set())

	const valueTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
	const pathTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
	const selectedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

	useEffect(() => () => {
		if (valueTimerRef.current) clearTimeout(valueTimerRef.current)
		if (pathTimerRef.current) clearTimeout(pathTimerRef.current)
		if (selectedTimerRef.current) clearTimeout(selectedTimerRef.current)
	}, [])

	useEffect(() => {
		setSelectedPaths(new Set())
		setExpandedIndices(new Set())
		setFilter('all')
	}, [resultKey, resultMatches])

	const counts = useMemo(() => {
		let objects = 0
		let values = 0
		for (const m of resultMatches) {
			if (m.value !== null && typeof m.value === 'object') objects += 1
			else values += 1
		}
		return { all: resultMatches.length, values, objects }
	}, [resultMatches])

	const filterOptions = useMemo<SegmentedOption<MatchFilter>[]>(() => [
		{ value: 'all', label: 'All', count: counts.all },
		{ value: 'values', label: 'Values', count: counts.values },
		{ value: 'objects', label: 'Objects', count: counts.objects },
	], [counts])

	const filteredMatches = useMemo(() => {
		return resultMatches
			.map((match, originalIdx) => ({ match, originalIdx }))
			.filter(({ match }) => {
				if (filter === 'all') return true
				const isObj = match.value !== null && typeof match.value === 'object'
				return filter === 'objects' ? isObj : !isObj
			})
	}, [resultMatches, filter])

	const handleCopy = useCallback((idx: number, value: unknown) => {
		const text = typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)
		navigator.clipboard.writeText(text)
		setCopiedIdx(idx)
		if (valueTimerRef.current) clearTimeout(valueTimerRef.current)
		valueTimerRef.current = setTimeout(() => {
			setCopiedIdx(null)
			valueTimerRef.current = null
		}, COPY_FLAG_MS)
	}, [])

	const handleCopyPath = useCallback((idx: number, path: string) => {
		navigator.clipboard.writeText(path)
		setCopiedPathIdx(idx)
		if (pathTimerRef.current) clearTimeout(pathTimerRef.current)
		pathTimerRef.current = setTimeout(() => {
			setCopiedPathIdx(null)
			pathTimerRef.current = null
		}, COPY_FLAG_MS)
	}, [])

	const toggleSelectPath = useCallback((path: string, checked: boolean) => {
		setSelectedPaths(prev => {
			const next = new Set(prev)
			if (checked) next.add(path)
			else next.delete(path)
			return next
		})
	}, [])

	const allExpanded = useMemo(() => {
		if (filteredMatches.length === 0) return false
		return filteredMatches.every(({ originalIdx }) => expandedIndices.has(originalIdx))
	}, [filteredMatches, expandedIndices])

	const toggleRowExpand = useCallback((idx: number) => {
		setExpandedIndices(prev => {
			const next = new Set(prev)
			if (next.has(idx)) next.delete(idx)
			else next.add(idx)
			return next
		})
		setExpandedIdx(null)
	}, [setExpandedIdx])

	const toggleExpandAll = useCallback(() => {
		setExpandedIndices(prev => {
			const next = new Set(prev)
			if (allExpanded) {
				for (const { originalIdx } of filteredMatches) next.delete(originalIdx)
			} else {
				for (const { originalIdx } of filteredMatches) next.add(originalIdx)
			}
			return next
		})
		setExpandedIdx(null)
	}, [allExpanded, filteredMatches, setExpandedIdx])

	const handleCopySelected = useCallback(() => {
		if (selectedPaths.size === 0) return
		navigator.clipboard.writeText(Array.from(selectedPaths).join('\n'))
		setCopiedSelected(true)
		if (selectedTimerRef.current) clearTimeout(selectedTimerRef.current)
		selectedTimerRef.current = setTimeout(() => {
			setCopiedSelected(false)
			selectedTimerRef.current = null
		}, COPY_FLAG_MS)
	}, [selectedPaths])

	return (
		<div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] shadow-[var(--card-shadow)]">
			<div className="flex shrink-0 flex-nowrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-3">
				<div className="flex min-w-0 items-center gap-2">
					<h2 className="truncate text-sm font-semibold text-[var(--text-primary)]">Matched paths</h2>
					{resultKey && (
						<span className="optical-center shrink-0 rounded-full bg-[var(--app-accent-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--app-accent)] tabular-nums">
							{resultCount}
						</span>
					)}
				</div>

				<div className="flex shrink-0 items-center gap-2">
					{selectedPaths.size > 0 && (
						<button
							type="button"
							onClick={handleCopySelected}
							className="optical-center h-7 gap-1.5 rounded-full bg-[var(--app-accent-soft)] px-3 text-xs font-medium text-[var(--app-accent)] transition-colors hover:opacity-90"
						>
							{copiedSelected ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
							<span>{copiedSelected ? 'Copied' : 'Copy selected'}</span>
							<span className="tabular-nums font-normal opacity-70">{selectedPaths.size}</span>
						</button>
					)}
					{resultKey && filteredMatches.length > 0 && (
						<button
							type="button"
							onClick={toggleExpandAll}
							title={allExpanded ? 'Collapse all values' : 'Expand all values'}
							aria-label={allExpanded ? 'Collapse all values' : 'Expand all values'}
							className={`optical-center h-7 w-7 rounded-lg transition-colors duration-150 ${
								allExpanded
									? 'bg-[var(--app-accent-soft)] text-[var(--app-accent)]'
									: 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
							}`}
						>
							<ChevronRight
								className={`h-4 w-4 transition-transform duration-200 ${allExpanded ? 'rotate-90' : ''}`}
							/>
						</button>
					)}
				</div>
			</div>

			{resultKey && resultMatches.length > 0 && (
				<div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60 px-4 py-2">
					<SlidingSegmented
						options={filterOptions}
						value={filter}
						onChange={setFilter}
						variant="tinted"
						size="sm"
						ariaLabel="Filter matched paths"
					/>
				</div>
			)}

			<div className="smooth-scroll-list flex min-h-[20rem] max-h-[calc(100dvh-20rem)] flex-1 flex-col divide-y divide-[var(--border-hairline)] overflow-y-auto pb-6 lg:min-h-0 lg:max-h-none">
				{resultKey ? (
					filteredMatches.length > 0 ? (
						filteredMatches.map(({ match: m, originalIdx }) => {
							const kind = getValueKind(m.value)
							const isExpanded = expandedIndices.has(originalIdx)
							const isChecked = selectedPaths.has(m.path)

							return (
								<div key={`${originalIdx}-${m.path}`} className="shrink-0">
									<div className="flex flex-col gap-1.5 px-4 py-3 transition-colors duration-150 hover:bg-[var(--surface-hover)]/60">
										<div className="flex w-full items-center gap-2.5">
											{kind.isSelectable && (
												<CustomCheckbox
													checked={isChecked}
													onChange={checked => toggleSelectPath(m.path, checked)}
													ariaLabel={`Select path ${m.path}`}
												/>
											)}

											<span className="optical-center h-6 min-w-6 shrink-0 rounded-md bg-[var(--surface-subtle)] px-1.5 text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
												{originalIdx + 1}
											</span>

											<button
												type="button"
												className="min-w-0 flex-1 truncate text-left font-mono text-[13px] font-medium text-[var(--text-primary)]"
												onClick={() => toggleRowExpand(originalIdx)}
											>
												{m.path}
											</button>

											<div className="flex shrink-0 items-center gap-1">
												<span className="optical-center hidden rounded-full bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] sm:inline-flex">
													{kind.label}
												</span>
												<button
													type="button"
													className={`optical-center h-7 w-7 rounded-lg transition-colors duration-150 ${
														copiedPathIdx === originalIdx
															? 'bg-[var(--app-accent-soft)] text-[var(--app-accent)]'
															: 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
													}`}
													onClick={() => handleCopyPath(originalIdx, m.path)}
													title={copiedPathIdx === originalIdx ? 'Copied' : 'Copy path'}
													aria-label={copiedPathIdx === originalIdx ? 'Copied' : 'Copy path'}
												>
													{copiedPathIdx === originalIdx ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
												</button>
												<button
													type="button"
													className="optical-center h-7 w-7 rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
													onClick={() => toggleRowExpand(originalIdx)}
													aria-label={isExpanded ? 'Collapse value' : 'Expand value'}
												>
													<ChevronRight
														className={`h-4 w-4 transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}
													/>
												</button>
											</div>
										</div>

										<div className="flex w-full items-center justify-between gap-2 pl-0.5 sm:hidden">
											<span className="optical-center rounded-full bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
												{kind.label}
											</span>
											<span className="min-w-0 truncate font-mono text-xs text-[var(--text-secondary)]">
												{formatPreview(m.value)}
											</span>
										</div>
									</div>

									{isExpanded && (
										<div className="border-t border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60 px-4 py-3.5">
											<div className="flex items-start gap-2">
												<div className="min-w-0 flex-1 overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3">
													<pre className="font-mono text-xs leading-relaxed text-[var(--text-primary)]">
														{typeof m.value === 'object' ? JSON.stringify(m.value, null, 2) : String(m.value)}
													</pre>
												</div>
												<button
													type="button"
													className={`optical-center h-8 w-8 shrink-0 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] transition-colors duration-150 ${
														copiedIdx === originalIdx
															? 'border-[var(--app-accent)]/30 bg-[var(--app-accent-soft)] text-[var(--app-accent)]'
															: 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
													}`}
													onClick={() => handleCopy(originalIdx, m.value)}
													title={copiedIdx === originalIdx ? 'Copied' : 'Copy value'}
													aria-label={copiedIdx === originalIdx ? 'Copied' : 'Copy value'}
												>
													{copiedIdx === originalIdx ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
												</button>
											</div>
										</div>
									)}
								</div>
							)
						})
					) : (
						<div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
							<p className="text-sm font-medium text-[var(--text-primary)]">No matching paths found</p>
							<p className="mt-1 text-xs text-[var(--text-secondary)]">Try a different key name or filter.</p>
						</div>
					)
				) : (
					<div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
						<p className="text-sm font-medium text-[var(--text-primary)]">Ready to search</p>
						<p className="mt-1 text-xs text-[var(--text-secondary)]">Enter a key above to locate its paths.</p>
					</div>
				)}
			</div>
		</div>
	)
})
