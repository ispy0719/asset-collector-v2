import { describe, expect, it } from 'vitest'
import { applyImportRules, groupRuleIssuesByRow, hasHorizontalOverflow } from '../asset-collector-v2/core/import-rules.uts'
import type { ImportRuleIssue } from '../asset-collector-v2/core/import-rules.uts'
import type { ImportedAsset } from '../asset-collector-v2/core/importer.uts'
import type { ImportRule } from '../asset-collector-v2/core/store.uts'

function asset(row: number, fields: Record<string, string>): ImportedAsset {
  return { importRow: row, code: fields['财政编号'] ?? '', fields }
}

const assets: ImportedAsset[] = [
  asset(2, { 财政编号: 'F1', 资产编号: 'A' }),
  asset(3, { 财政编号: 'F1', 资产编号: '' }),
  asset(4, { 财政编号: '', 资产编号: 'A ' })
]

function rule(column: string, type: 'required' | 'unique', action: 'block' | 'warn'): ImportRule {
  return { column, type, action }
}

describe('applyImportRules', () => {
  it('flags empty required values and blocks when action=block', () => {
    const result = applyImportRules(assets, [rule('财政编号', 'required', 'block')])
    expect(result.issues.map(i => i.importRow)).toEqual([4])
    expect(result.blocked).toBe(true)
  })

  it('does not block when a required rule is warn-only', () => {
    const result = applyImportRules(assets, [rule('财政编号', 'required', 'warn')])
    expect(result.issues).toHaveLength(1)
    expect(result.blocked).toBe(false)
  })

  it('flags duplicated unique values and blocks when action=block', () => {
    const result = applyImportRules(assets, [rule('财政编号', 'unique', 'block')])
    expect(result.issues.map(i => i.importRow)).toEqual([2, 3])
    expect(result.blocked).toBe(true)
  })

  it('does not block when a unique rule is warn-only', () => {
    const result = applyImportRules(assets, [rule('财政编号', 'unique', 'warn')])
    expect(result.issues).toHaveLength(2)
    expect(result.blocked).toBe(false)
  })

  it('does not treat empty values as duplicates', () => {
    const result = applyImportRules(assets, [rule('资产编号', 'unique', 'block')])
    // A 与 "A " 去空格后重复；空值不参与重复判断
    expect(result.issues.map(i => i.importRow)).toEqual([2, 4])
    expect(result.blocked).toBe(true)
  })
})

function issue(importRow: number, column: string, detail: string, action: 'block' | 'warn' = 'block'): ImportRuleIssue {
  return { importRow, column, type: 'required', action, value: '', detail }
}

describe('groupRuleIssuesByRow', () => {
  it('merges all issues of the same row into one group', () => {
    const groups = groupRuleIssuesByRow([
      issue(15, '财政编号', '「财政编号」为空'),
      issue(15, '资产名称', '「资产名称」为空', 'warn')
    ])
    expect(groups).toHaveLength(1)
    expect(groups[0].importRow).toBe(15)
    expect(groups[0].items.map(i => i.column)).toEqual(['财政编号', '资产名称'])
  })

  it('splits issues of different rows into separate groups', () => {
    const groups = groupRuleIssuesByRow([
      issue(3, '财政编号', '「财政编号」为空'),
      issue(8, '财政编号', '「财政编号」为空')
    ])
    expect(groups.map(g => g.importRow)).toEqual([3, 8])
    expect(groups[0].items).toHaveLength(1)
    expect(groups[1].items).toHaveLength(1)
  })

  it('keeps one group per row when several rules hit the same row', () => {
    const result = applyImportRules(assets, [
      rule('财政编号', 'required', 'block'),
      rule('财政编号', 'unique', 'block'),
      rule('资产编号', 'required', 'warn')
    ])
    const groups = groupRuleIssuesByRow(result.issues)
    const rows = groups.map(g => g.importRow)
    // 每一行最多出现一次，第 3 行同时命中「财政编号重复」和「资产编号为空」
    expect(rows).toEqual(Array.from(new Set(rows)))
    expect(rows).toEqual([4, 2, 3])
    expect(groups[2].items).toHaveLength(2)
  })

  it('keeps the first-seen order of rows and the original order of items', () => {
    const groups = groupRuleIssuesByRow([
      issue(9, '资产名称', '「资产名称」为空'),
      issue(2, '财政编号', '「财政编号」为空'),
      issue(9, '财政部门', '「财政部门」为空'),
      issue(2, '资产编号', '「资产编号」为空')
    ])
    expect(groups.map(g => g.importRow)).toEqual([9, 2])
    expect(groups[0].items.map(i => i.column)).toEqual(['资产名称', '财政部门'])
    expect(groups[1].items.map(i => i.column)).toEqual(['财政编号', '资产编号'])
  })

  it('returns an empty array for no issues', () => {
    expect(groupRuleIssuesByRow([])).toEqual([])
  })
})

describe('hasHorizontalOverflow', () => {
  it('flags a single long issue item that is wider than the measured viewport', () => {
    // 只有一个问题项，但文字很长：内容 610 > 视口 288，必须显示横向滑块
    expect(hasHorizontalOverflow(288, 610)).toBe(true)
  })

  it('does not flag when content fits the measured viewport', () => {
    expect(hasHorizontalOverflow(288, 260)).toBe(false)
  })

  it('ignores sub-pixel noise at the exact boundary', () => {
    expect(hasHorizontalOverflow(288, 288.6)).toBe(false)
  })

  it('stays hidden until the viewport width is really measured', () => {
    // 首帧拿不到布局宽度时视口为 0，不能先画个满格假滑块
    expect(hasHorizontalOverflow(0, 610)).toBe(false)
  })
})
