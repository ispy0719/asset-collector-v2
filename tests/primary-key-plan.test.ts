import { describe, expect, it } from 'vitest'
import {
  buildPrimaryKeyPlan,
  buildPrimaryKeySummaryLines,
  buildPrimaryKeyNotice,
  buildPrimaryKeyFieldAudits,
  formatPrimaryKeyIssue
} from '../asset-collector-v2/core/primary-key-plan.uts'
import type { ImportedAsset } from '../asset-collector-v2/core/importer.uts'

function asset(row: number, fields: Record<string, string>): ImportedAsset {
  return { importRow: row, code: fields['财政编号'] ?? '', fields }
}

describe('buildPrimaryKeyPlan', () => {
  it('uses the first field when its value is unique', () => {
    const assets = [
      asset(2, { 资产编号: 'A', 财政编号: 'F1' }),
      asset(3, { 资产编号: 'B', 财政编号: 'F2' })
    ]
    const plan = buildPrimaryKeyPlan(assets, ['资产编号', '财政编号'])
    expect(plan.rows.map(r => r.keyIndex)).toEqual([0, 0])
    expect(plan.excludedRows).toEqual([])
  })

  it('falls back to the next field when the first is empty', () => {
    const assets = [asset(2, { 资产编号: '', 财政编号: 'F1' })]
    const plan = buildPrimaryKeyPlan(assets, ['资产编号', '财政编号'])
    expect(plan.rows[0].keyIndex).toBe(1)
  })

  it('falls back to the next field when the first is duplicated', () => {
    const assets = [
      asset(2, { 资产编号: 'A', 财政编号: 'F1' }),
      asset(3, { 资产编号: 'A', 财政编号: 'F2' })
    ]
    const plan = buildPrimaryKeyPlan(assets, ['资产编号', '财政编号'])
    expect(plan.rows.map(r => r.keyIndex)).toEqual([1, 1])
  })

  it('excludes rows when every selected field is empty or duplicated', () => {
    const assets = [
      asset(2, { 资产编号: 'A', 财政编号: '' }),
      asset(3, { 资产编号: 'A', 财政编号: '' })
    ]
    const plan = buildPrimaryKeyPlan(assets, ['资产编号', '财政编号'])
    expect(plan.rows.map(r => r.keyIndex)).toEqual([-1, -1])
    expect(plan.excludedRows).toEqual([2, 3])
  })

  it('does not let a fallback value collide with an already-covered row', () => {
    const assets = [
      asset(2, { 资产编号: 'A', 财政编号: 'F1' }),
      asset(3, { 资产编号: '', 财政编号: 'F1' })
    ]
    const plan = buildPrimaryKeyPlan(assets, ['资产编号', '财政编号'])
    expect(plan.rows.map(r => r.keyIndex)).toEqual([0, -1])
    expect(plan.excludedRows).toEqual([3])
  })

  it('trims spaces before comparing values', () => {
    const assets = [
      asset(2, { 资产编号: 'A ', 财政编号: 'F1' }),
      asset(3, { 资产编号: 'A', 财政编号: 'F2' })
    ]
    const plan = buildPrimaryKeyPlan(assets, ['资产编号', '财政编号'])
    expect(plan.rows.map(r => r.keyIndex)).toEqual([1, 1])
  })

  it('counts empty values', () => {
    const assets = [
      asset(2, { 资产编号: '', 财政编号: 'F1' }),
      asset(3, { 资产编号: 'A', 财政编号: 'F2' })
    ]
    const plan = buildPrimaryKeyPlan(assets, ['资产编号'])
    expect(plan.totalRows).toBe(2)
    expect(plan.perKey[0].emptyRows).toEqual([2])
    expect(plan.perKey[0].usableRows).toBe(1)
    expect(plan.perKey[0].unavailableRows).toBe(1)
    expect(plan.summary.firstKeyEmpty).toBe(1)
  })

  it('only spaces counts as empty', () => {
    const assets = [asset(2, { 资产编号: '   ', 财政编号: 'F1' })]
    const plan = buildPrimaryKeyPlan(assets, ['资产编号'])
    expect(plan.perKey[0].emptyRows).toEqual([2])
    expect(plan.summary.firstKeyEmpty).toBe(1)
  })

  it('groups duplicate rows', () => {
    const assets = [
      asset(2, { 资产编号: 'A', 财政编号: 'F1' }),
      asset(3, { 资产编号: 'A', 财政编号: 'F2' }),
      asset(4, { 资产编号: 'B', 财政编号: 'F3' })
    ]
    const plan = buildPrimaryKeyPlan(assets, ['资产编号'])
    expect(plan.perKey[0].duplicateGroups).toEqual([{ value: 'A', rows: [2, 3] }])
    expect(plan.summary.firstKeyDuplicate).toBe(2)
  })

  it('duplicates after trimming', () => {
    const assets = [
      asset(2, { 资产编号: 'A ', 财政编号: 'F1' }),
      asset(3, { 资产编号: ' A', 财政编号: 'F2' })
    ]
    const plan = buildPrimaryKeyPlan(assets, ['资产编号'])
    expect(plan.perKey[0].duplicateGroups).toEqual([{ value: 'A', rows: [2, 3] }])
  })

  it('case differences are not duplicates', () => {
    const assets = [
      asset(2, { 资产编号: 'A', 财政编号: 'F1' }),
      asset(3, { 资产编号: 'a', 财政编号: 'F2' })
    ]
    const plan = buildPrimaryKeyPlan(assets, ['资产编号'])
    expect(plan.perKey[0].duplicateGroups).toEqual([])
    expect(plan.perKey[0].usableRows).toBe(2)
  })

  it('multi-key fallback per row', () => {
    const assets = [
      asset(2, { 资产编号: 'A', 财政编号: 'F1' }),
      asset(3, { 资产编号: 'A', 财政编号: 'F2' })
    ]
    const plan = buildPrimaryKeyPlan(assets, ['资产编号', '财政编号'])
    expect(plan.rows.map(r => r.keyIndex)).toEqual([1, 1])
    expect(plan.summary.needSecondKey).toBe(2)
    expect(plan.perKey[1].scopeRows).toBe(2)
  })

  it('second key only audits problem rows', () => {
    const assets = [
      asset(2, { 资产编号: 'A', 财政编号: 'F1' }),
      asset(3, { 资产编号: 'A', 财政编号: 'F1' }),
      asset(4, { 资产编号: 'B', 财政编号: 'F2' })
    ]
    const plan = buildPrimaryKeyPlan(assets, ['资产编号', '财政编号'])
    expect(plan.perKey[1].scopeRows).toBe(2)
    expect(plan.perKey[1].duplicateGroups).toEqual([{ value: 'F1', rows: [2, 3] }])
  })

  it('all keys unavailable', () => {
    const assets = [
      asset(2, { 资产编号: 'A', 财政编号: '' }),
      asset(3, { 资产编号: 'A', 财政编号: '' })
    ]
    const plan = buildPrimaryKeyPlan(assets, ['资产编号', '财政编号'])
    expect(plan.excludedRows).toEqual([2, 3])
    expect(plan.summary.allUnusable).toBe(2)
  })

  it('aggregates issues by row', () => {
    const assets = [
      asset(2, { 资产编号: '', 财政编号: 'F1' }),
      asset(3, { 资产编号: 'B', 财政编号: 'F1' }),
      asset(4, { 资产编号: 'B', 财政编号: 'F2' })
    ]
    const plan = buildPrimaryKeyPlan(assets, ['资产编号', '财政编号'])
    expect(plan.problemRows).toEqual([
      { importRow: 2, issues: [
        { field: '资产编号', type: 'empty', value: '' },
        { field: '财政编号', type: 'duplicate', value: 'F1' }
      ] },
      { importRow: 3, issues: [
        { field: '资产编号', type: 'duplicate', value: 'B' },
        { field: '财政编号', type: 'duplicate', value: 'F1' }
      ] },
      { importRow: 4, issues: [
        { field: '资产编号', type: 'duplicate', value: 'B' }
      ] }
    ])
  })
})

