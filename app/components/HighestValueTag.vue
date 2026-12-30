<script setup lang="ts">
defineProps<{ article: string, rate: Decimal, nextStartsAt: number | null }>()
const { formatDay } = useLocalDates()
</script>

<template>
	<InfoTag :label="$t('highest.label')">
		<i18n-t keypath="highest.text" tag="p" scope="global">
			<template #mmv>
				<strong>{{ $t('highest.mmv') }}</strong>
			</template>
			<template #tcmmv>
				<strong>{{ $t('highest.tcmmv') }}</strong>
			</template>
		</i18n-t>
		<p>{{ $t('highest.use') }}</p>
		<p>{{ $t('highest.taxUnit') }}</p>
		<p class="text-muted">
			{{ nextStartsAt === null
				? $t('highest.today', { article, rate: formatRate(rate) })
				: $t('highest.next', { day: formatDay(nextStartsAt), article, rate: formatRate(rate) }) }}
			{{ $t('highest.note') }}
		</p>
	</InfoTag>
</template>
