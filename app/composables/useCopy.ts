/** Copies text; `copied` holds it for a moment. */
export function useCopy() {
	const copied = ref<string | null>(null)
	let timer: ReturnType<typeof setTimeout> | undefined

	/** Whether it could be copied. */
	async function copy(text: string): Promise<boolean> {
		try {
			await navigator.clipboard.writeText(text)
		}
		catch {
			// Clipboard denied: nothing else to do.
			return false
		}
		copied.value = text
		clearTimeout(timer)
		timer = setTimeout(() => (copied.value = null), 1500)
		return true
	}

	onBeforeUnmount(() => clearTimeout(timer))
	return { copied, copy }
}
