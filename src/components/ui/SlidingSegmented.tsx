import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

export interface SegmentedOption<T extends string> {
	value: T
	label?: string
	ariaLabel?: string
	count?: number
	icon?: React.ReactNode
}

interface SlidingSegmentedProps<T extends string> {
	options: SegmentedOption<T>[]
	value: T
	onChange: (value: T) => void
	variant?: 'segmented' | 'tinted'
	size?: 'sm' | 'md'
	ariaLabel: string
	className?: string
}

export function SlidingSegmented<T extends string>({
	options,
	value,
	onChange,
	variant = 'segmented',
	size = 'md',
	ariaLabel,
	className = '',
}: SlidingSegmentedProps<T>) {
	const trackRef = useRef<HTMLDivElement>(null)
	const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({})
	const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
		left: 0,
		width: 0,
		ready: false,
	})

	const syncIndicator = useCallback(() => {
		const track = trackRef.current
		const activeEl = itemRefs.current[value]
		if (!track || !activeEl) return

		const trackRect = track.getBoundingClientRect()
		const itemRect = activeEl.getBoundingClientRect()
		setIndicator({
			left: itemRect.left - trackRect.left,
			width: itemRect.width,
			ready: true,
		})
	}, [value])

	useLayoutEffect(() => {
		syncIndicator()
	}, [syncIndicator, options])

	useEffect(() => {
		let cancelled = false
		if (document.fonts?.ready) {
			document.fonts.ready.then(() => {
				if (!cancelled) syncIndicator()
			})
		}

		const ro = typeof ResizeObserver !== 'undefined' && trackRef.current
			? new ResizeObserver(() => syncIndicator())
			: null
		if (ro && trackRef.current) ro.observe(trackRef.current)

		window.addEventListener('resize', syncIndicator)
		return () => {
			cancelled = true
			ro?.disconnect()
			window.removeEventListener('resize', syncIndicator)
		}
	}, [syncIndicator])

	const trackClasses = variant === 'segmented'
		? 'bg-[var(--surface-subtle)] border border-[var(--border-hairline)] p-1 rounded-full'
		: 'bg-[var(--surface-subtle)]/80 border border-[var(--border-hairline)] p-1 rounded-full'

	const pillClasses = variant === 'segmented'
		? 'bg-[var(--pill-active-bg)] shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_1px_rgba(0,0,0,0.04)]'
		: 'bg-[var(--app-accent-soft)] border border-[var(--app-accent)]/25'

	const heightClass = size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-8 px-3.5 text-[13px]'
	const iconOnlyClass = size === 'sm' ? 'h-7 w-7 px-0' : 'h-8 w-8 px-0'

	return (
		<div
			ref={trackRef}
			role="tablist"
			aria-label={ariaLabel}
			className={`relative inline-flex items-center select-none ${trackClasses} ${className}`}
		>
			{indicator.ready && (
				<span
					aria-hidden="true"
					className={`sliding-pill-indicator pointer-events-none absolute top-1 bottom-1 left-0 rounded-full ${pillClasses}`}
					style={{
						width: `${indicator.width}px`,
						transform: `translate3d(${indicator.left}px, 0, 0)`,
					}}
				/>
			)}

			{options.map(opt => {
				const isActive = opt.value === value
				const textColor = isActive
					? variant === 'tinted'
						? 'text-[var(--app-accent)] font-semibold'
						: 'text-[var(--text-primary)] font-semibold'
					: 'text-[var(--text-secondary)] font-medium hover:text-[var(--text-primary)]'

				return (
					<button
						key={opt.value}
						ref={el => { itemRefs.current[opt.value] = el }}
						type="button"
						role="tab"
						aria-selected={isActive}
						aria-label={opt.ariaLabel ?? opt.label}
						title={opt.ariaLabel ?? opt.label}
						onClick={() => onChange(opt.value)}
						className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full whitespace-nowrap leading-none transition-colors duration-150 ${opt.label ? heightClass : iconOnlyClass} ${textColor}`}
					>
						{opt.icon && <span className="inline-flex shrink-0 items-center justify-center">{opt.icon}</span>}
						{opt.label && <span className="inline-flex items-center leading-none">{opt.label}</span>}
						{typeof opt.count === 'number' && (
							<span className="inline-flex items-center leading-none tabular-nums font-normal opacity-60">{opt.count}</span>
						)}
					</button>
				)
			})}
		</div>
	)
}
