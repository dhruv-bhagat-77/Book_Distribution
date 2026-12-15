import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api, errorMessage, type DayDto } from '@/core/services/api.client'
import type { CashCounts } from '@/core/utils/cash'
import { useUiStore } from './ui.store'

const SAVE_DELAY_MS = 600

/** Day-end collection check: note/coin counts and GPay received, kept per date on the server. */
export const useCashStore = defineStore('cash', () => {
  const byDate = ref<Record<string, CashCounts>>({})
  const gpayByDate = ref<Record<string, number>>({})

  // dates with changes not yet saved: a sync must not overwrite what is being typed
  const pending = new Map<string, ReturnType<typeof setTimeout> | 'saving'>()

  const countsFor = (date: string): CashCounts => byDate.value[date] ?? {}
  /** GPay amount entered for a date, or null if not entered yet. */
  const gpayFor = (date: string): number | null => gpayByDate.value[date] ?? null

  function setAllDays(days: DayDto[]): void {
    const counts = Object.fromEntries(days.map((d) => [d.date, d.counts]))
    const gpay = Object.fromEntries(
      days.filter((d) => d.gpayReceived !== null).map((d) => [d.date, d.gpayReceived as number]),
    )
    for (const date of pending.keys()) {
      if (byDate.value[date]) counts[date] = byDate.value[date]
      else delete counts[date]
      if (gpayByDate.value[date] !== undefined) gpay[date] = gpayByDate.value[date]
      else delete gpay[date]
    }
    byDate.value = counts
    gpayByDate.value = gpay
  }

  function scheduleSave(date: string): void {
    const timer = pending.get(date)
    if (timer && timer !== 'saving') clearTimeout(timer)
    pending.set(
      date,
      setTimeout(async () => {
        pending.set(date, 'saving')
        try {
          await api.put(`/days/${date}`, { counts: countsFor(date), gpayReceived: gpayFor(date) })
        } catch (e) {
          useUiStore().notify(`Cash count not saved: ${errorMessage(e)}`, 'error')
        } finally {
          if (pending.get(date) === 'saving') pending.delete(date)
        }
      }, SAVE_DELAY_MS),
    )
  }

  function setCount(date: string, denomination: number, count: number | string): void {
    const n = Math.max(0, Math.floor(Number(count) || 0))
    const day: CashCounts = { ...countsFor(date) }
    if (n) day[denomination] = n
    else delete day[denomination]
    const next = { ...byDate.value }
    if (Object.keys(day).length) next[date] = day
    else delete next[date]
    byDate.value = next
    scheduleSave(date)
  }

  function setGpay(date: string, amount: number | string): void {
    const next = { ...gpayByDate.value }
    const n = Number(amount)
    if (amount === '' || !Number.isFinite(n) || n < 0) delete next[date]
    else next[date] = Math.round(n) // whole rupees
    gpayByDate.value = next
    scheduleSave(date)
  }

  function reset(date: string): void {
    const counts = { ...byDate.value }
    delete counts[date]
    byDate.value = counts
    const gpay = { ...gpayByDate.value }
    delete gpay[date]
    gpayByDate.value = gpay
    scheduleSave(date)
  }

  return { byDate, gpayByDate, countsFor, gpayFor, setAllDays, setCount, setGpay, reset }
})
