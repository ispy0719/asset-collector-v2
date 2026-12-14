import { describe, expect, it } from 'vitest'
import {
  extractAssetCode,
  extractPrimaryKey,
  isAsciiPrimaryKeyValue,
  continueWithNextKey,
  matchByCode,
  matchWithConfirmation,
  matchWithExclusions,
  matchWithMappings
} from '../asset-collector-v2/core/matcher.uts'
import type { MatchConfirmation } from '../asset-collector-v2/core/matcher.uts'
import { buildPrimaryKeyPlan } from '../asset-collector-v2/core/primary-key-plan.uts'
import type { ImportedAsset } from '../asset-collector-v2/core/importer.uts'
import type { PrimaryKeyMapping } from '../asset-collector-v2/core/store.uts'

function asset(importRow: number, code: string, assetCode: string): ImportedAsset {
  return { importRow, code, fields: { 财政编号: code, 资产编号: assetCode } }
}

const assets: ImportedAsset[] = [
  asset(2, '3101010001', 'ZC-001'),
  asset(3, '3101010009', 'ZC-003'),
  asset(4, '3101010009', 'ZC-004'),
  asset(5, '', 'ZC-005')
]

describe('extractAssetCode', () => {
  it('trims surrounding spaces', () => {
    expect(extractAssetCode(' 3101010001 ')).toBe('3101010001')
  })

  it('preserves letter case', () => {
    expect(extractAssetCode('TY2013AbCd')).toBe('TY2013AbCd')
  })

  it('returns an empty string for empty input', () => {
    expect(extractAssetCode('   ')).toBe('')
    expect(extractAssetCode('')).toBe('')
  })

  it('rejects control characters and newlines', () => {
    expect(extractAssetCode('310101\n0001')).toBe('')
    expect(extractAssetCode('310101\t0001')).toBe('')
  })

  it('rejects path and filename illegal characters', () => {
    expect(extractAssetCode('A/B')).toBe('')
    expect(extractAssetCode('A:B')).toBe('')
    expect(extractAssetCode('A*B')).toBe('')
    expect(extractAssetCode('A?B')).toBe('')
    expect(extractAssetCode('A"B')).toBe('')
    expect(extractAssetCode('A<B')).toBe('')
    expect(extractAssetCode('A>B')).toBe('')
    expect(extractAssetCode('A|B')).toBe('')
    expect(extractAssetCode('A\\B')).toBe('')
  })

  it('rejects codes longer than 64 characters', () => {
    expect(extractAssetCode('1'.repeat(65))).toBe('')
    expect(extractAssetCode('1'.repeat(64))).toHaveLength(64)
  })
})

describe('matchByCode', () => {
  it('returns the single row for a unique code', () => {
    const result = matchByCode(assets, '3101010001')
    expect(result.kind).toBe('unique')
    expect(result.assets).toHaveLength(1)
    expect(result.assets[0].importRow).toBe(2)
  })

  it('returns all candidate rows for a duplicate code', () => {
    const result = matchByCode(assets, '3101010009')
    expect(result.kind).toBe('multiple')
    expect(result.assets.map(a => a.importRow)).toEqual([3, 4])
  })

  it('never falls back to the first duplicate row', () => {
    const result = matchByCode(assets, '3101010009')
    expect(result.assets).toHaveLength(2)
  })

  it('returns none for an unknown code', () => {
    const result = matchByCode(assets, '9999999999')
    expect(result.kind).toBe('none')
    expect(result.assets).toHaveLength(0)
  })

  it('never matches rows whose fiscal code is empty', () => {
    const result = matchByCode(assets, '')
    expect(result.kind).toBe('none')
  })

  it('normalizes the incoming scan result before matching', () => {
    const result = matchByCode(assets, '  3101010001  ')
    expect(result.kind).toBe('unique')
    expect(result.code).toBe('3101010001')
  })

  it('does not match a different case', () => {
    const upper = [asset(2, 'ABC123', 'ZC-001')]
    expect(matchByCode(upper, 'abc123').kind).toBe('none')
  })
})

