export default defineAppConfig({
	ui: {
		colors: {
			primary: 'teal',
			neutral: 'slate',
			warning: 'orange',
		},
		// The default border and shadow barely separate it from the cards behind.
		popover: {
			slots: {
				content: 'bg-default dark:bg-elevated ring-2 ring-primary shadow-2xl',
				arrow: 'fill-primary stroke-primary',
			},
		},
	},
})
