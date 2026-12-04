import { useCallback, useEffect, useRef, useState } from 'react'
import { ToastData } from '../ui/Toast'
import { TOAST_DEFAULT_MS } from '../../constants'

export function useToast() {
	const [toast, setToast] = useState<ToastData | null>(null)
	const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

	const clearToast = useCallback(() => {
		if (timerRef.current) {
			clearTimeout(timerRef.current)
			timerRef.current = null
		}
		setToast(null)
	}, [])

	const showToast = useCallback((
		type: ToastData['type'],
		message: string,
		duration: number = TOAST_DEFAULT_MS,
	) => {
		setToast({ type, message })
		if (timerRef.current) clearTimeout(timerRef.current)
		timerRef.current = setTimeout(() => {
			setToast(null)
			timerRef.current = null
		}, duration)
	}, [])

	useEffect(() => () => {
		if (timerRef.current) clearTimeout(timerRef.current)
	}, [])

	return { toast, showToast, clearToast }
}