// 回归：真实资产标签二维码除了财政编号还带其他信息（多行、标签、URL 等）。
// extractAssetCode 对换行/冒号一律返回空串，导致整串匹配失效。
// matchByCode 需在整串匹配失败时，从复合文本中识别清单里已有的财政编号。
describe('matchByCode 复合二维码', () => {
  const realAssets: ImportedAsset[] = [
    asset(2, '310101E78803438219000001', 'ZC-001'),
    asset(3, '310101E78803438219000002', 'ZC-002'),
    asset(4, '310101E78803438219000003', 'ZC-003')
  ]

  it('matches a code embedded in a labeled multiline QR', () => {
    const raw = '资产编号：ZC-001\n财政编号：310101E78803438219000001\n存放地点：三楼'
    const result = matchByCode(realAssets, raw)
    expect(result.kind).toBe('unique')
    expect(result.code).toBe('310101E78803438219000001')
  })

  it('matches a code inside key=value text', () => {
    const raw = 'FISCAL_CODE=310101E78803438219000002;DEPT=财务'
    const result = matchByCode(realAssets, raw)
    expect(result.kind).toBe('unique')
    expect(result.code).toBe('310101E78803438219000002')
  })

  it('matches a code in a URL query', () => {
    const raw = 'https://example.com/asset?code=310101E78803438219000003&t=1'
    const result = matchByCode(realAssets, raw)
    expect(result.kind).toBe('unique')
    expect(result.code).toBe('310101E78803438219000003')
  })

  it('still returns none when no known code is present', () => {
    const raw = '财政编号：9999999999\n资产名称：某资产'
    expect(matchByCode(realAssets, raw).kind).toBe('none')
  })

  it('returns all candidates when embedded code is duplicated in list', () => {
    const dupAssets: ImportedAsset[] = [
      asset(2, '310101E78803438219000001', 'ZC-001'),
      asset(3, '310101E78803438219000001', 'ZC-002')
    ]
    const raw = '财政编号：310101E78803438219000001\n备注：重复'
    const result = matchByCode(dupAssets, raw)
    expect(result.kind).toBe('multiple')
    expect(result.assets).toHaveLength(2)
  })

  it('prefers exact whole-string match over substring match', () => {
    const result = matchByCode(realAssets, '310101E78803438219000001')
    expect(result.kind).toBe('unique')
    expect(result.code).toBe('310101E78803438219000001')
  })

  // 用户真实资产标签二维码原文（zxingcpp 解码所得），财政编号藏在多行键值对中间。
  it('matches the real hospital asset label QR with fiscal code in the middle', () => {
    const realAssetsLabel: ImportedAsset[] = [asset(9, 'TY2020000007', '标签-001')]
    const raw = '医院：上海市黄浦区香山中医医院\n' +
      '科室：信息科（黄）（机房中心）\n' +
      '名称：安全防护设备\n' +
      '型号：HPE F1000 AK135\n' +
      '购置：2020-08-18\n' +
      '财政编号：TY2020000007\n' +
      '资产编号：06-71-6-1-02-0306-0002'
    const result = matchByCode(realAssetsLabel, raw)
    expect(result.kind).toBe('unique')
    expect(result.code).toBe('TY2020000007')
  })
})

describe('primary key matching', () => {
  const rows: ImportedAsset[] = [
    {
      importRow: 2,
      code: '3101010001',
      fields: {
        财政编号: '3101010001',
        资产编号: 'ZC-001',
        卡片编号: 'CARD-0001',
        归属: '内科'
      }
    },
    {
      importRow: 3,
      code: '3101010009',
      fields: {
        财政编号: '3101010009',
        资产编号: 'ZC-003',
        卡片编号: 'CARD-0002',
        归属: '外科'
      }
    }
  ]

  it('extracts PRIMARY_KEY from the label qr payload', () => {
    const raw = '医院：测试\nPRIMARY_KEY:CARD-0001\n卡片编号：CARD-0001'
    expect(extractPrimaryKey(raw)).toBe('CARD-0001')
  })

  it('matches an ascii primary key field configured by the user', () => {
    const raw = 'PRIMARY_KEY:CARD-0002\n医院：测试\n卡片编号：CARD-0002\n财政编号：3101010009'
    const result = matchByCode(rows, raw, '卡片编号')
    expect(result.kind).toBe('unique')
    expect(result.assets[0].importRow).toBe(3)
  })

  it('falls back to the original value line for a generated chinese key', () => {
    const raw = 'PRIMARY_KEY:AK1234567890\n医院：测试\n归属：内科'
    const result = matchByCode(rows, raw, '归属')
    expect(result.kind).toBe('unique')
    expect(result.assets[0].importRow).toBe(2)
  })

  it('returns all candidates when the primary key is duplicated', () => {
    const dup: ImportedAsset[] = [
      { importRow: 2, code: '1', fields: { 财政编号: '1', 卡片编号: 'SAME' } },
      { importRow: 3, code: '2', fields: { 财政编号: '2', 卡片编号: 'SAME' } }
    ]
    const result = matchByCode(dup, 'PRIMARY_KEY:SAME', '卡片编号')
    expect(result.kind).toBe('multiple')
    expect(result.assets.map(a => a.importRow)).toEqual([2, 3])
  })

  it('keeps the fiscal-code fallback when no primary field is configured', () => {
    const raw = 'PRIMARY_KEY:CARD-0002\n财政编号：3101010009'
    const result = matchByCode(rows, raw)
    expect(result.kind).toBe('unique')
    expect(result.assets[0].importRow).toBe(3)
  })

  it('falls back to fiscal code when the configured primary key misses', () => {
    const raw = 'PRIMARY_KEY:UNKNOWN\n财政编号：3101010001'
    const result = matchByCode(rows, raw, '卡片编号')
    expect(result.kind).toBe('unique')
    expect(result.assets[0].importRow).toBe(2)
  })
})

