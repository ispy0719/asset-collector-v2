import { describe, expect, it } from 'vitest'
import { matchQrFieldsToColumns, parseQrFieldLines } from '../asset-collector-v2/core/qr-fields.uts'
import type { ImportedAsset } from '../asset-collector-v2/core/importer.uts'

function asset(row: number, fields: Record<string, string>): ImportedAsset {
  return { importRow: row, code: fields['财政编号'] ?? '', fields }
}

describe('parseQrFieldLines', () => {
  it('parses full-width and half-width colons', () => {
    const lines = parseQrFieldLines('PRIMARY_KEY:AK1\n资产编号：06-1\n财政编号:F1\n空行\n')
    expect(lines.map(l => l.label)).toEqual(['PRIMARY_KEY', '资产编号', '财政编号'])
    expect(lines[1].value).toBe('06-1')
    expect(lines[2].value).toBe('F1')
  })
})

describe('matchQrFieldsToColumns', () => {
  const assets = [
    asset(2, { 资产编号: '06-1', 财政编号: 'F1', 归属: '内科', 资产名称: '测试资产' })
  ]
  const columns = ['归属', '资产编号', '财政编号', '资产名称']

  it('matches by exact label and skips PRIMARY_KEY/hospital', () => {
    const lines = parseQrFieldLines('PRIMARY_KEY:AK1\n医院：测试医院\n资产编号：06-1\n财政编号：F1')
    expect(matchQrFieldsToColumns(lines, columns, assets)).toEqual(['资产编号', '财政编号'])
  })

  it('falls back to value matching when the label differs', () => {
    const lines = parseQrFieldLines('科室：内科')
    expect(matchQrFieldsToColumns(lines, columns, assets)).toEqual(['归属'])
  })

  it('skips ambiguous value matches', () => {
    const dupAssets = [asset(2, { 归属: '内科', 使用部门: '内科', 资产编号: '06-1' })]
    const lines = parseQrFieldLines('科室：内科')
    expect(matchQrFieldsToColumns(lines, ['归属', '使用部门', '资产编号'], dupAssets)).toEqual([])
  })

  it('does not duplicate a column matched twice', () => {
    const lines = parseQrFieldLines('资产编号：06-1\n资产编号：06-1')
    expect(matchQrFieldsToColumns(lines, columns, assets)).toEqual(['资产编号'])
  })
})
