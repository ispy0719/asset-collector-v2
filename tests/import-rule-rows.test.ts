import { describe, expect, it } from 'vitest'
import {
  applyRuleDraft,
  flattenImportRuleRows,
  groupImportRules,
  nextRuleRowId,
  removeImportRuleRow
} from '../asset-collector-v2/core/import-rule-rows.uts'
import type { ImportRuleRow } from '../asset-collector-v2/core/import-rule-rows.uts'
import type { ImportRule } from '../asset-collector-v2/core/store.uts'

function rule(column: string, type: 'required' | 'unique', action: 'block' | 'warn'): ImportRule {
  return { column, type, action }
}

function row(
  id: number,
  column: string,
  required: boolean,
  unique: boolean,
  action: 'block' | 'warn'
): ImportRuleRow {
  return { id, column, required, unique, action }
}

describe('groupImportRules', () => {
  it('merges required and unique of the same column and action into one row', () => {
    const rows = groupImportRules(
      [rule('财政编号', 'required', 'block'), rule('财政编号', 'unique', 'block')],
      ['财政编号']
    )
    expect(rows).toHaveLength(1)
    expect(rows[0]).toEqual({
      id: 1,
      column: '财政编号',
      required: true,
      unique: true,
      action: 'block'
    })
  })

  it('keeps the same column split when the actions differ', () => {
    const rows = groupImportRules(
      [rule('财政编号', 'required', 'block'), rule('财政编号', 'unique', 'warn')],
      ['财政编号']
    )
    expect(rows).toHaveLength(2)
    expect(rows[0].action).toBe('block')
    expect(rows[0].required).toBe(true)
    expect(rows[0].unique).toBe(false)
    expect(rows[1].action).toBe('warn')
    expect(rows[1].required).toBe(false)
    expect(rows[1].unique).toBe(true)
  })

  it('keeps the stored order and numbers the rows from 1', () => {
    const rows = groupImportRules(
      [
        rule('资产编号', 'unique', 'block'),
        rule('财政编号', 'required', 'warn'),
        rule('资产编号', 'required', 'block')
      ],
      ['财政编号', '资产编号']
    )
    expect(rows.map(r => r.column)).toEqual(['资产编号', '财政编号'])
    expect(rows.map(r => r.id)).toEqual([1, 2])
    expect(rows[0].required).toBe(true)
    expect(rows[0].unique).toBe(true)
  })

  it('falls back to 财政编号 when there are no rules', () => {
    const rows = groupImportRules([], ['资产编号', '财政编号'])
    expect(rows).toEqual([
      { id: 1, column: '财政编号', required: true, unique: false, action: 'block' }
    ])
  })

  it('falls back to the first column when 财政编号 is missing', () => {
    const rows = groupImportRules([], ['资产编号', '存放地点'])
    expect(rows).toHaveLength(1)
    expect(rows[0].column).toBe('资产编号')
    expect(rows[0].required).toBe(true)
    expect(rows[0].action).toBe('block')
  })

  it('returns no rows when there are no rules and no columns', () => {
    expect(groupImportRules([], [])).toEqual([])
  })
})

describe('nextRuleRowId', () => {
  it('starts at 1 for an empty list', () => {
    expect(nextRuleRowId([])).toBe(1)
  })

  it('uses the largest existing id so deleting a middle row does not reuse an id', () => {
    expect(nextRuleRowId([row(1, 'A', true, false, 'block'), row(3, 'B', true, false, 'block')])).toBe(4)
    expect(nextRuleRowId(removeImportRuleRow([row(1, 'A', true, false, 'block'), row(2, 'B', true, false, 'block')], 2))).toBe(2)
  })
})

describe('applyRuleDraft', () => {
  it('appends a new row and advances nextId', () => {
    const base = [row(1, '财政编号', true, false, 'block')]
    const update = applyRuleDraft(base, 2, {
      id: 0,
      column: '资产编号',
      required: false,
      unique: true,
      action: 'warn'
    })
    expect(update.rows).toHaveLength(2)
    expect(update.rows[1]).toEqual({
      id: 2,
      column: '资产编号',
      required: false,
      unique: true,
      action: 'warn'
    })
    expect(update.nextId).toBe(3)
    expect(base).toHaveLength(1)
  })

  it('updates the matching row in place and keeps nextId', () => {
    const base = [
      row(1, '财政编号', true, false, 'block'),
      row(2, '资产编号', true, false, 'block')
    ]
    const update = applyRuleDraft(base, 3, {
      id: 2,
      column: '资产编号',
      required: true,
      unique: true,
      action: 'warn'
    })
    expect(update.rows.map(r => r.column)).toEqual(['财政编号', '资产编号'])
    expect(update.rows[1].unique).toBe(true)
    expect(update.rows[1].action).toBe('warn')
    expect(update.nextId).toBe(3)
    expect(base[1].unique).toBe(false)
  })

  it('leaves the rows untouched when the id is unknown', () => {
    const base = [row(1, '财政编号', true, false, 'block')]
    const update = applyRuleDraft(base, 2, {
      id: 9,
      column: '资产编号',
      required: true,
      unique: false,
      action: 'block'
    })
    expect(update.rows).toEqual(base)
    expect(update.nextId).toBe(2)
  })
})

describe('removeImportRuleRow', () => {
  it('drops only the named row and keeps the order', () => {
    const base = [
      row(1, '财政编号', true, false, 'block'),
      row(2, '资产编号', true, false, 'block'),
      row(3, '存放地点', false, true, 'warn')
    ]
    const next = removeImportRuleRow(base, 2)
    expect(next.map(r => r.id)).toEqual([1, 3])
    expect(base).toHaveLength(3)
  })

  it('is a no-op for an unknown id', () => {
    const base = [row(1, '财政编号', true, false, 'block')]
    expect(removeImportRuleRow(base, 8)).toEqual(base)
  })
})

describe('flattenImportRuleRows', () => {
  it('splits a required+unique row into required then unique', () => {
    const rules = flattenImportRuleRows([row(1, '财政编号', true, true, 'block')])
    expect(rules).toEqual([
      { column: '财政编号', type: 'required', action: 'block' },
      { column: '财政编号', type: 'unique', action: 'block' }
    ])
  })

  it('keeps the existing order across rows', () => {
    const rules = flattenImportRuleRows([
      row(1, '资产编号', true, false, 'block'),
      row(2, '财政编号', true, true, 'warn')
    ])
    expect(rules).toEqual([
      { column: '资产编号', type: 'required', action: 'block' },
      { column: '财政编号', type: 'required', action: 'warn' },
      { column: '财政编号', type: 'unique', action: 'warn' }
    ])
  })

  it('dedupes the same column and check type, keeping the first occurrence', () => {
    const rules = flattenImportRuleRows([
      row(1, '财政编号', true, false, 'block'),
      row(2, '财政编号', true, false, 'warn')
    ])
    expect(rules).toEqual([{ column: '财政编号', type: 'required', action: 'block' }])
  })

  it('skips rows whose column is empty', () => {
    const rules = flattenImportRuleRows([
      row(1, '', true, true, 'block'),
      row(2, '资产编号', false, true, 'block')
    ])
    expect(rules).toEqual([{ column: '资产编号', type: 'unique', action: 'block' }])
  })

  it('returns an empty list for rows without any check', () => {
    expect(flattenImportRuleRows([row(1, '财政编号', false, false, 'block')])).toEqual([])
  })
})
