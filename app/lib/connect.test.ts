import {
  applicationFeeAmount,
  CONNECT_BUSINESS_PROFILE,
  deriveConnectStatus,
  isConnectEnabled,
  missingBusinessProfile,
} from './connect'

describe('applicationFeeAmount', () => {
  it('価格の20%が手数料になる', () => {
    expect(applicationFeeAmount(500)).toBe(100)
    expect(applicationFeeAmount(100)).toBe(20)
    expect(applicationFeeAmount(1000)).toBe(200)
    expect(applicationFeeAmount(50)).toBe(10)
  })
  it('端数は切り捨て', () => {
    expect(applicationFeeAmount(198)).toBe(39)
  })
})

describe('deriveConnectStatus', () => {
  it('アカウントなしは未設定', () => {
    expect(deriveConnectStatus(null)).toBe('not_started')
    expect(
      deriveConnectStatus({ accountId: null, chargesEnabled: false, payoutsEnabled: false, detailsSubmitted: false })
    ).toBe('not_started')
  })
  it('charges/payouts両方有効で有効', () => {
    const state = { accountId: 'acct_1', chargesEnabled: true, payoutsEnabled: true, detailsSubmitted: true }
    expect(deriveConnectStatus(state)).toBe('enabled')
    expect(isConnectEnabled(state)).toBe(true)
  })
  it('入力済みで片方だけ有効なら審査中（待つだけ）', () => {
    expect(
      deriveConnectStatus({ accountId: 'acct_1', chargesEnabled: true, payoutsEnabled: false, detailsSubmitted: true })
    ).toBe('reviewing')
    expect(
      deriveConnectStatus({
        accountId: 'acct_1', chargesEnabled: false, payoutsEnabled: false, detailsSubmitted: true,
        requirementsCurrentlyDue: [], requirementsDisabledReason: 'requirements.pending_verification',
      })
    ).toBe('reviewing')
  })
  it('未入力なら設定途中', () => {
    expect(
      deriveConnectStatus({ accountId: 'acct_1', chargesEnabled: false, payoutsEnabled: false, detailsSubmitted: false })
    ).toBe('incomplete')
  })
  it('入力済みでも追加項目が残っていれば設定途中', () => {
    expect(
      deriveConnectStatus({
        accountId: 'acct_1', chargesEnabled: false, payoutsEnabled: false, detailsSubmitted: true,
        requirementsCurrentlyDue: ['individual.verification.document'],
      })
    ).toBe('incomplete')
    expect(
      deriveConnectStatus({
        accountId: 'acct_1', chargesEnabled: false, payoutsEnabled: false, detailsSubmitted: true,
        requirementsCurrentlyDue: [], requirementsDisabledReason: 'requirements.past_due',
      })
    ).toBe('incomplete')
  })
})

describe('missingBusinessProfile', () => {
  it('未入力なら共通項目をすべて補完する', () => {
    expect(missingBusinessProfile(null)).toEqual(CONNECT_BUSINESS_PROFILE)
    expect(missingBusinessProfile({})).toEqual(CONNECT_BUSINESS_PROFILE)
    expect(CONNECT_BUSINESS_PROFILE.mcc).toBe('5815')
    expect(CONNECT_BUSINESS_PROFILE.url).toBe('https://app-travelvoices.vercel.app/')
  })
  it('入力済みの項目は上書きしない', () => {
    expect(
      missingBusinessProfile({ name: '自分の屋号', url: 'https://example.com/', mcc: '5734' })
    ).toEqual({ product_description: CONNECT_BUSINESS_PROFILE.product_description })
  })
  it('すべて入力済みなら補完しない', () => {
    expect(missingBusinessProfile({ ...CONNECT_BUSINESS_PROFILE })).toBeNull()
  })
})
