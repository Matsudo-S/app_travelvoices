export type MarkdownAction =
  | 'heading1'
  | 'heading2'
  | 'bold'
  | 'list'
  | 'orderedList'
  | 'quote'
  | 'link'
  | 'divider'

export interface MarkdownEdit {
  text: string
  selectionStart: number
  selectionEnd: number
}

const LINE_PREFIX: Partial<Record<MarkdownAction, (index: number) => string>> = {
  heading1: () => '# ',
  heading2: () => '## ',
  list: () => '- ',
  orderedList: (i) => `${i + 1}. `,
  quote: () => '> ',
}

const PLACEHOLDER: Partial<Record<MarkdownAction, string>> = {
  heading1: '見出し',
  heading2: '見出し',
  list: '項目',
  orderedList: '項目',
  quote: '引用文',
}

/**
 * テキストエリアの選択範囲にMarkdown記法を適用する。
 * 選択があれば囲む／行頭に付ける、無ければ雛形を挿入して
 * 置き換えやすい部分を選択状態にする。
 */
export function applyMarkdown(
  text: string,
  selectionStart: number,
  selectionEnd: number,
  action: MarkdownAction,
): MarkdownEdit {
  const selected = text.slice(selectionStart, selectionEnd)

  if (action === 'bold') {
    const inner = selected || '太字の文字'
    const inserted = `**${inner}**`
    return {
      text: text.slice(0, selectionStart) + inserted + text.slice(selectionEnd),
      selectionStart: selectionStart + 2,
      selectionEnd: selectionStart + 2 + inner.length,
    }
  }

  if (action === 'link') {
    const label = selected || 'リンクの文字'
    const inserted = `[${label}](https://)`
    return {
      text: text.slice(0, selectionStart) + inserted + text.slice(selectionEnd),
      // URL部分を選択して、そのまま貼り替えられるようにする
      selectionStart: selectionStart + label.length + 3,
      selectionEnd: selectionStart + inserted.length - 1,
    }
  }

  if (action === 'divider') {
    const before = text.slice(0, selectionStart)
    const prefix = before === '' || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n'
    const inserted = `${prefix}---\n\n`
    const cursor = selectionStart + inserted.length
    return {
      text: before + inserted + text.slice(selectionEnd),
      selectionStart: cursor,
      selectionEnd: cursor,
    }
  }

  const prefixFor = LINE_PREFIX[action]
  if (!prefixFor) return { text, selectionStart, selectionEnd }

  // 選択範囲を含む行の先頭から行末までを対象にする
  const lineStart = text.lastIndexOf('\n', selectionStart - 1) + 1
  const lineEndIndex = text.indexOf('\n', selectionEnd)
  const lineEnd = lineEndIndex === -1 ? text.length : lineEndIndex
  const target = text.slice(lineStart, lineEnd)

  if (!target.trim()) {
    const placeholder = PLACEHOLDER[action] ?? ''
    const inserted = `${prefixFor(0)}${placeholder}`
    return {
      text: text.slice(0, lineStart) + inserted + text.slice(lineEnd),
      selectionStart: lineStart + prefixFor(0).length,
      selectionEnd: lineStart + inserted.length,
    }
  }

  const lines = target.split('\n')
  const replaced = lines
    .map((line, i) => {
      // 既存の見出し記号は付け替える
      const stripped = action.startsWith('heading') ? line.replace(/^#{1,6}\s+/, '') : line
      return stripped.trim() ? prefixFor(i) + stripped : stripped
    })
    .join('\n')
  return {
    text: text.slice(0, lineStart) + replaced + text.slice(lineEnd),
    selectionStart: lineStart,
    selectionEnd: lineStart + replaced.length,
  }
}