describe('isAsciiPrimaryKeyValue', () => {
  it('accepts values the label tool keeps as-is', () => {
    expect(isAsciiPrimaryKeyValue('CARD-0001')).toBe(true)
    expect(isAsciiPrimaryKeyValue('ABC.123_4-5')).toBe(true)
    expect(isAsciiPrimaryKeyValue('A')).toBe(true)
    expect(isAsciiPrimaryKeyValue('3101010001')).toBe(true)
  })

  it('rejects values the label tool would hash into AK', () => {
    expect(isAsciiPrimaryKeyValue('')).toBe(false)
    expect(isAsciiPrimaryKeyValue('内科')).toBe(false)
    expect(isAsciiPrimaryKeyValue('-ABC')).toBe(false)
    expect(isAsciiPrimaryKeyValue('A B')).toBe(false)
    expect(isAsciiPrimaryKeyValue('A'.repeat(65))).toBe(false)
  })
})

describe('primary key mapping', () => {
  const mapped: ImportedAsset[] = [
    {
      importRow: 2,
      code: '3101010001',
      fields: { 财政编号: '3101010001', 资产编号: 'ZC-001', 归属: '内科' }
    },
    {
      importRow: 3,
      code: '3101010009',
      fields: { 财政编号: '3101010009', 资产编号: 'ZC-003', 归属: '外科' }
    }
  ]
  const mappings: PrimaryKeyMapping[] = [
    {
      primaryKey: 'AKASDF12345',
      fieldLabel: '归属',
      original: '内科',
      row: 2,
      cz: '3101010001',
      zc: 'ZC-001'
    }
  ]

  it('resolves an AK hash through the mapping by excel row', () => {
    const raw = 'PRIMARY_KEY:AKASDF12345\n医院：测试'
    const result = matchWithMappings(mapped, raw, ['归属'], mappings)
    expect(result.kind).toBe('unique')
    expect(result.assets[0].importRow).toBe(2)
  })

  it('resolves through the mapping when the original value is not in the qr', () => {
    const raw = 'PRIMARY_KEY:AKASDF12345\n财政编号：3101010001'
    const result = matchWithMappings(mapped, raw, ['归属'], mappings)
    expect(result.kind).toBe('unique')
    expect(result.assets[0].importRow).toBe(2)
  })

  it('falls back to fiscal code when the mapping has no match', () => {
    const raw = 'PRIMARY_KEY:AKUNKNOWN\n财政编号：3101010009'
    const result = matchWithMappings(mapped, raw, ['归属'], mappings)
    expect(result.kind).toBe('unique')
    expect(result.assets[0].importRow).toBe(3)
  })

  it('keeps the direct primary key match ahead of the mapping', () => {
    const raw = 'PRIMARY_KEY:外科\n归属：外科'
    const result = matchWithMappings(mapped, raw, ['归属'], mappings)
    expect(result.kind).toBe('unique')
    expect(result.assets[0].importRow).toBe(3)
  })
})

