import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// 这些断言守住真机踩过的坑，而不是检查文案本身：
// 1) 嵌套 scroll-view 在真机上纵向手势被外层页面抢走，362 行只能看到 5 行 ——
//    故审查区不得再有内层 scroll-view，问题行随页面原生滚动全部展示，chip 用 wrap；
// 2) “返回修正”若被刷新重新打开审查区，用户无法收起。
const source = readFileSync('asset-collector-v2/pages/settings/settings.uvue', 'utf8')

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

  it('exposes an explicit save button before the audit block', () => {
    // 主键增删、调序本来就即时落盘，但页面上没有任何“已保存”的痕迹，
    // 用户配完主键会以为没生效、到处找保存按钮。按钮必须在审查区之前：
    // 审查区可能列出几百行问题行，放它后面等于被顶到页面最底部。
    const saveAt = source.indexOf('保存主键设置')
    expect(saveAt).toBeGreaterThan(0)
    expect(saveAt).toBeLessThan(source.indexOf('class="audit-box"'))
    expect(source).toContain('@click="saveKeys"')
    // 显式保存要真的重写本地状态并刷新审查，不能只弹个 toast。
    expect(source).toContain('async saveKeys()')
    expect(source).toContain('await this.persistKeys()')
    // 自动保存也要回写状态文案，否则改完还是看不出存没存。
    expect(source).toContain("this.keysStatus = '已自动保存 '")
    expect(cssBlock('.key-save')).not.toBe('')
  })

  it('exposes report export inside the audit block before long problem rows', () => {
    // 报告入口必须和审查结果在同一区域、且在几百行问题行之前，
    // 否则用户看完摘要找不到导出按钮。
    const auditStart = source.indexOf('class="audit-box"')
    const reportAt = source.indexOf('@click="exportReport"')
    const rowsAt = source.indexOf('class="audit-rows"')
    expect(reportAt).toBeGreaterThan(auditStart)
    expect(reportAt).toBeLessThan(rowsAt)
    expect(source).toContain('async runReportExport(')
    // 真的把报告写进沙箱，而不是只弹提示
    expect(source).toContain('await files.write(path, utf8Encode(csv))')
    // 保存到手机走系统「保存到…」界面，分享走系统分享
    expect(source).toContain('saveWithSaf(')
    expect(source).toContain('shareFile(path')
    expect(source).toContain('buildPrimaryKeyReportCsv(')
    expect(cssBlock('.report-box')).not.toBe('')
  })
})
