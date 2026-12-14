import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// 这些断言守住两条真机踩过的坑，而不是检查文案本身：
// 1) 横向 scroll-view 缺 row 布局和 shrink:0 时，真机横滑完全无反应；
// 2) “返回修正”若被刷新重新打开审查区，用户无法收起。
const source = readFileSync('asset-collector/pages/settings/settings.uvue', 'utf8')

function cssBlock(selector: string): string {
  const at = source.indexOf(selector + ' {')
  if (at < 0) {
    return ''
  }
  const end = source.indexOf('}', at)
  return source.substring(at, end)
}

describe('settings audit UI', () => {
  it('keeps horizontal issue list scrollable on device', () => {
    expect(cssBlock('.audit-issues')).toContain('flex-direction: row')
    expect(cssBlock('.audit-issue-list')).toContain('flex-shrink: 0')
  })

  it('respects the dismissed audit state on refresh', () => {
    expect(source).toContain('auditDismissed: false')
    expect(source).toContain('this.auditDismissed = true')
    expect(source).toContain('this.showAudit = !this.auditDismissed')
  })
})