describe('主键审查展示文案', () => {
  it('builds all six summary lines in order', () => {
    const assets = [
      asset(2, { 资产编号: 'A', 财政编号: 'F1' }),
      asset(3, { 资产编号: 'A', 财政编号: '' })
    ]
    const plan = buildPrimaryKeyPlan(assets, ['资产编号', '财政编号'])
    expect(buildPrimaryKeySummaryLines(plan)).toEqual([
      '总行数：2',
      '第一主键可用：0 行',
      '第一主键空值：0 行',
      '第一主键重复：2 行',
      '需要第二主键兜底：2 行',
      '全部主键都不可用：1 行'
    ])
  })

  it('formats empty and duplicate issues as chips', () => {
    expect(formatPrimaryKeyIssue({ field: '资产编号', type: 'empty', value: '' })).toBe('资产编号：空值')
    expect(formatPrimaryKeyIssue({ field: '财政编号', type: 'duplicate', value: 'F1' })).toBe('财政编号：重复 F1')
  })

  it('warns when some rows cannot be counted', () => {
    const assets = [
      asset(2, { 资产编号: 'A', 财政编号: '' }),
      asset(3, { 资产编号: 'A', 财政编号: '' })
    ]
    const plan = buildPrimaryKeyPlan(assets, ['资产编号', '财政编号'])
    expect(buildPrimaryKeyNotice(plan)).toBe(
      '仍有 2 行无法盘点：请修正数据后重新导入，或继续配置后续主键。'
    )
  })
})

