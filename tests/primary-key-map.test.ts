import { describe, expect, it } from 'vitest'
import { parsePrimaryKeyMappings } from '../asset-collector-v2/core/primary-key-map.uts'

describe('parsePrimaryKeyMappings', () => {
  it('parses the label tool mapping CSV with BOM', () => {
    const csv = '\uFEFFprimary_key,field_key,field_label,original,row,cz,zc,name,source_file,sheet\n' +
      'AK123,gy,归属,内科,2,3101010001,ZC-001,测试资产A,/tmp/a.xlsx,Sheet1\n'
    const result = parsePrimaryKeyMappings(csv)
    expect(result.error).toBe('')
    expect(result.mappings).toHaveLength(1)
    expect(result.mappings[0].primaryKey).toBe('AK123')
    expect(result.mappings[0].fieldLabel).toBe('归属')
    expect(result.mappings[0].original).toBe('内科')
    expect(result.mappings[0].row).toBe(2)
    expect(result.mappings[0].cz).toBe('3101010001')
    expect(result.mappings[0].zc).toBe('ZC-001')
  })

  it('rejects a CSV without primary_key', () => {
    const result = parsePrimaryKeyMappings('name,row\nA,2\n')
    expect(result.mappings).toHaveLength(0)
    expect(result.error.length).toBeGreaterThan(0)
  })

  it('skips empty primary keys and tolerates missing optional columns', () => {
    const csv = 'primary_key,row\n,2\nAK9,3\n'
    const result = parsePrimaryKeyMappings(csv)
    expect(result.mappings).toHaveLength(1)
    expect(result.mappings[0].primaryKey).toBe('AK9')
    expect(result.mappings[0].row).toBe(3)
    expect(result.mappings[0].cz).toBe('')
  })
})
