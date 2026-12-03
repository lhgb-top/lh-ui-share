/**
 * Qrcode 纯 JS 编码器（框架无关，零 DOM 依赖，零第三方依赖）
 *
 * 实现完整 ISO/IEC 18004 编码链路：UTF-8 字节模式 → 纠错分块（Reed-Solomon
 * over GF(256)）→ 交织 → 函数图形（定位/分隔/时序/对齐/暗点）→ 8 种掩码
 * 惩罚择优 → 格式信息与版本信息（BCH）。版本 1-40 全支持。
 *
 * 容量与纠错块数表取 ISO/IEC 18004 附录（与 Nayuki QR-Code-generator
 * MIT 实现同源，已逐项核对）。渲染（canvas / SVG）由各端消费本模块输出。
 */
import type { LhQrcodeEccLevel, LhQrcodeMatrix, LhQrcodeOptions } from './types'
import { LH_QRCODE_DEFAULTS } from './types'

export { LH_QRCODE_DEFAULTS } from './types'

/** 纠错级别 → 内部序号 */
const ECC_ORDER: Record<LhQrcodeEccLevel, number> = { L: 0, M: 1, Q: 2, H: 3 }
/** 格式信息中纠错级别的 2-bit 编码（L=01, M=00, Q=11, H=10） */
const FORMAT_LEVEL_BITS = [1, 0, 3, 2]

/**
 * 每块纠错码字数表（行 = 级别 L/M/Q/H，列 = 版本 0..40，列 0 为哨兵）。
 * ISO/IEC 18004 附录 D 表 D.1。
 */
const ECC_CODEWORDS_PER_BLOCK: number[][] = [
  [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
]

/**
 * 纠错块数表（行 = 级别，列 = 版本，列 0 为哨兵）。
 * ISO/IEC 18004 附录 D 表 D.1。
 */
const NUM_ERROR_CORRECTION_BLOCKS: number[][] = [
  [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
]

// ============================== GF(256) 算术 ==============================

const GF_EXP = new Array<number>(512)
const GF_LOG = new Array<number>(256)
;(function initGfTables(): void {
  let x = 1
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x
    GF_LOG[x] = i
    x <<= 1
    if (x & 0x100) x ^= 0x11d
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255]
})()

/** GF(256) 乘法 */
function gfMultiply(a: number, b: number): number {
  if (a === 0 || b === 0) return 0
  return GF_EXP[GF_LOG[a] + GF_LOG[b]]
}

/** Reed-Solomon 生成多项式（系数 from 高到低，不含首项 1） */
function rsComputeDivisor(degree: number): number[] {
  const result = new Array<number>(degree - 1).fill(0).concat([1])
  let root = 1
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < result.length; j++) {
      result[j] = gfMultiply(result[j], root)
      if (j + 1 < result.length) result[j] ^= result[j + 1]
    }
    root = gfMultiply(root, 2)
  }
  return result
}

/** Reed-Solomon 余数（纠错码字，长度 = divisor.length = 纠错码字数） */
function rsComputeRemainder(data: number[], divisor: number[]): number[] {
  const remain = new Array<number>(divisor.length).fill(0)
  for (const byte of data) {
    const factor = byte ^ remain.shift()!
    remain.push(0)
    for (let i = 0; i < remain.length; i++) {
      remain[i] ^= gfMultiply(divisor[i], factor)
    }
  }
  return remain
}

/** 返回数据的第 i 位（高位在前） */
function getBit(x: number, i: number): boolean {
  return ((x >>> i) & 1) !== 0
}

// ============================== 容量换算 ==============================

/** 原始数据模块数（含余数位），公式取自 ISO/IEC 18004 */
function getNumRawDataModules(ver: number): number {
  let result = (16 * ver + 128) * ver + 64
  if (ver >= 2) {
    const numAlign = Math.floor(ver / 7) + 2
    result -= (25 * numAlign - 10) * numAlign - 55
    if (ver >= 7) result -= 36
  }
  return result
}

/** 数据码字数 = 总码字 - 纠错码字 × 块数 */
function getNumDataCodewords(ver: number, levelIdx: number): number {
  return (
    Math.floor(getNumRawDataModules(ver) / 8) -
    ECC_CODEWORDS_PER_BLOCK[levelIdx][ver] * NUM_ERROR_CORRECTION_BLOCKS[levelIdx][ver]
  )
}

/** 计数位的位宽（字节模式：v1-9 = 8 位，v10-40 = 16 位） */
function getCountBits(ver: number): number {
  return ver <= 9 ? 8 : 16
}

