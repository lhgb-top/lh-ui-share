import { describe, expect, it } from 'vitest'
import {
  countQrcodeDarkModules,
  encodeQrcode,
  getQrcodeByteCapacity,
  normalizeQrcodeLevel,
  normalizeQrcodeMask,
  normalizeQrcodeVersion,
  qrcodeToSvgPath,
  recommendQrcodeVersion,
  utf8EncodeQrcode,
} from '../../../src/core/qrcode'
import { LH_QRCODE_DEFAULTS } from '../../../src/core/qrcode'

const LONG_TEXT = 'lh-ui 是一个跨端组件库家族，双血脉架构，八仓齐发'

describe('输入归一', () => {
  it('normalizeQrcodeLevel：合法值直传，非法回退 M', () => {
    expect(normalizeQrcodeLevel('L')).toBe('L')
    expect(normalizeQrcodeLevel('h')).toBe('H')
    expect(normalizeQrcodeLevel(undefined)).toBe('M')
    expect(normalizeQrcodeLevel('X')).toBe('M')
  })

  it('normalizeQrcodeVersion：1-40 直传，0=自动，非法回退 0', () => {
    expect(normalizeQrcodeVersion(1)).toBe(1)
    expect(normalizeQrcodeVersion(40)).toBe(40)
    expect(normalizeQrcodeVersion(0)).toBe(0)
    expect(normalizeQrcodeVersion(undefined)).toBe(0)
    expect(normalizeQrcodeVersion(41)).toBe(0)
    expect(normalizeQrcodeVersion(-1)).toBe(0)
  })

  it('normalizeQrcodeMask：0-7 直传，-1=自动，非法回退 -1', () => {
    expect(normalizeQrcodeMask(7)).toBe(7)
    expect(normalizeQrcodeMask(-1)).toBe(-1)
    expect(normalizeQrcodeMask(8)).toBe(-1)
  })

  it('LH_QRCODE_DEFAULTS 对齐', () => {
    expect(LH_QRCODE_DEFAULTS.level).toBe('M')
    expect(LH_QRCODE_DEFAULTS.margin).toBe(4)
    expect(LH_QRCODE_DEFAULTS.version).toBe(0)
    expect(LH_QRCODE_DEFAULTS.mask).toBe(-1)
  })
})

describe('utf8EncodeQrcode', () => {
  it('ASCII 单字节', () => {
    expect(utf8EncodeQrcode('AB')).toEqual([0x41, 0x42])
  })

  it('中文三字节', () => {
    expect(utf8EncodeQrcode('龙')).toEqual([0xe9, 0xbe, 0x99])
  })

  it('emoji 四字节（代理对合并为码点）', () => {
    expect(utf8EncodeQrcode('😀')).toEqual([0xf0, 0x9f, 0x98, 0x80])
  })
})

describe('容量换算', () => {
  it('getQrcodeByteCapacity 与 ISO 表一致', () => {
    expect(getQrcodeByteCapacity(1, 'L')).toBe(17)
    expect(getQrcodeByteCapacity(1, 'M')).toBe(14)
    expect(getQrcodeByteCapacity(1, 'Q')).toBe(11)
    expect(getQrcodeByteCapacity(1, 'H')).toBe(7)
    expect(getQrcodeByteCapacity(40, 'H')).toBe(1273)
  })

  it('recommendQrcodeVersion：最小可容纳版本；不可容纳返回 -1', () => {
    expect(recommendQrcodeVersion(14, 'M')).toBe(1)
    expect(recommendQrcodeVersion(15, 'M')).toBe(2)
    expect(recommendQrcodeVersion(3000, 'L')).toBe(-1)
  })
})

