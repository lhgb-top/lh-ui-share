/**
 * Chart 组件契约类型（框架无关）
 */

/**
 * 图表类型：柱状图 / 折线图 / 面积图 / 饼图 / 环图
 *
 * donut 为「内半径默认 0.6」的 pie，几何计算同走 getPieGeometry，
 * 由渲染层按类型决定 innerRadius 默认值
 */
export type LhChartType = 'bar' | 'line' | 'area' | 'pie' | 'donut'

/** 图表系列（用户输入形态） */
export interface LhChartSeries {
  /** 系列名称（图例与提示文案） */
  name: string
  /** 数据值（长度应与 labels 一致；pie 取首个可视系列） */
  data: number[]
  /** 自定义颜色（覆盖默认调色板，可传任意 CSS 颜色值） */
  color?: string
}

/** 归一化后的系列（数据已清洗：NaN → 0，长度与 labels 对齐） */
export interface LhChartNormalizedSeries {
  name: string
  data: number[]
  color?: string
  /** 原始系列索引：图例隐藏后几何重算时保持调色板位置稳定 */
  originIndex?: number
}

/** 线性比例尺（闭包，d3 风格） */
export type LhLinearScale = (value: number) => number

/** y 轴刻度（bar / line 共用） */
export interface LhChartTick {
  /** 刻度原始值 */
  value: number
  /** 刻度对应的 y 像素坐标 */
  y: number
}

/** 绘图区几何参数 */
export interface LhChartLayout {
  /** 逻辑画布宽 */
  width: number
  /** 逻辑画布高 */
  height: number
  /** 绘图区内边距（坐标轴/标签的留白） */
  padding: { top: number; right: number; bottom: number; left: number }
}

/** 柱形几何体（一个柱 = 一个可悬浮/断言的图形元素） */
export interface LhBarItem {
  seriesIndex: number
  labelIndex: number
  seriesName: string
  label: string
  value: number
  x: number
  y: number
  width: number
  height: number
  /** 填充色（CSS 颜色值或 var(--lh-chart-series-N) token 字符串） */
  color: string
  /** 柱中心的 x 坐标（提示层定位用） */
  centerX: number
}

/** 折线数据点 */
export interface LhLinePoint {
  x: number
  y: number
  value: number
  label: string
  seriesIndex: number
  labelIndex: number
}

/** 折线几何体（一个系列一条线） */
export interface LhLineItem {
  seriesIndex: number
  seriesName: string
  color: string
  points: LhLinePoint[]
  /** SVG path d 字符串 */
  path: string
  /** 路径像素长度（stroke-dasharray 入场动画用） */
  pathLength: number
}

/** 扇区几何体（pie / donut 共用） */
export interface LhPieSlice {
  index: number
  label: string
  value: number
  /** 占总和的比例（0-1） */
  ratio: number
  /** 起始角度（弧度，12 点方向为 0） */
  startAngle: number
  /** 结束角度（弧度） */
  endAngle: number
  color: string
  /** SVG path d 字符串 */
  path: string
  /** 扇区中点坐标（提示层定位用） */
  centerX: number
  centerY: number
}

/** 笛卡尔坐标系（bar / line）几何产出 */
export interface LhCartesianGeometry {
  /** 比例尺（UI 层换算提示层位置时可复用） */
  scale: LhLinearScale
  /** y 轴刻度（含 0 基线所在的刻度） */
  ticks: LhChartTick[]
  /** 0 值对应的 y 像素坐标（负数域时 0 基线穿过绘图区中部） */
  zeroY: number
  /** x 轴每个类目的步长（像素） */
  stepX: number
}

/** bar 几何产出 */
export interface LhBarGeometry extends LhCartesianGeometry {
  items: LhBarItem[]
}

/** line 几何产出 */
export interface LhLineGeometry extends LhCartesianGeometry {
  items: LhLineItem[]
}

/** 面积图系列几何体（折线 + 0 基线闭合填充） */
export interface LhAreaItem extends LhLineItem {
  /** 面积闭合路径（折线 + 延伸至 0 基线） */
  areaPath: string
}

/** area 几何产出（y 域强制包含 0 基线） */
export interface LhAreaGeometry extends LhCartesianGeometry {
  items: LhAreaItem[]
}

/** pie 几何产出 */
export interface LhPieGeometry {
  items: LhPieSlice[]
  /** 圆心 x */
  centerX: number
  /** 圆心 y */
  centerY: number
  /** 半径 */
  radius: number
  /** 内半径（0 为实心饼；大于 0 为环，命中检测镂空用） */
  innerRadius: number
}

/**
 * 图表数据（各端组件 data 属性的契约形态）
 *
 * pie 形态下扇区取**首个可视系列**的 data，labels 即扇区标签（单系列占比图）。
 */
export interface LhChartData {
  /** 类目标签；缺失时由 UI 层按索引兜底（1/2/3…） */
  labels?: string[]
  /** 数据序列；空序列经 isChartEmpty 判定为空数据态 */
  series: LhChartSeries[]
}

/** 类名构建参数 */
export interface LhChartClassNamesState {
  type: LhChartType
  /** 是否启用入场动画 */
  animated: boolean
  /** 无数据（渲染空态占位） */
  empty: boolean
}