/**
 * 字节模式可容纳的最大 UTF-8 字节数（扣除模式 4 位 + 计数位）。
 */
export function getQrcodeByteCapacity(ver: number, level: LhQrcodeEccLevel): number {
  const dataCodewords = getNumDataCodewords(ver, ECC_ORDER[level])
  return Math.floor((dataCodewords * 8 - 4 - getCountBits(ver)) / 8)
}

/** 推荐（最小可容纳）版本；不可容纳返回 -1 */
export function recommendQrcodeVersion(
  byteLength: number,
  level: LhQrcodeEccLevel,
): number {
  for (let ver = 1; ver <= 40; ver++) {
    if (getQrcodeByteCapacity(ver, level) >= byteLength) return ver
  }
  return -1
}

/** 校验纠错级别字面量 */
export function normalizeQrcodeLevel(level: string | undefined): LhQrcodeEccLevel {
  const l = String(level ?? 'M').toUpperCase()
  return l === 'L' || l === 'M' || l === 'Q' || l === 'H' ? l : 'M'
}

/** 校验版本（1-40；0 = 自动） */
export function normalizeQrcodeVersion(version: number | undefined): number {
  const v = Number(version ?? 0)
  if (!Number.isInteger(v) || v < 0 || v > 40) return 0
  return v
}

/** 校验掩码（0-7；-1 = 自动） */
export function normalizeQrcodeMask(mask: number | undefined): number {
  const m = Number(mask ?? -1)
  if (!Number.isInteger(m) || m < -1 || m > 7) return -1
  return m
}

/** UTF-8 手编码（小程序运行时无 TextEncoder） */
export function utf8EncodeQrcode(text: string): number[] {
  const bytes: number[] = []
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0
    if (code < 0x80) {
      bytes.push(code)
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >>> 6), 0x80 | (code & 0x3f))
    } else if (code < 0x10000) {
      bytes.push(
        0xe0 | (code >>> 12),
        0x80 | ((code >>> 6) & 0x3f),
        0x80 | (code & 0x3f),
      )
    } else {
      bytes.push(
        0xf0 | (code >>> 18),
        0x80 | ((code >>> 12) & 0x3f),
        0x80 | ((code >>> 6) & 0x3f),
        0x80 | (code & 0x3f),
      )
    }
  }
  return bytes
}

// ============================== 数据编码 ==============================

/** 文本 → 二进制位流（字节模式：4 位模式 + 8/16 位计数 + 数据位） */
function encodeByteModeBits(text: string, ver: number): boolean[] {
  const bytes = utf8EncodeQrcode(text)
  const bits: boolean[] = []
  const push = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push(((val >>> i) & 1) === 1)
  }
  push(0b0100, 4) // 字节模式
  push(bytes.length, getCountBits(ver))
  for (const byte of bytes) push(byte, 8)
  return bits
}

/**
 * 位流 → 交织后的码字序列（终止符 + 填充 + 分块纠错 + 交织）。
 */
function buildInterleavedCodewords(
  bits: boolean[],
  ver: number,
  levelIdx: number,
): number[] {
  const rawCodewords = Math.floor(getNumRawDataModules(ver) / 8)
  const dataCodewords = getNumDataCodewords(ver, levelIdx)

  // 终止符（至多 4 个 0）+ 对齐到字节
  const dataBits = bits.slice()
  for (let i = 0; i < 4 && dataBits.length < dataCodewords * 8; i++) dataBits.push(false)
  while (dataBits.length % 8 !== 0) dataBits.push(false)

  // 位 → 码字 + 填充字（0xEC 0x11 交替）
  const data: number[] = []
  for (let i = 0; i < dataBits.length; i += 8) {
    let byte = 0
    for (let j = 0; j < 8; j++) byte = (byte << 1) | (dataBits[i + j] ? 1 : 0)
    data.push(byte)
  }
  const padPattern = [0xec, 0x11]
  for (let i = 0; data.length < dataCodewords; i++) {
    data.push(padPattern[i % 2])
  }

  // 分块纠错
  const numBlocks = NUM_ERROR_CORRECTION_BLOCKS[levelIdx][ver]
  const blockEccLen = ECC_CODEWORDS_PER_BLOCK[levelIdx][ver]
  const shortBlockLen = Math.floor(rawCodewords / numBlocks)
  const numShortBlocks = numBlocks - (rawCodewords % numBlocks)
  const rsDivisor = rsComputeDivisor(blockEccLen)

  const blocks: number[][] = []
  let k = 0
  for (let i = 0; i < numBlocks; i++) {
    const blockData = data.slice(
      k,
      k + shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1),
    )
    k += blockData.length
    const ecc = rsComputeRemainder(blockData, rsDivisor)
    if (i < numShortBlocks) blockData.push(0)
    blocks.push(blockData.concat(ecc))
  }

  // 交织（跳过短块的填充位）
  const result: number[] = []
  for (let i = 0; i < blocks[0].length; i++) {
    for (let j = 0; j < blocks.length; j++) {
      if (i !== shortBlockLen - blockEccLen || j >= numShortBlocks) {
        result.push(blocks[j][i])
      }
    }
  }
  return result
}

