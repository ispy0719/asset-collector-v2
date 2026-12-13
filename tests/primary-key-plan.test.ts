import { describe, expect, it } from 'vitest'
import { buildPrimaryKeyPlan } from '../asset-collector/core/primary-key-plan.uts'
import type { ImportedAsset } from '../asset-collector/core/importer.uts'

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
})
