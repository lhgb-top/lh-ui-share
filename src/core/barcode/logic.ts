/**
 * Barcode 条形码纯逻辑（框架无关，零 DOM 依赖）
 *
 * CODE128（ISO/IEC 15417）：A/B/C 子集自动择优 + 加权和 mod 103 校验位
 * + 起始符/终止符；EAN-13：12 位输入补校验位 / 13 位输入校验，L/G/R
 * 三套编码 + 首位奇偶结构表。输出模块位数组（含静区），渲染层按
 * SVG path / canvas 2d 两形态出图（与 qrcode 同收口）。
 *
 * 编码表为 ISO/IEC 15417 与 EAN 规范的公开标准数据（事实表，非任何库的
 * 专有实现）：每个 CODE128 符号 = 11 模块 3 条 3 空（终止符 13 模块）；
 * EAN-13 每位 = 7 模块，左右各 6 位 + 首位隐含奇偶结构 + 三段守护条。
 */
import type {
  LhBarcodeEncodeResult,
  LhBarcodeProps,
  LhBarcodeType,
} from './types'
import { LH_BARCODE_DEFAULTS } from './types'

export { LH_BARCODE_DEFAULTS } from './types'

// ── CODE128（ISO/IEC 15417 标准数据）──────────────────────────────

/** 107 个符号的模块图样（十进制，每位 1=条 0=空；索引即符号值） */
const CODE128_BARS = [
  0b11011001100, 0b11001101100, 0b11001100110, 0b10010011000, 0b10010001100,
  0b10001001100, 0b10011001000, 0b10011000100, 0b10001100100, 0b11001001000,
  0b11001000100, 0b11000100100, 0b10110011100, 0b10011011100, 0b10011001110,
  0b10111001100, 0b10011101100, 0b10011100110, 0b11001110010, 0b11001011100,
  0b11001001110, 0b11011100100, 0b11001110100, 0b11101101110, 0b11101001100,
  0b11100101100, 0b11100100110, 0b11101100100, 0b11100110100, 0b11100110010,
  0b11011011000, 0b11011000110, 0b11000110110, 0b10100011000, 0b10001011000,
  0b10001000110, 0b10110001000, 0b10001101000, 0b10001100010, 0b11010001000,
  0b11000101000, 0b11000100010, 0b10110111000, 0b10110001110, 0b10001101110,
  0b10111011000, 0b10111000110, 0b10001110110, 0b11101110110, 0b11010001110,
  0b11000101110, 0b11011101000, 0b11011100010, 0b11011101110, 0b11101011000,
  0b11101000110, 0b11100010110, 0b11101101000, 0b11101100010, 0b11100011010,
  0b11101111010, 0b11001000010, 0b11110001010, 0b10100110000, 0b10100001100,
  0b10010110000, 0b10010000110, 0b10000101100, 0b10000100110, 0b10110010000,
  0b10110000100, 0b10011010000, 0b10011000010, 0b10000110100, 0b10000110010,
  0b11000010010, 0b11001010000, 0b11110111010, 0b11000010100, 0b10001111010,
  0b10100111100, 0b10010111100, 0b10010011110, 0b10111100100, 0b10011110100,
  0b10011110010, 0b11110100100, 0b11110010100, 0b11110010010, 0b11011011110,
  0b11011110110, 0b11110110110, 0b10101111000, 0b10100011110, 0b10001011110,
  0b10111101000, 0b10111100010, 0b11110101000, 0b11110100010, 0b10111011110,
  0b10111101110, 0b11101011110, 0b11110101110, 0b11010000100, 0b11010010000,
  0b11010011100, 0b1100011101011,
]

/** 符号值常量 */
const CODE128_START_A = 103
const CODE128_START_B = 104
const CODE128_START_C = 105
const CODE128_STOP = 106
const CODE128_MODULO = 103
/** 切换符号：99=转 C，100=转 B（在 A 中），101=转 A（在 B/C 中） */
const CODE128_SWITCH_C = 99
const CODE128_SWITCH_B = 100
const CODE128_SWITCH_A = 101

