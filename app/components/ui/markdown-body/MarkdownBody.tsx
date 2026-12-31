import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import styles from './markdown-body.module.css'

/**
 * 記事本文のMarkdown描画。react-markdownは生HTMLを描画しないため
 * そのままではXSSにならず、リンクのURLも安全なものだけに制限される。
 * 既存のプレーンテキスト記事は段落としてそのまま表示される。
 */
export default function MarkdownBody({ children }: { children: string }) {
  return (
    <div className={styles.markdown}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children: linkChildren }) => (
            <a href={href} target="_blank" rel="noreferrer noopener">
              {linkChildren}
            </a>
          ),
          img: ({ src, alt }) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={typeof src === 'string' ? src : undefined} alt={alt ?? ''} loading="lazy" />
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}
