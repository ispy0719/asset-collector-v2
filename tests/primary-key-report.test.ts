import { describe, expect, it } from 'vitest'
import { buildPrimaryKeyPlan } from '../asset-collector-v2/core/primary-key-plan.uts'
import {
  buildPrimaryKeyReportCsv,
  buildPrimaryKeyReportFileName
} from '../asset-collector-v2/core/primary-key-report.uts'
import type { ImportedAsset } from '../asset-collector-v2/core/importer.uts'

function asset(importRow: number, cz: string, zc: string): ImportedAsset {
  return {
    importRow,
    code: cz,
    fields: { 财政编号: cz, 资产编号: zc }
  }
}

const assets: ImportedAsset[] = [
  asset(1, 'K1', 'ZC-1'),
  asset(2, 'K2', 'ZC-2'),
  asset(3, 'K2', 'ZC-3'),
  asset(4, '', 'ZC-4'),
  asset(5, 'K5', 'ZC-5'),
  asset(6, 'D,6', 'ZC-6'),
  asset(7, 'D,6', 'ZC-7'),
  asset(8, '', ''),
  asset(9, 'D,6', '')
]

const plan = buildPrimaryKeyPlan(assets, ['财政编号', '资产编号'])
const csv = buildPrimaryKeyReportCsv(plan, assets, '2026-12-15 17:10:04')

function lines(): string[] {
  return csv.replace(/^\uFEFF/, '').split('\r\n')
}

describe('buildPrimaryKeyReportCsv', () => {
  it('starts with BOM and uses CRLF so Excel opens it cleanly', () => {
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain('\r\n')
    // 纯 LF 不应出现（BOM 之外的换行必须成对）
    expect(csv.replace(/\r\n/g, '')).not.toContain('\n')
  })

  it('writes header info and the six summary metrics', () => {
    expect(lines()).toContain('主键校验报告')
    expect(lines()).toContain('生成时间,2026-12-15 17:10:04')
    expect(lines()).toContain('主键链（按优先级）,财政编号 → 资产编号')
    expect(lines()).toContain('一、汇总')
    expect(lines()).toContain('总行数,9')
    expect(lines()).toContain('第一主键可用,2')
    expect(lines()).toContain('第一主键空值,2')
    expect(lines()).toContain('第一主键重复,5')
    expect(lines()).toContain('需要第二主键兜底,7')
    expect(lines()).toContain('全部主键都不可用,2')
  })

  it('lists each key audit with scope rows, empty row numbers and duplicate groups', () => {
    expect(lines()).toContain('二、逐主键审查')
    expect(lines()).toContain('1,财政编号,9,2,第 4、8 行,2,5,2,7')
    expect(lines()).toContain('2,资产编号,7,2,第 8、9 行,0,0,5,2')
    expect(lines()).toContain('三、重复值明细')
    // 重复值本身含逗号，必须被引号包住，否则 Excel 会拆错列
    expect(lines()).toContain('1,财政编号,"D,6",第 6、7、9 行')
    expect(lines()).toContain('1,财政编号,K2,第 2、3 行')
  })

  it('shows per-row outcome: first key, fallback key, and all-unusable rows', () => {
    expect(lines()).toContain('四、逐行结果')
    expect(lines()).toContain('1,第一主键可用,财政编号,K1,')
    expect(lines()).toContain('2,第2主键兜底,资产编号,ZC-2,财政编号：重复 K2')
    expect(lines()).toContain('4,第2主键兜底,资产编号,ZC-4,财政编号：空值')
    expect(lines()).toContain('8,全部主键都不可用,,,财政编号：空值；资产编号：空值')
    // 问题明细里的值带逗号/引号时整体转义
    expect(lines()).toContain('9,全部主键都不可用,,,"财政编号：重复 D,6；资产编号：空值"')
  })

  it('does not invent duplicate detail when there is none', () => {
    const clean = [asset(1, 'K1', 'ZC-1'), asset(2, 'K2', 'ZC-2')]
    const cleanPlan = buildPrimaryKeyPlan(clean, ['财政编号'])
    const text = buildPrimaryKeyReportCsv(cleanPlan, clean, '2026-12-15 17:10:04')
    expect(text).toContain(',,无重复值,')
  })
})

describe('buildPrimaryKeyReportFileName', () => {
  it('formats local time to a sortable file name and survives empty input', () => {
    expect(buildPrimaryKeyReportFileName('2026-12-15T09:10:04.000Z')).toMatch(
      /^主键校验报告-\d{14}\.csv$/
    )
    expect(buildPrimaryKeyReportFileName('')).toBe('主键校验报告.csv')
  })
})
