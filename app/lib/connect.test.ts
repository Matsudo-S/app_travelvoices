import { applicationFeeAmount, deriveConnectStatus, isConnectEnabled } from './connect'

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
  it('片方だけ有効なら審査中', () => {
    expect(
      deriveConnectStatus({ accountId: 'acct_1', chargesEnabled: true, payoutsEnabled: false, detailsSubmitted: true })
    ).toBe('pending')
  })
})
