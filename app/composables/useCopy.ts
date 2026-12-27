/** Copies text; `copied` holds it for a moment. */
export function useCopy() {
	const copied = ref<string | null>(null)
	let timer: ReturnType<typeof setTimeout> | undefined

	async function copy(text: string) {
		try {
			await navigator.clipboard.writeText(text)
		}
		catch {
			// Clipboard denied: nothing else to do.
			return
		}
		copied.value = text
		clearTimeout(timer)
		timer = setTimeout(() => (copied.value = null), 1500)
	}

	onBeforeUnmount(() => clearTimeout(timer))
	return { copied, copy }
}