describe('扫码主键逐行兜底', () => {
  const rows: ImportedAsset[] = [
    {
      importRow: 2,
      code: 'C1',
      fields: { 财政编号: 'C1', 卡片编号: 'SAME', 资产编号: 'ZC-001' }
    },
    {
      importRow: 3,
      code: 'C2',
      fields: { 财政编号: 'C2', 卡片编号: 'SAME', 资产编号: 'ZC-002' }
    }
  ]

  it('第一主键重复时用二维码里的第二主键收窄到唯一行', () => {
    const raw = 'PRIMARY_KEY:SAME\n卡片编号：SAME\n资产编号：ZC-002'
    const result = matchWithMappings(rows, raw, ['卡片编号', '资产编号'], [])
    expect(result.kind).toBe('unique')
    expect(result.assets[0].importRow).toBe(3)
  })

  it('后续主键没有可用值时仍返回多候选供用户手选', () => {
    const raw = 'PRIMARY_KEY:SAME\n卡片编号：SAME'
    const result = matchWithMappings(rows, raw, ['卡片编号', '资产编号'], [])
    expect(result.kind).toBe('multiple')
    expect(result.assets.map(a => a.importRow)).toEqual([2, 3])
  })

  it('后续主键值重复时不会误判成唯一行', () => {
    const dup: ImportedAsset[] = [
      { importRow: 2, code: 'C1', fields: { 财政编号: 'C1', 卡片编号: 'SAME', 资产编号: 'ZC-SAME' } },
      { importRow: 3, code: 'C2', fields: { 财政编号: 'C2', 卡片编号: 'SAME', 资产编号: 'ZC-SAME' } }
    ]
    const raw = 'PRIMARY_KEY:SAME\n卡片编号：SAME\n资产编号：ZC-SAME'
    const result = matchWithMappings(dup, raw, ['卡片编号', '资产编号'], [])
    expect(result.kind).toBe('multiple')
    expect(result.assets.map(a => a.importRow)).toEqual([2, 3])
  })

  it('主键映射命中多行时也能用后续主键收窄', () => {
    const dup: ImportedAsset[] = [
      { importRow: 2, code: 'C1', fields: { 财政编号: 'C1', 资产编号: 'ZC-001' } },
      { importRow: 3, code: 'C1', fields: { 财政编号: 'C1', 资产编号: 'ZC-002' } }
    ]
    const mappings: PrimaryKeyMapping[] = [
      { primaryKey: 'AK1', fieldLabel: '归属', original: '', row: 0, cz: 'C1', zc: '' }
    ]
    const raw = 'PRIMARY_KEY:AK1\n资产编号：ZC-002'
    const result = matchWithMappings(dup, raw, ['归属', '资产编号'], mappings)
    expect(result.kind).toBe('unique')
    expect(result.assets[0].importRow).toBe(3)
  })
})

describe('主键排除行接入扫码匹配', () => {
  const rows: ImportedAsset[] = [
    {
      importRow: 2,
      code: 'C1',
      fields: { 财政编号: 'C1', 卡片编号: 'SAME', 资产编号: 'ZC-001' }
    },
    {
      // 卡片编号重复、资产编号只有空格：所有主键都不可用
      importRow: 3,
      code: 'C3',
      fields: { 财政编号: 'C3', 卡片编号: 'SAME', 资产编号: '   ' }
    },
    {
      importRow: 4,
      code: 'C4',
      fields: { 财政编号: 'C4', 卡片编号: 'SAME', 资产编号: 'ZC-004' }
    }
  ]
  const fields: string[] = ['卡片编号', '资产编号']
  const excluded: number[] = buildPrimaryKeyPlan(rows, fields).excludedRows

  it('主键计划把全部主键都不可用的行放进 excludedRows', () => {
    expect(excluded).toEqual([3])
  })

  it('排除行不会被财政编号命中，而是返回无法盘点', () => {
    const result = matchWithExclusions(rows, 'C3', fields, [], excluded)
    expect(result.kind).toBe('excluded')
    expect(result.assets.map(a => a.importRow)).toEqual([3])
  })

  it('可盘点的行仍按原有规则匹配', () => {
    const result = matchWithExclusions(rows, 'C1', fields, [], excluded)
    expect(result.kind).toBe('unique')
    expect(result.assets[0].importRow).toBe(2)
  })

  it('多候选里不再出现排除行', () => {
    const result = matchWithExclusions(rows, 'PRIMARY_KEY:SAME', fields, [], excluded)
    expect(result.kind).toBe('multiple')
    expect(result.assets.map(a => a.importRow)).toEqual([2, 4])
  })

  it('没有配置主键时保持旧的编号兜底行为', () => {
    const result = matchWithExclusions(rows, 'C3', [], [], excluded)
    expect(result.kind).toBe('unique')
    expect(result.assets[0].importRow).toBe(3)
  })
})

