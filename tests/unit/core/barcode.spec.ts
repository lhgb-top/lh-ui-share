import { describe, expect, it } from 'vitest'
import {
  barcodeToSvgPath,
  canEncodeCode128,
  canEncodeEan13,
  countBarcodeDarkModules,
  drawBarcodeToCanvas,
  ean13ChecksumDigit,
  encodeBarcode,
  encodeCode128,
  encodeEan13,
  resolveBarcodeProps,
} from '../../../src/core/barcode'
import { LH_BARCODE_DEFAULTS } from '../../../src/core/barcode'

/** 假 ctx：记录 fillRect 调用（模块位 → 矩形序列） */
function fakeCtx() {
  const rects: { x: number; w: number }[] = []
  return {
    ctx: { fillStyle: '', fillRect: (x: number, _y: number, w: number) => rects.push({ x, w }) },
    rects,
  }
}

describe('canEncodeCode128', () => {
  it('空串不可编码', () => {
    expect(canEncodeCode128('')).toBe(false)
  })

  it('ASCII 可编码，中文不可', () => {
    expect(canEncodeCode128('ABC123')).toBe(true)
    expect(canEncodeCode128('水墨')).toBe(false)
    expect(canEncodeCode128('café')).toBe(false)
  })
})

describe('encodeCode128 结构', () => {
  it('编码结果模块数 = 11×(符号数) + 2（终止符 13 模块）', () => {
    // 'A'：StartB + 'A' + 校验 + 终止 = 4 符号 → 11*3+13 = 46
    expect(encodeCode128('A').length).toBe(46)
  })

  it('纯数字起步用 Set C（起始符 105 = 11010011100）', () => {
    expect(encodeCode128('12345').slice(0, 11).join('')).toBe('11010011100')
  })

  it('字母起步用 Set B（起始符 104 = 11010010000）', () => {
    expect(encodeCode128('ABC').slice(0, 11).join('')).toBe('11010010000')
  })

  it('终止符 13 模块（1100011101011）', () => {
    const bits = encodeCode128('A')
    expect(bits.slice(-13).join('')).toBe('1100011101011')
  })

  it('条与空交替（首模块必为条 1、末模块必为条 1）', () => {
    for (const text of ['A', '123', 'lhgb.top', '0123456789']) {
      const bits = encodeCode128(text)
      expect(bits[0]).toBe(1)
      expect(bits[bits.length - 1]).toBe(1)
    }
  })

  it('同一文本稳定输出（纯函数确定性）', () => {
    expect(encodeCode128('ABC123')).toEqual(encodeCode128('ABC123'))
    expect(encodeCode128('lhgb.top')).toEqual(encodeCode128('lhgb.top'))
  })

  it('直接调用非法输入抛 RangeError（守卫前置防死循环）', () => {
    expect(() => encodeCode128('水墨')).toThrow(RangeError)
  })
})

describe('encodeBarcode 入口', () => {
  it('默认 type=CODE128、margin=10（首尾各 10 空模块）', () => {
    const r = encodeBarcode('A')
    expect(r.type).toBe('CODE128')
    expect(r.margin).toBe(10)
    expect(r.bits.slice(0, 10).every((b) => b === 0)).toBe(true)
    expect(r.bits.slice(-10).every((b) => b === 0)).toBe(true)
    expect(r.modules).toBe(r.bits.length)
  })

  it('margin=0 时无静区', () => {
    const r = encodeBarcode('A', { margin: 0 })
    expect(r.bits[0]).toBe(1)
    expect(r.bits.every((b) => b === 0)).toBe(false)
  })

  it('CODE128 含非 ASCII 抛 RangeError', () => {
    expect(() => encodeBarcode('水墨')).toThrow(RangeError)
  })

  it('EAN13：12 位补校验位', () => {
    const r = encodeBarcode('590123412345', { type: 'EAN13' })
    expect(r.text).toBe('5901234123457')
    expect(r.bits.length).toBe(95 + 20)
  })

  it('EAN13：13 位校验失败抛 RangeError', () => {
    expect(() => encodeBarcode('5901234123450', { type: 'EAN13' })).toThrow(RangeError)
  })

  it('EAN13：非 12/13 位数字抛 RangeError', () => {
    expect(() => encodeBarcode('59012341234', { type: 'EAN13' })).toThrow(RangeError)
    expect(() => encodeBarcode('590123412345a', { type: 'EAN13' })).toThrow(RangeError)
  })

  it('EAN13 模块数 = 95（守护条 3+42+5+42+3）', () => {
    expect(encodeBarcode('692900010014', { type: 'EAN13', margin: 0 }).modules).toBe(95)
  })
})

