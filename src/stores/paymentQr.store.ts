import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Result } from '@/core/types'
import { api, errorMessage, type PaymentQrInfo } from '@/core/services/api.client'
import { fail, ok } from '@/core/utils/result'

/** The payment QR shown on the Sell screen for GPay sales. Changing it (Admin area) needs the admin password. */
export const usePaymentQrStore = defineStore('paymentQr', () => {
  const info = ref<PaymentQrInfo | null>(null)
  const imageUrl = ref<string | null>(null)
  let loadedVersion = 0

  /** From each sync; a new upload or a delete elsewhere replaces the cached image. */
  function setInfo(next: PaymentQrInfo | null): void {
    info.value = next
    if ((next?.updatedAt ?? 0) !== loadedVersion) clearImage()
  }

  function clearImage(): void {
    if (imageUrl.value) URL.revokeObjectURL(imageUrl.value)
    imageUrl.value = null
    loadedVersion = 0
  }

  /** Downloads the image once per version. */
  async function loadImage(): Promise<Result<string>> {
    const version = info.value?.updatedAt
    if (!version) return fail('No payment QR has been added yet')
    if (imageUrl.value && loadedVersion === version) return ok(imageUrl.value)
    try {
      const url = await api.imageUrl(`/payment-qr?v=${version}`)
      clearImage()
      imageUrl.value = url
      loadedVersion = version
      return ok(url)
    } catch (e) {
      return fail(errorMessage(e))
    }
  }

  async function upload(file: File, label: string, password: string): Promise<Result<PaymentQrInfo>> {
    const body = new FormData()
    body.append('file', file)
    body.append('label', label.trim())
    try {
      const saved = await api.adminPut<PaymentQrInfo>('/auth/admin/payment-qr', password, body)
      setInfo(saved)
      return ok(saved)
    } catch (e) {
      return fail(errorMessage(e))
    }
  }

  async function remove(password: string): Promise<Result<true>> {
    try {
      await api.adminDelete('/auth/admin/payment-qr', password)
      setInfo(null)
      return ok(true)
    } catch (e) {
      return fail(errorMessage(e))
    }
  }

  return { info, imageUrl, setInfo, loadImage, upload, remove }
})
