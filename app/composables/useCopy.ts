/** Copies text and reports it for a moment. */
export function useCopy() {
	const copied = ref(false)
	let timer: ReturnType<typeof setTimeout> | undefined

	async function copy(text: string) {
		try {
			await navigator.clipboard.writeText(text)
		}
		catch {
			// Clipboard denied: nothing else to do.
			return
		}
		copied.value = true
		clearTimeout(timer)
		timer = setTimeout(() => (copied.value = false), 1500)
	}

	onBeforeUnmount(() => clearTimeout(timer))
	return { copied, copy }
}