// ============================== 矩阵构建 ==============================

/** 对齐图案位置（升序，x/y 通用） */
function getAlignmentPositions(ver: number): number[] {
  if (ver === 1) return []
  const numAlign = Math.floor(ver / 7) + 2
  const step =
    ver === 32
      ? 26
      : Math.ceil((ver * 4 + 4) / (numAlign * 2 - 2)) * 2
  const result = [6]
  for (let pos = 4 * ver + 10; result.length < numAlign; pos -= step) {
    result.splice(1, 0, pos)
  }
  return result
}

/** 格式信息 15-bit BCH（含掩码固定字 0x5412） */
function computeFormatInfo(levelIdx: number, mask: number): number {
  const data = (FORMAT_LEVEL_BITS[levelIdx] << 3) | mask
  let rem = data
  for (let i = 0; i < 10; i++) {
    rem = (rem << 1) ^ ((rem >>> 9) * 0x537)
  }
  return ((data << 10) | rem) ^ 0x5412
}

/** 版本信息 18-bit BCH（v >= 7） */
function computeVersionInfo(ver: number): number {
  let rem = ver
  for (let i = 0; i < 12; i++) {
    rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25)
  }
  return (ver << 12) | rem
}

/** 8 种掩码条件 */
const MASK_CONDITIONS: Array<(x: number, y: number) => boolean> = [
  (x, y) => (x + y) % 2 === 0,
  (_x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
]

/** 惩罚分数（N1=3, N2=3, N3=40, N4=10） */
function calcPenalty(modules: boolean[][]): number {
  const size = modules.length
  let penalty = 0
  // N1：行列 5+ 同色连续
  const runs = (line: boolean[]) => {
    let run = 1
    for (let i = 1; i < line.length; i++) {
      if (line[i] === line[i - 1]) {
        run++
      } else {
        if (run >= 5) penalty += 3 + (run - 5)
        run = 1
      }
    }
    if (run >= 5) penalty += 3 + (run - 5)
  }
  for (let y = 0; y < size; y++) runs(modules[y])
  for (let x = 0; x < size; x++) {
    const col: boolean[] = []
    for (let y = 0; y < size; y++) col.push(modules[y][x])
    runs(col)
  }
  // N2：2x2 同色块（重叠计数）
  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < size - 1; x++) {
      const v = modules[y][x]
      if (
        modules[y][x + 1] === v &&
        modules[y + 1][x] === v &&
        modules[y + 1][x + 1] === v
      ) {
        penalty += 3
      }
    }
  }
  // N3：1011101 带前/后 4 浅色（行/列）
  const finderLike = (line: boolean[]) => {
    for (let i = 0; i + 11 <= line.length; i++) {
      // A：4 浅 + 1011101
      let matchA = true
      let matchB = true
      for (let j = 0; j < 11; j++) {
        const v = line[i + j]
        const a =
          j < 4
            ? false
            : [true, false, true, true, true, false, true][j - 4] // j: 4..10 → 0..6
        const b =
          j >= 7
            ? false
            : [true, false, true, true, true, false, true][j] // j: 0..6
        if (v !== a) matchA = false
        if (v !== b) matchB = false
      }
      if (matchA || matchB) penalty += 40
    }
  }
  for (let y = 0; y < size; y++) finderLike(modules[y])
  for (let x = 0; x < size; x++) {
    const col: boolean[] = []
    for (let y = 0; y < size; y++) col.push(modules[y][x])
    finderLike(col)
  }
  return penalty
}

/** N4：暗模块比例惩罚 */
function calcPenaltyN4(modules: boolean[][]): number {
  let dark = 0
  let total = 0
  for (const row of modules) {
    for (const v of row) {
      if (v) dark++
      total++
    }
  }
  const k = Math.floor((Math.abs((dark * 100) / total - 50) / 5))
  return k * 10
}

