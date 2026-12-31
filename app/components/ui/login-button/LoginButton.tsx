'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faGoogle } from '@fortawesome/free-brands-svg-icons'
import { faChevronRight, faEnvelope } from '@fortawesome/free-solid-svg-icons'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/useToast'
import Toast from '@/components/ui/toast/toast'
import styles from '@/assets/css/pages/login-button.module.css'

const LoginButton = () => {
  const { toast, showToast } = useToast()
  const [isSelecting, setIsSelecting] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [isMounted, setIsMounted] = useState(false)
  const [email, setEmail] = useState('')
  const [emailSentTo, setEmailSentTo] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    setIsMounted(true)
    const params = new URLSearchParams(window.location.search)
    if (params.get('auth_error')) {
      showToast('ログインできませんでした。もう一度お試しください。', 'error')
      params.delete('auth_error')
      const query = params.toString()
      window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}`)
    }
    return () => setIsMounted(false)
    // 初回表示時だけ確認する
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // SupabaseのRedirect URLs許可リストと完全一致させるため、クエリは付けない
  // （許可リスト外だとSite URL＝localhostへフォールバックしてしまう）
  const callbackUrl = () => `${window.location.origin}/auth/callback`

  const handleGoogleSignIn = async () => {
    if (isProcessing) return
    setIsProcessing(true)
    setErrorMessage(null)

    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: callbackUrl(),
        queryParams: { prompt: 'select_account' },
      },
    })

    if (error) {
      console.error('[LoginButton] Google sign-in failed', error)
      setErrorMessage(`Googleログインを開始できませんでした（${error.message}）。時間をおいてもう一度お試しください。`)
      setIsProcessing(false)
    }
  }

  const handleEmailSignIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isProcessing) return

    const normalizedEmail = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setErrorMessage('メールアドレスの形式を確認してください。')
      return
    }

    setIsProcessing(true)
    setErrorMessage(null)

    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: {
        emailRedirectTo: callbackUrl(),
        shouldCreateUser: true,
      },
    })

    setIsProcessing(false)

    if (error) {
      console.error('[LoginButton] Email sign-in failed', error)
      setErrorMessage(`ログインリンクを送信できませんでした（${error.message}）。メールアドレスを確認して、時間をおいてもう一度お試しください。`)
      return
    }

    setEmailSentTo(normalizedEmail)
  }

  const handleCloseSelection = () => {
    if (isProcessing) return
    setIsSelecting(false)
    setErrorMessage(null)
    setEmailSentTo(null)
  }

  const handleOverlayClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) handleCloseSelection()
  }

  return (
    <>
      <Button className={styles.triggerButton} onClick={() => setIsSelecting(true)}>
        ログイン
      </Button>

      {isMounted && isSelecting && createPortal(
        <div className={styles.overlay} onClick={handleOverlayClick}>
          <div className={styles.panel} role="dialog" aria-modal="true" aria-label="ログイン方法を選択">
            <div className={styles.panelHeader}>
              <span className={styles.panelBadge}>Sign in</span>
              <div className={styles.title}>ログイン方法を選択</div>
              <p className={styles.subtitle}>
                Googleアカウント、またはメールアドレスでログインできます。初めての方も、同じ方法でアカウントが作成されます。
              </p>
            </div>

            {emailSentTo ? (
              <div className={styles.sentBox} role="status">
                <p className={styles.sentTitle}>ログインリンクを送信しました</p>
                <p className={styles.sentText}>
                  {emailSentTo} に届いたメールのリンクを開いてください。リンクが届かない場合は、迷惑メールフォルダもご確認ください。
                </p>
                <button type="button" className={styles.textButton} onClick={() => setEmailSentTo(null)}>
                  メールアドレスを変更する
                </button>
              </div>
            ) : (
              <div className={styles.options}>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isProcessing}
                  className={`${styles.option} ${styles.optionGoogle}`}
                >
                  <span className={styles.optionIconWrap}>
                    <FontAwesomeIcon icon={faGoogle} className={styles.optionIcon} />
                  </span>
                  <span className={styles.optionText}>
                    <span className={styles.optionTitle}>Googleでログイン</span>
                    <span className={styles.optionDescription}>Googleアカウントで続ける</span>
                  </span>
                  <FontAwesomeIcon icon={faChevronRight} className={styles.optionArrow} />
                </button>

                <div className={styles.divider}><span>または</span></div>

                <form className={styles.emailForm} onSubmit={handleEmailSignIn}>
                  <label className={styles.emailLabel} htmlFor="login-email">
                    <FontAwesomeIcon icon={faEnvelope} />
                    メールアドレスでログイン
                  </label>
                  <input
                    id="login-email"
                    className={styles.emailInput}
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    disabled={isProcessing}
                    required
                  />
                  <button type="submit" className={styles.emailButton} disabled={isProcessing}>
                    {isProcessing ? '送信中…' : 'ログインリンクを送る'}
                  </button>
                  <p className={styles.emailNote}>パスワードは不要です。ワンタイムリンクをメールでお送りします。</p>
                </form>
              </div>
            )}

            {errorMessage && <p className={styles.errorMessage} role="alert">{errorMessage}</p>}

            <div className={styles.actions}>
              <button type="button" onClick={handleCloseSelection} className={styles.cancel} disabled={isProcessing}>
                キャンセル
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      <Toast message={toast.message} type={toast.type} show={toast.show} />
    </>
  )
}

export default LoginButton
