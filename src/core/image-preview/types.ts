/**
 * ImagePreview 图片预览组件类型（框架无关契约）
 */

/** 图片项（字符串 url 形态；对象形态保留扩展位） */
export type LhImagePreviewImage = string

/** 组件 Props 契约（各端 Props 类型与之对齐） */
export interface LhImagePreviewProps {
  /** 图片地址列表 */
  images?: LhImagePreviewImage[]
  /** 当前下标（受控；-1 或不传 = 关闭） */
  modelValue?: number
  /** 循环翻页（默认 true） */
  loop?: boolean
  /** 展示下标指示（默认 true） */
  showIndex?: boolean
  /** 滑动动画时长 ms（默认 300） */
  swipeDuration?: number
  /** 点击遮罩关闭（默认 true） */
  closeOnPressOverlay?: boolean
  /** 桌面端展示关闭按钮（默认 true） */
  showClose?: boolean
  /** 双指缩放下限（默认 1） */
  minZoom?: number
  /** 双指缩放上限（默认 3） */
  maxZoom?: number
}

/** 默认值（各端 LH_IMAGE_PREVIEW_DEFAULTS 对齐） */
export const LH_IMAGE_PREVIEW_DEFAULTS: Required<
  Pick<
    LhImagePreviewProps,
    'loop' | 'showIndex' | 'swipeDuration' | 'closeOnPressOverlay' | 'showClose' | 'minZoom' | 'maxZoom'
  >
> = {
  loop: true,
  showIndex: true,
  swipeDuration: 300,
  closeOnPressOverlay: true,
  showClose: true,
  minZoom: 1,
  maxZoom: 3,
}
