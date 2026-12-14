import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// 这些断言守住真机踩过的坑，而不是检查文案本身：
// 1) 嵌套 scroll-view 在真机上纵向手势被外层页面抢走，362 行只能看到 5 行 ——
//    故审查区不得再有内层 scroll-view，问题行随页面原生滚动全部展示，chip 用 wrap；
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
  it('shows all problem rows via native page scroll without nested scroll-view', () => {
    // 审查区内不得再有 scroll-view：真机上内层纵向手势被外层页面抢走，只能看到 5 行。
    const auditBox = source.substring(source.indexOf('class="audit-box"'), source.indexOf('class="audit-actions"'))
    expect(auditBox).not.toContain('<scroll-view')
    // 问题行随页面滚动全部展示，故 .audit-rows 不得定高截断。
    expect(cssBlock('.audit-rows')).not.toContain('height:')
    // 每个问题行的 chip 自动换行，避免横向溢出被截。
    expect(cssBlock('.audit-issue-list')).toContain('flex-wrap: wrap')
  })

  it('respects the dismissed audit state on refresh', () => {
    expect(source).toContain('auditDismissed: false')
    expect(source).toContain('this.auditDismissed = true')
    expect(source).toContain('this.showAudit = !this.auditDismissed')
  })
})
