import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getStripe } from '@/lib/stripe'
import { ConnectDbError, getConnectStateStrict, saveConnectState } from '@/lib/connect-server'
import { CONNECT_BUSINESS_PROFILE, missingBusinessProfile } from '@/lib/connect'

// Stripe Connect Express の受け取り設定（ホスト型オンボーディング）へ送る。
// 口座情報・本人確認・二要素認証はすべてStripe側で完結する。
// 失敗時はトーストはシンプルなまま、原因分類をサーバーログとレスポンスのerrorに残す。
export async function POST(req: NextRequest) {
  const stripe = getStripe()
  if (!stripe) {
    console.error('[connect] onboard failed: kind=stripe_unavailable hint=STRIPE_SECRET_KEY is not set')
    return NextResponse.json({ error: 'stripe_unavailable' }, { status: 503 })
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  try {
    const state = await getConnectStateStrict(user.id)
    let accountId = state?.accountId ?? null
    if (!accountId) {
      const account = await stripe.accounts.create({
        type: 'express',
        country: 'JP',
        email: user.email ?? undefined,
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
        // 業種・ウェブサイト・商品説明は全作者共通なので事前入力し、
        // 作者には本人情報と振込先口座だけ入力してもらう。
        business_profile: { ...CONNECT_BUSINESS_PROFILE },
        metadata: { user_id: user.id },
      })
      accountId = account.id
      await saveConnectState(user.id, account)
    } else {
      // 既存アカウントの再開時も、未入力の共通項目だけ補完する
      // （作者が入力済みの内容は上書きしない）。補完に失敗しても
      // オンボーディング自体は止めない。
      try {
        const existing = await stripe.accounts.retrieve(accountId)
        const missing = missingBusinessProfile(existing.business_profile)
        const email = !existing.email && user.email ? user.email : undefined
        if (missing || email) {
          await stripe.accounts.update(accountId, {
            ...(missing ? { business_profile: missing } : {}),
            ...(email ? { email } : {}),
          })
        }
      } catch (e) {
        const err = e as { code?: string; message?: string }
        console.error(
          `[connect] business_profile prefill skipped: code=${err.code ?? 'unknown'} message=${err.message ?? 'unknown'}`
        )
      }
    }

    const origin = req.nextUrl.origin
    const link = await stripe.accountLinks.create({
      account: accountId,
      type: 'account_onboarding',
      refresh_url: `${origin}/mypage?connect=refresh`,
      return_url: `${origin}/mypage?connect=return`,
    })
    return NextResponse.json({ url: link.url })
  } catch (e) {
    if (e instanceof ConnectDbError) {
      console.error(`[connect] onboard failed: kind=${e.kind} code=${e.code ?? 'unknown'}`)
      return NextResponse.json({ error: e.kind }, { status: 503 })
    }
    const err = e as { type?: string; code?: string; message?: string }
    console.error(
      `[connect] onboard failed: kind=stripe_error type=${err.type ?? 'unknown'} code=${err.code ?? 'unknown'} message=${err.message ?? 'unknown'}`
    )
    return NextResponse.json({ error: 'stripe_error', code: err.code ?? null }, { status: 502 })
  }
}