describe('重复主键先确认再用下一主键验证', () => {
  const rows: ImportedAsset[] = [
    {
      importRow: 2,
      code: 'C1',
      fields: { 财政编号: 'C1', 卡片编号: 'SAME', 资产编号: 'ZC-001' }
    },
    {
      importRow: 3,
      code: 'C2',
      fields: { 财政编号: 'C2', 卡片编号: 'SAME', 资产编号: 'ZC-002' }
    }
  ]
  const fields: string[] = ['卡片编号', '资产编号']
  const raw: string = 'PRIMARY_KEY:SAME\n卡片编号：SAME\n资产编号：ZC-002'

  it('重复主键先返回确认请求，不直接替用户收窄', () => {
    const outcome = matchWithConfirmation(rows, raw, fields, [], [])
    expect(outcome.result.kind).toBe('multiple')
    expect(outcome.result.assets.map(a => a.importRow)).toEqual([2, 3])
    expect(outcome.confirmation?.fieldIndex).toBe(0)
    expect(outcome.confirmation?.hasNextKey).toBe(true)
  })

  it('确认后从下一主键收窄到唯一行', () => {
    const first = matchWithConfirmation(rows, raw, fields, [], [])
    const confirmation = first.confirmation as MatchConfirmation
    const next = continueWithNextKey(confirmation, raw, fields, [])
    expect(next.result.kind).toBe('unique')
    expect(next.result.assets[0].importRow).toBe(3)
    expect(next.confirmation).toBeNull()
  })

  it('取消确认时保留当前候选供手选', () => {
    const first = matchWithConfirmation(rows, raw, fields, [], [])
    expect(first.result.kind).toBe('multiple')
    expect(first.result.assets.map(a => a.importRow)).toEqual([2, 3])
  })

  it('没有后续主键时不弹确认框', () => {
    const outcome = matchWithConfirmation(rows, 'PRIMARY_KEY:SAME', ['卡片编号'], [], [])
    expect(outcome.confirmation).toBeNull()
    expect(outcome.result.kind).toBe('multiple')
  })

  it('后续主键仍重复时会再次请求确认', () => {
    const dup: ImportedAsset[] = [
      {
        importRow: 2,
        code: 'C1',
        fields: { 财政编号: 'C1', 卡片编号: 'SAME', 资产编号: 'ZC-SAME', 存放地点: '甲' }
      },
      {
        importRow: 3,
        code: 'C2',
        fields: { 财政编号: 'C2', 卡片编号: 'SAME', 资产编号: 'ZC-SAME', 存放地点: '乙' }
      }
    ]
    const threeKeys: string[] = ['卡片编号', '资产编号', '存放地点']
    const dupRaw: string = 'PRIMARY_KEY:SAME\n卡片编号：SAME\n资产编号：ZC-SAME'
    const first = matchWithConfirmation(dup, dupRaw, threeKeys, [], [])
    const next = continueWithNextKey(first.confirmation as MatchConfirmation, dupRaw, threeKeys, [])
    expect(next.confirmation?.fieldIndex).toBe(1)
    expect(next.result.kind).toBe('multiple')
  })

  it('确认候选里不含主键计划排除的行', () => {
    const mixed: ImportedAsset[] = [
      rows[0],
      {
        importRow: 3,
        code: 'C3',
        fields: { 财政编号: 'C3', 卡片编号: 'SAME', 资产编号: '   ' }
      },
      { importRow: 4, code: 'C4', fields: { 财政编号: 'C4', 卡片编号: 'SAME', 资产编号: 'ZC-004' } }
    ]
    const excluded: number[] = buildPrimaryKeyPlan(mixed, fields).excludedRows
    const outcome = matchWithConfirmation(mixed, raw, fields, [], excluded)
    expect(outcome.confirmation?.candidates.map(a => a.importRow)).toEqual([2, 4])
  })

  it('四参旧入口仍保持自动收窄行为', () => {
    const result = matchWithMappings(rows, raw, fields, [])
    expect(result.kind).toBe('unique')
    expect(result.assets[0].importRow).toBe(3)
  })
})
