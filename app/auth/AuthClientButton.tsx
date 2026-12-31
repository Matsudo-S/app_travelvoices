'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/hooks/useToast'
import Toast from '@/components/ui/toast/toast'
import LoginButton from '@/components/ui/login-button/LoginButton'
import { Button } from '@/components/ui/button'
import styles from '@/assets/css/pages/login-button.module.css'

const AuthClientButton = ({ initialUserId = null }: { initialUserId?: string | null }) => {
  const router = useRouter()
  const { toast, showToast } = useToast()
  const [userId, setUserId] = useState<string | null>(initialUserId)

  useEffect(() => {
    const pendingToast = sessionStorage.getItem('travelvoices:toast')
    if (pendingToast) {
      sessionStorage.removeItem('travelvoices:toast')
      showToast(pendingToast, 'info')
    }
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null))

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id ?? null)
    })

    return () => subscription.unsubscribe()
  }, [])

  const handleSignOut = async () => {
    const supabase = createClient()
    const { error } = await supabase.auth.signOut()

    if (error) {
      console.error('[AuthClientButton] signOut failed', error)
      showToast('ログアウトに失敗しました', 'error')
      return
    }

    setUserId(null)
    showToast('ログアウトしました', 'info')
    router.push('/')
    router.refresh()
  }

  return (
    <>
      {userId ? (
        <Button onClick={handleSignOut} className={styles.logoutButton}>
          ログアウト
        </Button>
      ) : (
        <LoginButton />
      )}
      <Toast message={toast.message} type={toast.type} show={toast.show} />
    </>
  )
}

export default AuthClientButton