/** 绘制定位图案（7×7 + 分隔） */
function drawFinder(modules: boolean[][], x: number, y: number, size: number): void {
  for (let dy = -1; dy <= 7; dy++) {
    for (let dx = -1; dx <= 7; dx++) {
      const xx = x + dx
      const yy = y + dy
      if (xx < 0 || yy < 0 || xx >= size || yy >= size) continue
      const inSeparator = dx === -1 || dx === 7 || dy === -1 || dy === 7
      if (inSeparator) {
        modules[yy][xx] = false
        continue
      }
      const onBorder = dx === 0 || dx === 6 || dy === 0 || dy === 6
      const inCore = dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4
      modules[yy][xx] = onBorder || inCore
    }
  }
}

/**
 * 构建函数图形 + 数据位矩阵（未施加掩码、未绘格式/版本信息）。
 * 返回 { modules, isFunction, dataBits }，供掩码择优复用。
 */
function buildBaseMatrix(
  ver: number,
  data: number[],
): { modules: boolean[][]; isFunction: boolean[][] } {
  const size = 4 * ver + 17
  const modules: boolean[][] = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false),
  )
  const isFunction: boolean[][] = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false),
  )

  const mark = (x: number, y: number, dark: boolean) => {
    modules[y][x] = dark
    isFunction[y][x] = true
  }

  // 定位图案 ×3（含分隔）
  drawFinder(modules, 0, 0, size)
  for (let dy = 0; dy < 8; dy++) for (let dx = 0; dx < 8; dx++) isFunction[dy][dx] = true
  drawFinder(modules, size - 7, 0, size)
  for (let dy = 0; dy < 8; dy++)
    for (let dx = size - 8; dx < size; dx++) isFunction[dy][dx] = true
  drawFinder(modules, 0, size - 7, size)
  for (let dy = size - 8; dy < size; dy++)
    for (let dx = 0; dx < 8; dx++) isFunction[dy][dx] = true

  // 时序图案（第 6 行 / 列，交错深浅）
  for (let i = 8; i < size - 8; i++) {
    mark(6, i, i % 2 === 0)
    mark(i, 6, i % 2 === 0)
  }

  // 暗点
  mark(8, size - 8, true)

  // 对齐图案
  for (const ax of getAlignmentPositions(ver)) {
    for (const ay of getAlignmentPositions(ver)) {
      if ((ax === 6 && ay === 6) || (ax === 6 && ay === size - 7) || (ax === size - 7 && ay === 6)) {
        continue
      }
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const onBorder = Math.abs(dx) === 2 || Math.abs(dy) === 2
          const inCore = dx === 0 && dy === 0
          mark(ax + dx, ay + dy, onBorder || inCore)
        }
      }
    }
  }

  // 预留格式信息区（数据位不写入，格式信息后绘）：15 位竖带（col 8）
  // + 15 位横带（row 8）+ 固定暗点（ISO/IEC 18004 §8.9）
  for (let i = 0; i < 6; i++) isFunction[i][8] = true
  isFunction[7][8] = true
  isFunction[8][8] = true
  for (let i = 8; i < 15; i++) isFunction[size - 15 + i][8] = true
  for (let i = 0; i < 8; i++) isFunction[8][size - 1 - i] = true
  isFunction[8][7] = true
  for (let i = 9; i < 15; i++) isFunction[8][15 - i - 1] = true
  isFunction[size - 8][8] = true

  // 版本信息（v >= 7）：两份 18-bit BCH 拷贝（ISO/IEC 18004 §8.10）
  if (ver >= 7) {
    const info = computeVersionInfo(ver)
    for (let i = 0; i < 18; i++) {
      const bit = getBit(info, i)
      // 右上：rows 0..5 × cols size-11..size-9
      mark(i % 3 + size - 11, Math.floor(i / 3), bit)
      // 左下：rows size-11..size-9 × cols 0..5
      mark(Math.floor(i / 3), i % 3 + size - 11, bit)
    }
  }

  // 数据位（之字扫描，跳过函数模块；掩码待施加）
  let bitIndex = 0
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j
        const upward = ((right + 1) & 2) === 0
        const y = upward ? size - 1 - vert : vert
        if (!isFunction[y][x] && bitIndex < data.length * 8) {
          modules[y][x] = getBit(data[bitIndex >>> 3], 7 - (bitIndex & 7))
          bitIndex++
        }
      }
    }
  }

  return { modules, isFunction }
}

/**
 * Qrcode 主入口：文本 → 矩阵。
 *
 * 超出 v40-H 容量抛错（使用方应预先分片或换承载方式）。
 */