type Code128Set = 'A' | 'B' | 'C'

/** 符号值 → 11/13 位模块位数组 */
function symbolToBits(value: number): number[] {
  const pattern = CODE128_BARS[value]
  if (pattern === undefined) throw new RangeError(`CODE128 符号值越界：${value}`)
  // 终止符 13 模块，其余 11 模块；按位展开（高位在前）
  const len = value === CODE128_STOP ? 13 : 11
  const bits: number[] = []
  for (let i = len - 1; i >= 0; i--) bits.push((pattern >> i) & 1)
  return bits
}

/** 字符在 Set A 中可编码（ASCII 0-95） */
function inSetA(code: number): boolean {
  return code >= 0 && code <= 95
}

/** 字符在 Set B 中可编码（ASCII 32-127） */
function inSetB(code: number): boolean {
  return code >= 32 && code <= 127
}

/** 从 pos 起连续数字的位数 */
function digitRunLength(text: string, pos: number): number {
  let n = 0
  for (let i = pos; i < text.length; i++) {
    if (text.charCodeAt(i) < 48 || text.charCodeAt(i) > 57) break
    n++
  }
  return n
}

/** 从 pos 起 A/B 各能连续编码的字符数（取其大者判定去向） */
function abMatchLength(text: string, pos: number, set: 'A' | 'B'): number {
  let n = 0
  for (let i = pos; i < text.length; i++) {
    const code = text.charCodeAt(i)
    if (set === 'A' ? inSetA(code) : inSetB(code)) n++
    else break
  }
  return n
}

/**
 * CODE128 编码：A/B/C 子集自动择优（语义对齐通行做法：
 * 开头连续 ≥2 位数字即起 C；A/B 段内遇前方 ≥4 位连续数字转 C；
 * 数字段结束后按后续字符在 A/B 中可编码长度长者择一）。
 */
export function encodeCode128(text: string): number[] {
  if (text.length === 0) return []
  if (!canEncodeCode128(text)) {
    throw new RangeError('CODE128 仅支持 ASCII（0-127）字符')
  }
  const codes: number[] = []
  const chars = [...text]

  // 1. 起始集合
  let set: Code128Set
  if (digitRunLength(text, 0) >= 2) {
    set = 'C'
  } else {
    const aLen = abMatchLength(text, 0, 'A')
    const bLen = abMatchLength(text, 0, 'B')
    set = aLen > bLen ? 'A' : 'B'
  }
  const startSet = set

  let i = 0
  const pushSwitch = (next: Code128Set) => {
    if (next === 'C') codes.push(CODE128_SWITCH_C)
    else if (next === 'B') codes.push(CODE128_SWITCH_B)
    else codes.push(CODE128_SWITCH_A)
  }

  while (i < chars.length) {
    if (set === 'C') {
      const run = digitRunLength(text, i)
      if (run >= 2) {
        // 成对消费
        const pairs = run >> 1
        for (let p = 0; p < pairs; p++) {
          codes.push(Number(text.slice(i, i + 2)))
          i += 2
        }
        // 剩 1 位数字：并入后续 A/B 段（由 switch 后逻辑处理）
      } else {
        // 数字段结束：按 A/B 可编码长度选择
        const aLen = abMatchLength(text, i, 'A')
        const bLen = abMatchLength(text, i, 'B')
        const next: Code128Set = aLen >= bLen ? 'A' : 'B'
        pushSwitch(next)
        set = next
      }
    } else {
      // A/B 段：先看前方是否有 ≥4 位连续数字（≥2 对）值得转 C
      const ahead = digitRunLength(text, i)
      if (ahead >= 4) {
        pushSwitch('C')
        set = 'C'
      } else {
        const code = text.charCodeAt(i)
        if (set === 'A') {
          if (inSetA(code)) {
            // Set A：控制字符 0-31 → 值 64-95；可打印 32-95 → 值 0-63
            codes.push(code < 32 ? code + 64 : code - 32)
            i++
          } else {
            // A 编不了（>=96）转 B
            pushSwitch('B')
            set = 'B'
          }
        } else {
          if (inSetB(code)) {
            codes.push(code - 32)
            i++
          } else {
            // B 编不了（控制字符）转 A
            pushSwitch('A')
            set = 'A'
          }
        }
      }
    }
  }

  // 2. 起始符（值 = 103/104/105）：取循环开始时的初始集合，不是结束态
  const start = startSet === 'C' ? CODE128_START_C : startSet === 'B' ? CODE128_START_B : CODE128_START_A
  const values = [start, ...codes]

  // 3. 校验位：mod 103 加权和——起始符计 1 次，后续符号按序号 1,2,3… 加权
  //    （与两个公开参考实现 jsbarcode / zint 逐位互证一致）
  let sum = start
  codes.forEach((v, k) => {
    sum += v * (k + 1)
  })
  values.push(sum % CODE128_MODULO)

  // 4. 终止符
  values.push(CODE128_STOP)

  // 5. 符号 → 模块位
  const bits: number[] = []
  for (const v of values) bits.push(...symbolToBits(v))
  return bits
}