describe('逐主键审查块', () => {
  it('lists empty rows, duplicate groups and row numbers for one key', () => {
    const assets = [
      asset(2, { 资产编号: '', 财政编号: 'F1' }),
      asset(3, { 资产编号: 'A', 财政编号: 'F2' }),
      asset(4, { 资产编号: 'A', 财政编号: 'F3' })
    ]
    const plan = buildPrimaryKeyPlan(assets, ['资产编号'])
    expect(buildPrimaryKeyFieldAudits(plan)).toEqual([
      {
        title: '第一主键 · 资产编号',
        headline: '作用 3 行 · 空值 1 行 · 重复 1 组 2 行 · 可用 0 行',
        groups: ['重复值 A → 第 3、4 行']
      }
    ])
  })

  it('scopes the second key to rows the first key could not cover', () => {
    const assets = [
      asset(2, { 资产编号: 'A', 财政编号: 'F1' }),
      asset(3, { 资产编号: 'A', 财政编号: 'F1' }),
      asset(4, { 资产编号: 'B', 财政编号: 'F2' })
    ]
    const plan = buildPrimaryKeyPlan(assets, ['资产编号', '财政编号'])
    const views = buildPrimaryKeyFieldAudits(plan)
    // 第 4 行第一主键就唯一，第二主键不该再审它。
    expect(views.map(v => v.title)).toEqual(['第一主键 · 资产编号', '第二主键 · 财政编号'])
    expect(views[0].headline).toBe('作用 3 行 · 空值 0 行 · 重复 1 组 2 行 · 可用 1 行')
    expect(views[1].headline).toBe('只审查前面主键未覆盖的 2 行 · 空值 0 行 · 重复 1 组 2 行 · 可用 0 行')
    expect(views[1].groups).toEqual(['重复值 F1 → 第 2、3 行'])
  })

  it('leaves groups empty when nothing duplicates', () => {
    const assets = [
      asset(2, { 资产编号: 'A', 财政编号: 'F1' }),
      asset(3, { 资产编号: 'B', 财政编号: 'F2' })
    ]
    const plan = buildPrimaryKeyPlan(assets, ['资产编号'])
    expect(buildPrimaryKeyFieldAudits(plan)[0].groups).toEqual([])
  })
})