describe('ean13ChecksumDigit', () => {
  it('已知校验位', () => {
    expect(ean13ChecksumDigit('590123412345')).toBe(7)
    expect(ean13ChecksumDigit('692900010014')).toBe(2)
    expect(ean13ChecksumDigit('400638133393')).toBe(1)
  })

  it('校验位为 0 的情形（和为 10 的倍数）', () => {
    expect(ean13ChecksumDigit('690102818029')).toBe(0)
  })

  it('校验位与参考库口径对拍（100 组确定性抽样：首数字 1-9 轮转 + 余位为序号补位）', () => {
    // 参考口径（jsbarcode）：idx 奇数位 ×3、偶数位 ×1
    for (let n = 0; n < 100; n++) {
      const lead = (n % 9) + 1
      const rest = String(n).padStart(11, '0').slice(0, 11)
      const s = String(lead) + rest
      const ref = (10 - (s.split('').reduce((sum, a, idx) => (idx % 2 ? sum + +a * 3 : sum + +a), 0) % 10)) % 10
      expect(ean13ChecksumDigit(s)).toBe(ref)
    }
  })
})

describe('canEncodeEan13', () => {
  it('合法 13 位 true', () => {
    expect(canEncodeEan13('5901234123457')).toBe(true)
  })

  it('非法校验位 false', () => {
    expect(canEncodeEan13('5901234123450')).toBe(false)
  })

  it('12 位 true（待补）', () => {
    expect(canEncodeEan13('590123412345')).toBe(true)
  })

  it('非数字 false', () => {
    expect(canEncodeEan13('59012341234a')).toBe(false)
    expect(canEncodeEan13('5901234123')).toBe(false)
  })
})

describe('encodeEan13', () => {
  it('守护条位置正确（开头 101、中间 01010、结尾 101）', () => {
    const { bits } = encodeEan13('5901234123457')
    const s = bits.join('')
    expect(s.slice(0, 3)).toBe('101')
    expect(s.slice(45, 50)).toBe('01010')
    expect(s.slice(-3)).toBe('101')
  })

  it('返回完整 13 位文案', () => {
    expect(encodeEan13('590123412345').text).toBe('5901234123457')
  })
})

describe('resolveBarcodeProps', () => {
  it('默认 type/height/margin/showText', () => {
    expect(resolveBarcodeProps({ value: 'A' })).toMatchObject({
      type: 'CODE128',
      height: 64,
      margin: 10,
      showText: false,
    })
  })

  it('value/color/bgColor 透传', () => {
    expect(resolveBarcodeProps({ value: 'x', color: '#f00', bgColor: '#eee' })).toMatchObject({
      value: 'x',
      color: '#f00',
      bgColor: '#eee',
    })
  })
})

describe('LH_BARCODE_DEFAULTS', () => {
  it('四项默认值', () => {
    expect(LH_BARCODE_DEFAULTS).toEqual({ type: 'CODE128', height: 64, margin: 10, showText: false })
  })
})

describe('渲染收口', () => {
  it('barcodeToSvgPath：仅条（1）生成矩形段，空（0）跳过', () => {
    const r = encodeBarcode('A', { margin: 0 })
    const d = barcodeToSvgPath(r)
    const segCount = r.bits.reduce((acc, b) => acc + b, 0)
    expect(d.split('M').length - 1).toBe(segCount)
    expect(d).toContain('M0 0h1v1h-1z')
  })

  it('countBarcodeDarkModules = 条模块数（含静区 0）', () => {
    const r = encodeBarcode('A', { margin: 0 })
    expect(countBarcodeDarkModules(r)).toBe(r.bits.reduce((acc, b) => acc + b, 0))
  })

  it('drawBarcodeToCanvas：每个条一个 fillRect，宽 = cell', () => {
    const r = encodeBarcode('ABC', { margin: 0 })
    const { ctx, rects } = fakeCtx()
    drawBarcodeToCanvas(r, ctx, { cell: 2, height: 10 })
    const barCount = r.bits.reduce((acc, b) => acc + b, 0)
    expect(rects.length).toBe(barCount)
    expect(rects.every((rc) => rc.w === 2)).toBe(true)
    // x 坐标 = 模块下标 × cell（只验证条的位置单调递增）
    let prev = -1
    for (const rc of rects) {
      expect(rc.x).toBeGreaterThan(prev)
      prev = rc.x
    }
  })
})
