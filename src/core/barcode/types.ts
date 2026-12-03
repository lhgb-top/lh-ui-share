/**
 * Barcode 条形码类型（框架无关契约）
 *
 * 一维编码：CODE128（A/B/C 子集自动择优）与 EAN-13（含校验位）。
 * 编码结果为模块位数组（1=条/黑，0=空白/白），渲染层按
 * web SVG / MP canvas 2d 两形态出图（与 qrcode 同口径）。
 */

/** 编码制式 */
export type LhBarcodeType = 'CODE128' | 'EAN13'

/** 编码 props 契约（各端 Props 类型与之对齐） */
export interface LhBarcodeProps {
  /** 编码内容（EAN13 为 12 或 13 位数字，12 位自动补校验位、13 位校验不通过抛错） */
  value: string
  /** 编码制式（默认 CODE128） */
  type?: LhBarcodeType
  /** 条高（px，默认 64） */
  height?: number
  /** 左右静区（模块数，默认 10） */
  margin?: number
  /** 前景色（条） */
  color?: string
  /** 背景色（空白） */
  bgColor?: string
  /** 底部可读数字 */
  showText?: boolean
}

/** 编码结果（渲染层唯一消费面） */
export interface LhBarcodeEncodeResult {
  /** 制式 */
  type: LhBarcodeType
  /** 模块位：1=条，0=空白（含静区） */
  bits: number[]
  /** 模块总数（含静区） */
  modules: number
  /** 可读文字（EAN13 为 13 位数字；CODE128 为原文） */
  text: string
  /** 静区模块数 */
  margin: number
}

/** 默认值（各端 LH_BARCODE_DEFAULTS 对齐） */
export const LH_BARCODE_DEFAULTS: Required<
  Pick<LhBarcodeProps, 'type' | 'height' | 'margin' | 'showText'>
> = {
  type: 'CODE128',
  height: 64,
  margin: 10,
  showText: false,
}