/** CODE128 可编码校验：空字符串或含 ASCII 0-127 外字符（中文等）不可编码 */
export function canEncodeCode128(text: string): boolean {
  if (text.length === 0) return false
  for (const ch of text) {
    const code = ch.charCodeAt(0)
    if (code > 127) return false
  }
  return true
}

// ── EAN-13（EAN 规范标准数据）───────────────────────────────────

/** 左侧 L（奇）编码 */
const EAN_L = [
  '0001101', '0011001', '0010011', '0111101', '0100011',
  '0110001', '0101111', '0111011', '0110111', '0001011',
]
/** 左侧 G（偶）编码 */
const EAN_G = [
  '0100111', '0110011', '0011011', '0100001', '0011101',
  '0111001', '0000101', '0010001', '0001001', '0010111',
]
/** 右侧 R 编码 */
const EAN_R = [
  '1110010', '1100110', '1101100', '1000010', '1011100',
  '1001110', '1010000', '1000100', '1001000', '1110100',
]
/** 首位数字决定的左 6 位奇偶结构（L/G 序列） */
const EAN13_STRUCTURE = [
  'LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG',
  'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL',
]
const EAN_GUARD_START = '101'
const EAN_GUARD_CENTER = '01010'
const EAN_GUARD_END = '101'

/** EAN-13 校验位：（各位 × 权重 1/3 交替求和，补到 10 的倍数） */
export function ean13ChecksumDigit(twelve: string): number {
  let sum = 0
  for (let i = 0; i < 12; i++) {
    const d = twelve.charCodeAt(i) - 48
    sum += d * (i % 2 === 0 ? 1 : 3)
  }
  return (10 - (sum % 10)) % 10
}

/** EAN-13 校验输入：12 位数字 → 补校验位返回 13 位；13 位 → 校验失败抛错 */
function normalizeEan13Input(value: string): string {
  if (!/^\d{12,13}$/.test(value)) {
    throw new RangeError('EAN13 需 12 或 13 位数字')
  }
  if (value.length === 12) return value + ean13ChecksumDigit(value)
  if (value.charCodeAt(12) - 48 !== ean13ChecksumDigit(value.slice(0, 12))) {
    throw new RangeError('EAN13 校验位不匹配')
  }
  return value
}

/** EAN-13 编码：返回不含静区的模块位（守护条 + 12 位编码，首位隐含于结构） */
export function encodeEan13(value: string): { bits: number[]; text: string } {
  const digits = normalizeEan13Input(value)
  const structure = EAN13_STRUCTURE[digits.charCodeAt(0) - 48]

  const bits: number[] = []
  const push = (s: string) => {
    for (const ch of s) bits.push(ch === '1' ? 1 : 0)
  }

  push(EAN_GUARD_START)
  for (let i = 1; i <= 6; i++) {
    const d = digits.charCodeAt(i) - 48
    push((structure[i - 1] === 'G' ? EAN_G : EAN_L)[d])
  }
  push(EAN_GUARD_CENTER)
  for (let i = 7; i <= 12; i++) {
    const d = digits.charCodeAt(i) - 48
    push(EAN_R[d])
  }
  push(EAN_GUARD_END)
  return { bits, text: digits }
}

