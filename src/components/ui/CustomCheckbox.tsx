interface CustomCheckboxProps {
	checked: boolean
	onChange: (checked: boolean) => void
	ariaLabel: string
}

export function CustomCheckbox({ checked, onChange, ariaLabel }: CustomCheckboxProps) {
	return (
		<button
			type="button"
			role="checkbox"
			aria-checked={checked}
			aria-label={ariaLabel}
			onClick={e => {
				e.stopPropagation()
				onChange(!checked)
			}}
			className={`optical-center h-5 w-5 shrink-0 rounded-md border transition-colors duration-150 ${
				checked
					? 'border-[var(--app-accent)] bg-[var(--app-accent)] text-white'
					: 'border-[var(--border-strong)] bg-[var(--surface-card)] text-transparent hover:border-[var(--app-accent)]/60'
			}`}
		>
			<svg
				className="h-3.5 w-3.5"
				viewBox="0 0 16 16"
				fill="none"
				aria-hidden="true"
			>
				<path
					d="M3.5 8.5L6.5 11.5L12.5 4.5"
					stroke="currentColor"
					strokeWidth="2"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
			</svg>
		</button>
	)
}
