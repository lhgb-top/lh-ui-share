/**
 * IndexBar 组件纯函数（框架无关）
 *
 * 通讯录式索引栏：右侧字母索引 + 分组锚点定位。跨端纯函数两件套——
 * resolveActiveIndex（scroll-spy 激活分组换算）与 hitIndexBar（触摸侧栏
 * 换算命中索引）；类名计算与默认索引表为本层自持。各端只写响应式胶水
 * （web 端 DOM 测量 + scrollTo；三小程序端 scroll-into-view 锚点换算），
 * 本层不持有任何框架引用。
 */
import { LH_INDEX_BAR_DEFAULTS, type LhIndexBarGroupOffset, type LhIndexBarRect } from './types'

/** 吸顶默认偏移（无导航栏占位） */
export const LH_INDEX_BAR_STICKY_OFFSET_DEFAULT = 0

/**
 * 默认索引表（A-Z）。
 */
export function getDefaultIndexList(): string[] {
  return LH_INDEX_BAR_DEFAULTS.indexList.slice()
}

/**
 * 规范化索引表：未传走 A-Z 默认表；空数组保留（渲染无侧栏）。
 */
export function normalizeIndexList(indexList?: string[] | null): string[] {
  if (indexList === undefined || indexList === null) return getDefaultIndexList()
  return indexList.slice()
}

/**
 * scroll-spy 激活分组换算：给定各分组锚点度量与当前滚动位置，返回激活
 * 索引键（无命中返回空串）。
 *
 * 激活口径：最后一个 anchor.offset <= scrollTop + stickyOffsetTop 的分组。
 * 度量须按 offset 升序（端侧测量后已天然升序）；未度量（空数组）返回 ''。
 */
export function resolveActiveIndex(
  groups: LhIndexBarGroupOffset[],
  scrollTop: number,
  stickyOffsetTop: number = LH_INDEX_BAR_STICKY_OFFSET_DEFAULT,
): string {
  if (!groups.length) return ''
  const threshold = scrollTop + Math.max(stickyOffsetTop, 0)
  let active = ''
  for (const group of groups) {
    if (group.offset <= threshold) active = group.index
    else break
  }
  return active
}

/**
 * 触摸侧栏换算命中索引：视口纵坐标 y 与侧栏几何 → 命中的索引项。
 *
 * 命中口径：相对高度比例映射后再取整钳制；y 落在侧栏几何外（含高度为 0
 * 或索引表为空）返回 null，端侧据此保留上一命中。
 */
export function hitIndexBar(
  indexList: string[],
  y: number,
  rect: LhIndexBarRect,
): string | null {
  if (!indexList.length) return null
  if (rect.height <= 0) return null
  if (y < rect.top || y > rect.top + rect.height) return null
  const relative = (y - rect.top) / rect.height
  let idx = Math.floor(relative * indexList.length)
  if (idx < 0) idx = 0
  if (idx > indexList.length - 1) idx = indexList.length - 1
  return indexList[idx] ?? null
}

/**
 * 侧栏索引项是否激活（高亮判定）。
 */
export function isActiveIndex(active: string, index: string): boolean {
  return active !== '' && active === index
}

/**
 * 根节类名：lh-index-bar + 吸顶修饰。
 */
export function getIndexBarClassNames(props: {
  sticky?: boolean
  active?: boolean
}): string[] {
  const classes = ['lh-index-bar']
  if (props.sticky) classes.push('lh-index-bar--sticky')
  if (props.active) classes.push('lh-index-bar--active')
  return classes
}

/**
 * 侧栏索引项类名：lh-index-bar__index + 激活修饰。
 */
export function getIndexBarItemClassNames(active: boolean): string[] {
  const classes = ['lh-index-bar__index']
  if (active) classes.push('lh-index-bar__index--active')
  return classes
}

/**
 * 分组头类名：lh-index-bar__anchor + 吸顶激活修饰。
 */
export function getIndexBarAnchorClassNames(active: boolean): string[] {
  const classes = ['lh-index-bar__anchor']
  if (active) classes.push('lh-index-bar__anchor--active')
  return classes
}

/** 无障碍标签兜底：索引栏区域说明 */
export function getIndexBarAria(label?: string): string {
  return label || '索引栏'
}
