<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import type { StockLine } from '@/core/types'
import { formatMoney, formatNumber, normalize } from '@/core/utils/format'
import { useInventoryStore } from '@/stores'
import AppIcon from '@/components/ui/AppIcon.vue'

/**
 * Book picker for the Sell, Buy stock and Return stock forms: a searchable list with one roomy row per
 * book (name, then price and stock), instead of a crowded native dropdown.
 */
const model = defineModel<string>({ required: true })
const props = withDefaults(defineProps<{ mode?: 'sell' | 'buy' | 'return'; placeholder?: string }>(), {
  mode: 'buy',
  placeholder: 'Choose book…',
})

const inventory = useInventoryStore()
const uid = `picker-${Math.random().toString(36).slice(2, 8)}`

const open = ref(false)
const query = ref('')
const active = ref(0)
const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const search = ref<HTMLInputElement | null>(null)
const list = ref<HTMLElement | null>(null)

const selected = computed(() => inventory.lineByItem.get(model.value) ?? null)

/** Books to show: filtered by the search; when selling or returning, books with stock come first. */
const options = computed(() => {
  const q = normalize(query.value)
  const lines = inventory.stockLines.filter((l) => !q || normalize(l.item.name).includes(q))
  if (props.mode === 'buy') return lines
  return [...lines].sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0))
})

const canSponsor = (l: StockLine): boolean => l.item.sponsoredPrice != null || l.sponsored.bought > 0
const isOut = (l: StockLine): boolean => props.mode !== 'buy' && l.stock <= 0

function price(l: StockLine): string {
  const regular = formatMoney(l.item.price).replace('.00', '')
  if (l.item.sponsoredPrice == null) return regular
  return `${regular} · sponsored ${formatMoney(l.item.sponsoredPrice).replace('.00', '')}`
}

function chips(l: StockLine): Array<{ text: string; tone: string }> {
  if (!canSponsor(l)) return [{ text: `${formatNumber(l.stock)} in stock`, tone: l.stock > 0 ? 'ok' : 'out' }]
  return [
    { text: `${formatNumber(l.regular.stock)} regular`, tone: l.regular.stock > 0 ? 'regular' : 'out' },
    { text: `${formatNumber(l.sponsored.stock)} sponsored`, tone: l.sponsored.stock > 0 ? 'sponsored' : 'out' },
  ]
}

async function show(): Promise<void> {
  open.value = true
  query.value = ''
  const index = options.value.findIndex((l) => l.item.id === model.value)
  active.value = Math.max(0, index)
  await nextTick()
  search.value?.focus()
  scrollToActive()
}

function hide(focusTrigger = false): void {
  open.value = false
  if (focusTrigger) trigger.value?.focus()
}

function choose(l: StockLine): void {
  model.value = l.item.id
  hide(true)
}

function scrollToActive(): void {
  list.value?.querySelector<HTMLElement>(`[data-index="${active.value}"]`)?.scrollIntoView({ block: 'nearest' })
}

function onSearchKey(e: KeyboardEvent): void {
  const last = options.value.length - 1
  if (e.key === 'ArrowDown') active.value = Math.min(last, active.value + 1)
  else if (e.key === 'ArrowUp') active.value = Math.max(0, active.value - 1)
  else if (e.key === 'Enter') {
    const l = options.value[active.value]
    if (l) choose(l)
  } else if (e.key === 'Escape') hide(true)
  else if (e.key === 'Tab') hide()
  else return
  e.preventDefault()
  void nextTick(scrollToActive)
}

watch(query, () => (active.value = 0))

// close when tapping outside
function onOutside(e: PointerEvent): void {
  if (root.value && !root.value.contains(e.target as Node)) hide()
}
watch(open, (isOpen) => {
  if (isOpen) document.addEventListener('pointerdown', onOutside)
  else document.removeEventListener('pointerdown', onOutside)
})
onBeforeUnmount(() => document.removeEventListener('pointerdown', onOutside))
</script>

<template>
  <div ref="root" class="picker" :class="{ open }">
    <button
      ref="trigger"
      type="button"
      class="picker-trigger"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-controls="`${uid}-list`"
      @click="open ? hide() : show()"
      @keydown.down.prevent="show"
    >
      <span v-if="selected" class="picker-value">
        <b>{{ selected.item.name }}</b>
        <span class="picker-chips">
          <span v-for="c in chips(selected)" :key="c.text" class="chip" :class="`chip-${c.tone}`">{{ c.text }}</span>
        </span>
      </span>
      <span v-else class="picker-placeholder">{{ placeholder }}</span>
      <AppIcon name="chevronDown" :size="18" class="picker-chevron" />
    </button>

    <div v-if="open" class="picker-panel">
      <div class="picker-search">
        <AppIcon name="search" :size="16" />
        <input
          ref="search"
          v-model="query"
          type="search"
          placeholder="Search books"
          autocomplete="off"
          role="combobox"
          aria-autocomplete="list"
          :aria-controls="`${uid}-list`"
          :aria-activedescendant="options.length ? `${uid}-opt-${active}` : undefined"
          @keydown="onSearchKey"
        />
      </div>
      <ul :id="`${uid}-list`" ref="list" class="picker-list" role="listbox" aria-label="Books">
        <li
          v-for="(l, i) in options"
          :id="`${uid}-opt-${i}`"
          :key="l.item.id"
          role="option"
          :data-index="i"
          :aria-selected="l.item.id === model"
          class="picker-option"
          :class="{ active: i === active, selected: l.item.id === model, out: isOut(l) }"
          @mouseenter="active = i"
          @click="choose(l)"
        >
          <span class="picker-name">
            {{ l.item.name }}
            <AppIcon v-if="l.item.id === model" name="check" :size="16" class="picker-check" />
          </span>
          <span class="picker-meta">
            <span v-if="mode === 'sell'" class="picker-price">{{ price(l) }}</span>
            <span v-for="c in chips(l)" :key="c.text" class="chip" :class="`chip-${c.tone}`">{{ c.text }}</span>
          </span>
        </li>
        <li v-if="!options.length" class="picker-empty">No book matches "{{ query }}"</li>
      </ul>
    </div>
  </div>
</template>
