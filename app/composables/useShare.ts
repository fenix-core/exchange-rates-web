/** Opens the share menu of the device; without one, copies the text. */
export function useShare() {
	const { t } = useI18n()
	const toast = useToast()
	const { copy } = useCopy()

	async function share(message: SharedMessage) {
		// The address goes inside the text: some apps drop one of the two.
		const text = shareText(message, location.origin + location.pathname + (message.search ?? ''))
		if (navigator.share) {
			try {
				await navigator.share({ text })
				return
			}
			catch (error) {
				// The visitor closed the menu.
				if (error instanceof DOMException && error.name === 'AbortError') {
					return
				}
			}
		}
		const isCopied = await copy(text)
		toast.add({
			id: 'share',
			title: t(isCopied ? 'share.copied' : 'share.failed'),
			description: isCopied ? t('share.copiedText') : undefined,
			icon: isCopied ? 'i-lucide-check' : 'i-lucide-circle-alert',
			color: isCopied ? 'success' : 'error',
		})
	}

	return { share }
}
