import { applyMarkdown } from './markdown-insert'

describe('applyMarkdown', () => {
  it('選択範囲を太字で囲む', () => {
    const edit = applyMarkdown('川平湾がきれい', 0, 3, 'bold')
    expect(edit.text).toBe('**川平湾**がきれい')
    expect(edit.text.slice(edit.selectionStart, edit.selectionEnd)).toBe('川平湾')
  })

  it('選択なしでは雛形を入れて置き換え部分を選択する', () => {
    const edit = applyMarkdown('', 0, 0, 'heading1')
    expect(edit.text).toBe('# 見出し')
    expect(edit.text.slice(edit.selectionStart, edit.selectionEnd)).toBe('見出し')
  })

  it('行頭に見出しを付け、既存の見出しは付け替える', () => {
    expect(applyMarkdown('1日目', 0, 0, 'heading2').text).toBe('## 1日目')
    expect(applyMarkdown('# 1日目', 3, 3, 'heading2').text).toBe('## 1日目')
  })

  it('複数行を箇条書き・番号リストにする', () => {
    const text = '宿\n食事'
    expect(applyMarkdown(text, 0, text.length, 'list').text).toBe('- 宿\n- 食事')
    expect(applyMarkdown(text, 0, text.length, 'orderedList').text).toBe('1. 宿\n2. 食事')
  })

  it('リンクはURL部分を選択する', () => {
    const edit = applyMarkdown('公式サイト', 0, 5, 'link')
    expect(edit.text).toBe('[公式サイト](https://)')
    expect(edit.text.slice(edit.selectionStart, edit.selectionEnd)).toBe('https://')
  })

  it('区切り線は前後に空行を入れる', () => {
    expect(applyMarkdown('前半', 2, 2, 'divider').text).toBe('前半\n\n---\n\n')
  })
})
