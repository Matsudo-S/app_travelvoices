'use client'

import { useRef } from 'react'
import MarkdownBody from '@/components/ui/markdown-body/MarkdownBody'
import { applyMarkdown, type MarkdownAction } from '@/lib/markdown-insert'
import styles from './create-post.module.css'

const TOOLBAR: { action: MarkdownAction; label: string; title: string }[] = [
  { action: 'heading1', label: '見出し大', title: '大きな見出しを入れる' },
  { action: 'heading2', label: '見出し中', title: '中くらいの見出しを入れる' },
  { action: 'bold', label: '太字', title: '選んだ文字を太字にする' },
  { action: 'list', label: '箇条書き', title: '箇条書きにする' },
  { action: 'orderedList', label: '番号リスト', title: '番号付きリストにする' },
  { action: 'quote', label: '引用', title: '引用にする' },
  { action: 'link', label: 'リンク', title: 'リンクを入れる' },
  { action: 'divider', label: '区切り線', title: '区切り線を入れる' },
]

type Props = {
  value: string
  onChange: (value: string) => void
  placeholder: string
  ariaLabel: string
  previewAriaLabel: string
  /** 未入力時にプレビューへ薄く表示する例文（Markdown）。保存対象にはならない。 */
  exampleMarkdown: string
  compact?: boolean
}

export default function MarkdownEditor({
  value, onChange, placeholder, ariaLabel, previewAriaLabel, exampleMarkdown, compact,
}: Props) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  const insertMarkdown = (action: MarkdownAction) => {
    const textarea = textareaRef.current
    const start = textarea?.selectionStart ?? value.length
    const end = textarea?.selectionEnd ?? value.length
    const edit = applyMarkdown(value, start, end, action)
    onChange(edit.text)
    requestAnimationFrame(() => {
      textarea?.focus()
      textarea?.setSelectionRange(edit.selectionStart, edit.selectionEnd)
    })
  }

  return (
    <div className={styles.bodyEditor}>
      <div className={styles.bodyWrite}>
        <div className={styles.toolbar} aria-label="装飾ボタン">
          {TOOLBAR.map((item) => (
            <button key={item.action} type="button" className={styles.toolbarButton}
              title={item.title} aria-label={item.title}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insertMarkdown(item.action)}>
              {item.label}
            </button>
          ))}
        </div>
        <textarea ref={textareaRef}
          className={`${styles.textarea} ${styles.bodyTextarea} ${compact ? styles.compactTextarea : ''}`}
          value={value} onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder} aria-label={ariaLabel} />
      </div>
      <div className={styles.bodyPreviewPane}>
        <div className={`${styles.bodyPreview} ${compact ? styles.compactPreview : ''}`}
          aria-label={previewAriaLabel}>
          {value.trim() ? (
            <MarkdownBody>{value}</MarkdownBody>
          ) : (
            <div className={styles.bodyPreviewExample} aria-hidden="true">
              <MarkdownBody>{exampleMarkdown}</MarkdownBody>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
