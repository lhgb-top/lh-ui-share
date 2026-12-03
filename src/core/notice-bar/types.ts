/**
 * NoticeBar 公告栏类型（框架无关契约）
 *
 * 跑马灯滚动播报：滚动几何（速度换算时长、无缝循环复制份数、首播延迟）
 * 全部为纯函数，渲染层 web CSS animation 优先 + rAF 兜底 / MP setData 驱动。
 */

/** 播报模式：roll 跑马灯；none 静止 */
export type LhNoticeBarMode = 'roll' | 'none'

/** 组件 Props 契约（各端 Props 类型与之对齐） */
export interface LhNoticeBarProps {
  /** 播报文案（`\n` 分隔多行时逐条滚动） */
  text?: string
  /** 播报模式（默认 roll） */
  mode?: LhNoticeBarMode
  /** 滚动速率（px/s；默认 60） */
  speed?: number
  /** 首次播放延迟（ms；默认 1000） */
  delay?: number
  /** 右侧关闭按钮 */
  closeable?: boolean
  /** 左侧通告图标名 */
  leftIcon?: string
}

/** 默认值（各端 LH_NOTICE_BAR_DEFAULTS 对齐） */
export const LH_NOTICE_BAR_DEFAULTS: Required<
  Pick<LhNoticeBarProps, 'mode' | 'speed' | 'delay' | 'closeable'>
> = {
  mode: 'roll',
  speed: 60,
  delay: 1000,
  closeable: false,
}
