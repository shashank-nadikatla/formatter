import { useCallback, useEffect, useRef, useState } from 'react'
import { COPY_FLAG_MS } from '../constants'

export function useTransientFlag(durationMs: number = COPY_FLAG_MS) {
	const [on, setOn] = useState(false)
	const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

	const trigger = useCallback(() => {
		setOn(true)
		if (timerRef.current) clearTimeout(timerRef.current)
		timerRef.current = setTimeout(() => {
			setOn(false)
			timerRef.current = null
		}, durationMs)
	}, [durationMs])

	useEffect(() => () => {
		if (timerRef.current) clearTimeout(timerRef.current)
	}, [])

	return [on, trigger] as const
}