export function encodeQrcode(text: string, options: LhQrcodeOptions = {}): LhQrcodeMatrix {
  const value = String(text ?? '')
  const level = normalizeQrcodeLevel(options.level)
  const levelIdx = ECC_ORDER[level]
  const marginRaw = Number(options.margin ?? LH_QRCODE_DEFAULTS.margin)
  const margin = Number.isInteger(marginRaw) && marginRaw >= 0 ? marginRaw : 4

  const byteLength = utf8EncodeQrcode(value).length
  let ver = normalizeQrcodeVersion(options.version)
  if (ver === 0) ver = recommendQrcodeVersion(byteLength, level)
  if (ver < 0 || byteLength > getQrcodeByteCapacity(ver, level)) {
    throw new Error(
      `qrcode: 文本超出容量（${byteLength} 字节，最大 v40-${level} = ${getQrcodeByteCapacity(40, level)} 字节）`,
    )
  }

  const bits = encodeByteModeBits(value, ver)
  const data = buildInterleavedCodewords(bits, ver, levelIdx)
  const { modules: baseModules, isFunction } = buildBaseMatrix(ver, data)

  // 掩码择优：data = base XOR maskCondition（仅数据模块）
  const size = baseModules.length
  let bestMask = 0
  let bestPenalty = Infinity
  for (let m = 0; m < 8; m++) {
    const condition = MASK_CONDITIONS[m]
    const trial: boolean[][] = Array.from({ length: size }, (_, y) =>
      baseModules[y].map((v, x) => (isFunction[y][x] ? v : v !== condition(x, y))),
    )
    const penalty = calcPenalty(trial) + calcPenaltyN4(trial)
    if (penalty < bestPenalty) {
      bestPenalty = penalty
      bestMask = m
    }
  }

  const requestedMask = normalizeQrcodeMask(options.mask)
  const mask = requestedMask >= 0 ? requestedMask : bestMask
  const condition = MASK_CONDITIONS[mask]
  const modules: boolean[][] = Array.from({ length: size }, (_, y) =>
    baseModules[y].map((v, x) => (isFunction[y][x] ? v : v !== condition(x, y))),
  )

  // 绘制格式信息（两份拷贝：col 8 竖带 + row 8 横带，同 15 位）
  const format = computeFormatInfo(levelIdx, mask)
  for (let i = 0; i < 6; i++) modules[i][8] = getBit(format, i)
  modules[7][8] = getBit(format, 6)
  modules[8][8] = getBit(format, 7)
  for (let i = 8; i < 15; i++) modules[size - 15 + i][8] = getBit(format, i)
  for (let i = 0; i < 8; i++) modules[8][size - 1 - i] = getBit(format, i)
  modules[8][7] = getBit(format, 8)
  for (let i = 9; i < 15; i++) modules[8][15 - i - 1] = getBit(format, i)
  modules[size - 8][8] = true // 固定暗点

  return { version: ver, level, size, margin, modules }
}

// ============================== 渲染辅助 ==============================

/**
 * 矩阵 → SVG path 串（每深色模块一个 1×1 矩形，含静默区偏移）。
 * web 三端可直接 `<path d={...} fill={color}/>`。
 */
export function qrcodeToSvgPath(matrix: LhQrcodeMatrix): string {
  const { modules, margin, size } = matrix
  const parts: string[] = []
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (modules[y][x]) {
        const px = x + margin
        const py = y + margin
        parts.push(`M${px} ${py}h1v1h-1z`)
      }
    }
  }
  return parts.join('')
}

/** 矩阵 → canvas 2d 绘制（含静默区；调用方负责画布尺寸 = (size+2*margin)*cell） */
export function drawQrcodeToCanvas(
  matrix: LhQrcodeMatrix,
  ctx: CanvasRenderingContext2D,
  options: { color?: string; bgColor?: string; cell?: number } = {},
): void {
  const { modules, margin, size } = matrix
  const cell = options.cell ?? 1
  const color = options.color ?? '#1D2129'
  const bgColor = options.bgColor ?? '#FFFFFF'
  const total = size + margin * 2
  ctx.fillStyle = bgColor
  ctx.fillRect(0, 0, total * cell, total * cell)
  ctx.fillStyle = color
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (modules[y][x]) {
        ctx.fillRect((x + margin) * cell, (y + margin) * cell, cell, cell)
      }
    }
  }
}

/** 矩阵深色模块计数（供占比断言 / 测试） */
export function countQrcodeDarkModules(matrix: LhQrcodeMatrix): number {
  let dark = 0
  for (const row of matrix.modules) {
    for (const v of row) if (v) dark++
  }
  return dark
}
