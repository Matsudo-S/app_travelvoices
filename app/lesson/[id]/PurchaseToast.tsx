'use client'

import { useEffect } from 'react'
import { useToast } from '@/hooks/useToast'
import Toast from '@/components/ui/toast/toast'

export default function PurchaseToast({ status }: { status?: string }) {
  const { toast, showToast } = useToast()
  useEffect(() => {
    if (status === 'success') showToast('購入が完了しました', 'success')
    if (status === 'cancel') showToast('購入をキャンセルしました', 'info')
    if (status === 'subscribe-success') showToast('購読が完了しました', 'success')
    if (status === 'subscribe-cancel') showToast('購読をキャンセルしました', 'info')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])
  return <Toast message={toast.message} type={toast.type} show={toast.show} />
}