describe('encodeQrcode 编码结构', () => {
  it('自动版本：选最小可容纳版本', () => {
    expect(encodeQrcode('0').version).toBe(1)
    expect(encodeQrcode('https://lhgb.top').version).toBe(2)
    expect(encodeQrcode(LONG_TEXT).version).toBe(5)
  })

  it('提升纠错级别可能抬升版本', () => {
    expect(encodeQrcode(LONG_TEXT, { level: 'H' }).version).toBeGreaterThanOrEqual(
      encodeQrcode(LONG_TEXT, { level: 'L' }).version,
    )
  })

  it('尺寸 = 4v+17；margin 默认 4', () => {
    const m = encodeQrcode('0')
    expect(m.size).toBe(21)
    expect(m.margin).toBe(4)
    expect(encodeQrcode('0', { margin: 0 }).margin).toBe(0)
  })

  it('三个定位图案（finder 7×7）', () => {
    const { modules, size } = encodeQrcode('0')
    const isFinder = (ox: number, oy: number) => {
      for (let dy = 0; dy < 7; dy++) {
        for (let dx = 0; dx < 7; dx++) {
          const onBorder = dx === 0 || dx === 6 || dy === 0 || dy === 6
          const inCore = dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4
          if (modules[oy + dy][ox + dx] !== (onBorder || inCore)) return false
        }
      }
      return true
    }
    expect(isFinder(0, 0)).toBe(true)
    expect(isFinder(size - 7, 0)).toBe(true)
    expect(isFinder(0, size - 7)).toBe(true)
  })

  it('时序图案（第 6 行/列交错）', () => {
    const { modules, size } = encodeQrcode('0')
    for (let i = 8; i < size - 8; i++) {
      expect(modules[6][i]).toBe(i % 2 === 0)
      expect(modules[i][6]).toBe(i % 2 === 0)
    }
  })

  it('固定暗点 (size-8, 8)', () => {
    const m = encodeQrcode('HELLO WORLD')
    expect(m.modules[m.size - 8][8]).toBe(true)
  })

  it('格式信息掩码自洽：反解 15-bit 得掩码与级别（M=00）', () => {
    const m = encodeQrcode('0', { mask: 2 })
    const { modules } = m
    const bits: number[] = []
    for (let i = 0; i < 6; i++) bits.push(modules[i][8] ? 1 : 0)
    bits.push(modules[7][8] ? 1 : 0)
    bits.push(modules[8][8] ? 1 : 0)
    bits.push(modules[8][7] ? 1 : 0)
    for (let i = 9; i < 15; i++) bits.push(modules[8][15 - i - 1] ? 1 : 0)
    let raw = 0
    for (let i = 0; i < 15; i++) raw |= bits[i] << i
    raw ^= 0x5412
    expect((raw >>> 10) & 7).toBe(2) // 掩码
    expect((raw >>> 13) & 3).toBe(0) // 级别 M = 00
  })

  it('版本信息（v>=7）：反解 18-bit 得版本号', () => {
    const m = encodeQrcode(LONG_TEXT, { version: 10 })
    const { modules, size } = m
    let raw = 0
    for (let i = 0; i < 18; i++) {
      const bit = modules[Math.floor(i / 3)][(i % 3) + size - 11]
      raw |= (bit ? 1 : 0) << i
    }
    // 高 6 位为版本号，低 12 位为 BCH 余数
    expect(raw >>> 12).toBe(10)
  })

  it('对齐图案（v2 起在 (size-7, size-7) 等位置）', () => {
    const { modules, size } = encodeQrcode('0', { version: 2 })
    const cx = size - 7
    const cy = size - 7
    expect(modules[cy][cx]).toBe(true) // 核心
    expect(modules[cy][cx - 2]).toBe(true) // 边框
    expect(modules[cy][cx - 1]).toBe(false) // 内环
  })

  it('越界抛错：超出 v40 容量 / 显式版本不足', () => {
    expect(() => encodeQrcode('x'.repeat(3000))).toThrow(/超出容量/)
    expect(() => encodeQrcode('x'.repeat(100), { version: 1 })).toThrow(/超出容量/)
  })

  it('深色模块占比在 30%-70% 之间（掩码均衡产出）', () => {
    for (const text of ['0', LONG_TEXT, 'https://lhgb.top']) {
      const m = encodeQrcode(text)
      const total = m.size * m.size
      const ratio = countQrcodeDarkModules(m) / total
      expect(ratio).toBeGreaterThan(0.3)
      expect(ratio).toBeLessThan(0.7)
    }
  })

  it('同一文本同一显式掩码幂等（可复现）', () => {
    const a = encodeQrcode('HELLO WORLD', { mask: 3 })
    const b = encodeQrcode('HELLO WORLD', { mask: 3 })
    expect(a.modules).toEqual(b.modules)
  })

  it('不同掩码产出不同矩阵（掩码真实参与）', () => {
    const a = encodeQrcode('0', { mask: 0 })
    const b = encodeQrcode('0', { mask: 1 })
    expect(a.modules).not.toEqual(b.modules)
  })

  it('qrcodeToSvgPath：仅深色模块落笔，含 margin 偏移', () => {
    const m = encodeQrcode('0', { margin: 4 })
    const path = qrcodeToSvgPath(m)
    expect(path).toContain('M4 4h1v1h-1z')
    // finder 左上角首格在 (4,4)：modules[0][0] 为深
    expect(m.modules[0][0]).toBe(true)
    // 路径段数 = 深色模块数
    const segments = path.match(/h1v1h-1z/g)?.length ?? 0
    expect(segments).toBe(countQrcodeDarkModules(m))
  })

  it('高版本（多块交织 + 多对齐）：size 正确且无异常', () => {
    const m = encodeQrcode('龙'.repeat(200), { level: 'L' })
    expect(m.size).toBe(4 * m.version + 17)
    expect(m.version).toBeGreaterThan(10)
    expect(countQrcodeDarkModules(m)).toBeGreaterThan(0)
  })
})
