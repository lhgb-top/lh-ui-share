/**
 * Qrcode 二维码组件类型（框架无关契约）
 */

/** 纠错级别 */
export type LhQrcodeEccLevel = 'L' | 'M' | 'Q' | 'H'

/** 编码选项 */
export interface LhQrcodeOptions {
  /** 纠错级别（默认 M） */
  level?: LhQrcodeEccLevel
  /** 版本 1-40；0 或未传 = 自动选最小可容纳版本 */
  version?: number
  /** 静默区（外边距）模块数（默认 4， spec 最小值） */
  margin?: number
  /** 掩码 0-7；-1 或未传 = 按惩罚分数自动选最优 */
  mask?: number
}

/** 编码结果矩阵 */
export interface LhQrcodeMatrix {
  /** 版本号 1-40 */
  version: number
  /** 纠错级别 */
  level: LhQrcodeEccLevel
  /** 每边模块数（不含静默区）= 4 * version + 17 */
  size: number
  /** 静默区模块数 */
  margin: number
  /** 模块矩阵：modules[y][x] = true 为深色 */
  modules: boolean[][]
}

/** 组件 Props 契约（各端 Props 类型与之对齐） */
export interface LhQrcodeProps {
  /** 编码文本（UTF-8，支持中文） */
  value?: string
  /** 纠错级别 */
  level?: LhQrcodeEccLevel
  /** 版本（0 = 自动） */
  version?: number
  /** 静默区 */
  margin?: number
  /** 前景色（模块色，未传走 lh-qrcode 令牌） */
  color?: string
  /** 背景色（未传走 lh-qrcode 令牌） */
  bgColor?: string
  /** 尺寸 px（渲染画布大小） */
  size?: number
}

/** 默认值（各端 LH_QRCODE_DEFAULTS 对齐） */
export const LH_QRCODE_DEFAULTS: Required<
  Pick<LhQrcodeOptions, 'level' | 'margin' | 'version' | 'mask'>
> = {
  level: 'M',
  margin: 4,
  version: 0,
  mask: -1,
}
