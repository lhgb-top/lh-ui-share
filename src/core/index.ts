/**
 * @lh-ui/share - 纯函数核心库（框架无关的组件逻辑）
 *
 * 聚合全部 core 模块（与子路径导出面一致，新增 core 组件无需改此处，
 * `export *` 自动收录；跨模块同名冲突才需要显式处理，见文件末尾）。
 */

export * from './shared'

export * from './affix'
export * from './alert'
export * from './anchor'
export * from './autocomplete'
export * from './avatar'
export * from './backtop'
export * from './badge'
export * from './breadcrumb'
export * from './button'
export * from './calendar'
export * from './card'
export * from './cascader'
export * from './chart'
export * from './carousel'
export * from './circle-progress'
export * from './checkbox'
export * from './collapse'
export * from './color-picker'
export * from './config'
export * from './countdown'
export * from './date-picker'
export * from './descriptions'
export * from './dialog'
export * from './divider'
export * from './drawer'
export * from './dropdown'
export * from './ellipsis'
export * from './empty'
export * from './floating-panel'
export * from './form'
export * from './grid'
export * from './highlight'
export * from './icon'
export * from './image'
export * from './image-preview'
export * from './index-bar'
export * from './input'
export * from './input-number'
export * from './input-tag'
export * from './loading'
export * from './link'
export * from './list'
export * from './mentions'
export * from './menu'
export * from './message'
export * from './navbar'
export * from './notification'
export * from './pagination'

// popconfirm / popover / tooltip 各自独立实现 getDefaultDelay，star 导出下同名二义，
// 改为显式清单并以组件前缀别名补齐；给这三处新增导出时需同步维护清单。
// popconfirm / popover 还各自实现 canCloseOnEscape（语义相同：disabled 时阻止 Esc 关闭），
// 同名二义按同一方式别名处理；子路径导出（@lh-ui/share/core/popconfirm）保持原名
export {
  LH_POPCONFIRM_TYPE_DEFAULT,
  LH_POPCONFIRM_PLACEMENT_DEFAULT,
  getPopconfirmIconName,
  getPopconfirmClass,
  getDefaultDelay as getPopconfirmDefaultDelay,
  canCloseOnEscape as getPopconfirmCanCloseOnEscape,
  getPopconfirmTriggerAria,
  getPopconfirmPopperAria,
} from './popconfirm'
export * from './popconfirm/types'
export {
  LH_POPOVER_TRIGGERS,
  LH_POPOVER_PLACEMENT_DEFAULT,
  getPopoverClass,
  getPopoverWidthStyle,
  getDefaultDelay as getPopoverDefaultDelay,
  canCloseOnEscape,
  getPopoverTriggerAria,
  getPopoverPopperAria,
} from './popover'
export * from './popover/types'
export * from './progress'
export * from './pull-refresh'
export * from './radio'
export * from './rate'
export * from './result'
export * from './search'
export * from './segmented'
export * from './select'
export * from './signature'
export * from './skeleton'
export * from './slider'
export * from './space'
export * from './spinner'
export * from './steps'
export * from './statistic'
export * from './switch'
export * from './table'
export * from './tabs'
export * from './tag'
export * from './text'
export * from './time-picker'
export * from './timeline'
export * from './tooltip'
export * from './transfer'
export * from './tree'
export * from './upload'
export * from './virtual-list'
export * from './watermark'
export * from './qrcode'
export * from './barcode'
export * from './action-sheet'
export * from './tabbar'
export * from './notice-bar'

// star 聚合下的同名二义（同一绑定被两个模块再导出）会被 TS 静默丢弃，
// 造成 es/index.js 运行时有、es/index.d.ts 类型上没有的割裂；显式重导出恢复对齐。
// clampValue 是 vue2 等下游在用的兼容名，务必保留
export { clampValue } from './slider'
export { computeWindow, LH_VIRTUAL_OVERSCAN } from './shared/virtual'

// LhVirtualRange 在 shared/virtual（算法内核）与 virtual-list/types（组件层）
// 各有一份同构声明；显式指明聚合入口取 shared 内核那份，解除 star 二义。
// 两份字段完全一致（start/end/offsetY/totalHeight），下游只消费函数不直接引类型名
export { type LhVirtualRange } from './shared/virtual'