/** EAN-13 可编码校验（12/13 位数字，13 位时校验位须匹配） */
export function canEncodeEan13(value: string): boolean {
  if (!/^\d{12,13}$/.test(value)) return false
  if (value.length === 13 && value.charCodeAt(12) - 48 !== ean13ChecksumDigit(value.slice(0, 12))) return false
  return true
}

// ── 对外编码入口 ─────────────────────────────────────────────

/** props 默认值补齐 */
export function resolveBarcodeProps(
  props: LhBarcodeProps,
): Required<Pick<LhBarcodeProps, 'type' | 'height' | 'margin' | 'showText'>> &
  Pick<LhBarcodeProps, 'value' | 'color' | 'bgColor'> {
  return {
    ...props,
    type: props.type ?? LH_BARCODE_DEFAULTS.type,
    height: props.height ?? LH_BARCODE_DEFAULTS.height,
    margin: props.margin ?? LH_BARCODE_DEFAULTS.margin,
    showText: props.showText ?? LH_BARCODE_DEFAULTS.showText,
  }
}

/**
 * 编码入口：按制式生成模块位（含静区）。
 * EAN13 输入 12 位补校验位、13 位校验失败抛 RangeError；
 * CODE128 含非 ASCII 字符抛 RangeError（超 ASCII 128 不可编码）。
 */
export function encodeBarcode(
  value: string,
  opts: { type?: LhBarcodeType; margin?: number } = {},
): LhBarcodeEncodeResult {
  const type = opts.type ?? LH_BARCODE_DEFAULTS.type
  const margin = opts.margin ?? LH_BARCODE_DEFAULTS.margin
  const pad = (bits: number[]): number[] => [...new Array(margin).fill(0), ...bits, ...new Array(margin).fill(0)]

  if (type === 'EAN13') {
    const { bits, text } = encodeEan13(value)
    return { type, bits: pad(bits), modules: bits.length + margin * 2, text, margin }
  }

  if (!canEncodeCode128(value)) {
    throw new RangeError('CODE128 仅支持 ASCII（0-127）字符')
  }
  const bits = encodeCode128(value)
  return { type: 'CODE128', bits: pad(bits), modules: bits.length + margin * 2, text: value, margin }
}

// ── 渲染收口（与 qrcode 同构：SVG path + canvas 2d）────────────

/**
 * 模块位 → SVG path 段（条=矩形）。返回 path d 字符串：
 * 每段「M x y h w v h h -w z」（从 (0,0) 起，模块宽 1、条高 1，
 * 调用方按 scale 放缩）。仅画条（1）不画空（0），背景由 bgColor 层负责。
 */
export function barcodeToSvgPath(result: LhBarcodeEncodeResult): string {
  const segments: string[] = []
  let x = 0
  for (const bit of result.bits) {
    if (bit === 1) {
      segments.push(`M${x} 0h1v1h-1z`)
    }
    x++
  }
  return segments.join('')
}

/** 统计条模块数（白底的对比校验 / 调试断言用） */
export function countBarcodeDarkModules(result: LhBarcodeEncodeResult): number {
  return result.bits.reduce((acc, b) => acc + b, 0)
}

/**
 * 模块位 → canvas 2d 绘制（模块宽 = cell、原点 (0,0)）。
 * canvas 端共用：各端组件以 ctx 平移缩放后调用。
 */
export function drawBarcodeToCanvas(
  result: LhBarcodeEncodeResult,
  ctx: CanvasRenderingContext2D,
  opts: { cell?: number; height?: number; color?: string } = {},
): void {
  const cell = opts.cell ?? 1
  const height = opts.height ?? 1
  ctx.fillStyle = opts.color ?? '#000000'
  let x = 0
  for (const bit of result.bits) {
    if (bit === 1) ctx.fillRect(x * cell, 0, cell, height)
    x++
  }
}
