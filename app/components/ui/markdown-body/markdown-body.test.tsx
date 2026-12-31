import { render, screen } from '@testing-library/react'
import MarkdownBody from './MarkdownBody'

describe('MarkdownBody', () => {
  it('見出し・太字・箇条書きを描画する', () => {
    render(<MarkdownBody>{'# 1日目\n\n**川平湾**へ行きました。\n\n- 宿\n- 食事'}</MarkdownBody>)
    expect(screen.getByRole('heading', { level: 1, name: '1日目' })).toBeInTheDocument()
    expect(screen.getByText('川平湾').tagName).toBe('STRONG')
    expect(screen.getByText('宿')).toBeInTheDocument()
  })

  it('生HTMLは実行されず文字として扱う', () => {
    const { container } = render(
      <MarkdownBody>{'本文<script>alert(1)</script><img src=x onerror=alert(1)>'}</MarkdownBody>,
    )
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('img')).toBeNull()
  })

  it('プレーンテキスト記事も段落として表示する', () => {
    render(<MarkdownBody>{'ただの文章です。\n\n次の段落です。'}</MarkdownBody>)
    expect(screen.getByText('ただの文章です。')).toBeInTheDocument()
    expect(screen.getByText('次の段落です。')).toBeInTheDocument()
  })
})
