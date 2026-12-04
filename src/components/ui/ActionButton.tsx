import React, { useCallback, useEffect, useRef, useState } from 'react'

export type ActionButtonPhase = 'idle' | 'loading' | 'success'

interface ActionButtonProps {
	label: string
	icon?: React.ReactNode
	onClick: () => void | boolean | Promise<void | boolean>
	disabled?: boolean
	loading?: boolean
	variant?: 'primary' | 'secondary'
	className?: string
	ariaLabel?: string
	type?: 'button' | 'submit'
}

export function ActionButton({
	label,
	icon,
	onClick,
	disabled = false,
	loading = false,
	variant = 'primary',
	className = '',
	ariaLabel,
	type = 'button',
}: ActionButtonProps) {
	const btnRef = useRef<HTMLButtonElement>(null)
	const [phase, setPhase] = useState<ActionButtonPhase>('idle')
	const [lockedWidth, setLockedWidth] = useState<number | undefined>(undefined)
	const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

	useEffect(() => () => {
		if (timerRef.current) clearTimeout(timerRef.current)
	}, [])

	const effectivePhase: ActionButtonPhase = loading ? 'loading' : phase

	const handleClick = useCallback(async () => {
		if (disabled || effectivePhase !== 'idle') return

		if (btnRef.current) {
			setLockedWidth(btnRef.current.getBoundingClientRect().width)
		}

		if (timerRef.current) {
			clearTimeout(timerRef.current)
			timerRef.current = null
		}

		setPhase('loading')
		try {
			const res = await onClick()
			if (res === false) {
				setPhase('idle')
				setLockedWidth(undefined)
				return
			}
			setPhase('success')
			timerRef.current = setTimeout(() => {
				setPhase('idle')
				setLockedWidth(undefined)
				timerRef.current = null
			}, 2000)
		} catch {
			setPhase('idle')
			setLockedWidth(undefined)
		}
	}, [disabled, effectivePhase, onClick])

	const baseClasses = variant === 'primary'
		? 'bg-[var(--app-accent)] text-white hover:bg-[var(--app-accent-hover)] active:scale-[0.98] shadow-[0_1px_2px_rgba(0,113,227,0.24)]'
		: 'bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-hairline)] hover:bg-[var(--surface-hover)] active:scale-[0.98]'

	const isBusy = effectivePhase === 'loading'

	return (
		<button
			ref={btnRef}
			type={type}
			disabled={disabled || isBusy}
			onClick={handleClick}
			aria-label={ariaLabel ?? label}
			style={lockedWidth ? { minWidth: `${lockedWidth}px` } : undefined}
			className={`optical-center h-9 gap-1.5 rounded-full px-4 text-[13px] font-medium transition-all duration-150 disabled:opacity-60 disabled:pointer-events-none ${baseClasses} ${className}`}
		>
			{effectivePhase === 'loading' ? (
				<svg
					className="h-4 w-4 animate-spin"
					viewBox="0 0 24 24"
					fill="none"
					aria-hidden="true"
				>
					<circle
						cx="12"
						cy="12"
						r="9"
						stroke="currentColor"
						strokeOpacity="0.25"
						strokeWidth="2.5"
					/>
					<path
						d="M21 12a9 9 0 0 0-9-9"
						stroke="currentColor"
						strokeWidth="2.5"
						strokeLinecap="round"
					/>
				</svg>
			) : effectivePhase === 'success' ? (
				<svg
					className="h-4 w-4"
					viewBox="0 0 24 24"
					fill="none"
					aria-hidden="true"
				>
					<path
						d="M5 13l4 4L19 7"
						stroke="currentColor"
						strokeWidth="2.4"
						strokeLinecap="round"
						strokeLinejoin="round"
						className="svg-check-draw"
					/>
				</svg>
			) : (
				<>
					{icon && <span className="inline-flex shrink-0 items-center justify-center">{icon}</span>}
					<span>{label}</span>
				</>
			)}
		</button>
	)
}
