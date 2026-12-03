import type {
  LhChartSeries,
  LhChartNormalizedSeries,
  LhChartType,
  LhLinearScale,
  LhChartTick,
  LhChartLayout,
  LhBarItem,
  LhBarGeometry,
  LhLinePoint,
  LhLineItem,
  LhLineGeometry,
  LhAreaItem,
  LhAreaGeometry,
  LhPieSlice,
  LhPieGeometry,
  LhChartClassNamesState,
} from './types'
import type { LhAriaAttrs } from '../shared/a11y'
import { clamp } from '../shared/sanitize'

/** 图表类型常量（供 UI 层做运行时校验） */
export const LH_CHART_TYPE_CONST: readonly LhChartType[] = ['bar', 'line', 'area', 'pie', 'donut']

/** donut 类型的默认内半径比例（pie 为 0） */
export const LH_CHART_DONUT_INNER_RATIO = 0.6

/** 调色板颜色数（--lh-chart-series-1 ~ 6 循环取用） */
export const LH_CHART_PALETTE_SIZE = 6

/**
 * 数值格式化：按 precision 位小数去尾，避免浮点噪声（如 0.1+0.2）
 *
 * @param precision 小数位上限（0-100，默认 2），非法值回退 2
 */
export function formatChartValue(value: number, precision = 2): string {
  if (!Number.isFinite(value)) return '0'
  const p = Number.isFinite(precision) ? Math.min(100, Math.max(0, Math.trunc(precision))) : 2
  const factor = Math.pow(10, p)
  const rounded = Math.round(value * factor) / factor
  return String(rounded)
}

/** 坐标数值格式化：路径字符串取 2 位小数，压缩 d 属性体积 */
function fmt(n: number): string {
  return (Math.round(n * 100) / 100).toString()
}

/**
 * Nice 步长取整（d3 nice() 同款算法）：原始步长按 1 / 2 / 5 × 10ⁿ 向上取整
 * 取 ECharts 刻度计算之长——刻度永远落在圆整值上，杜绝 37、53 这类难读刻度
 */
export function niceStep(rawStep: number): number {
  if (!Number.isFinite(rawStep) || rawStep <= 0) return 1
  const exponent = Math.floor(Math.log10(rawStep))
  const fraction = rawStep / Math.pow(10, exponent)
  let niceFraction: number
  if (fraction < 1.5) niceFraction = 1
  else if (fraction < 3) niceFraction = 2
  else if (fraction < 7) niceFraction = 5
  else niceFraction = 10
  return niceFraction * Math.pow(10, exponent)
}

/** nice 比例尺产出：圆整值域 + 对应刻度序列 */
export interface LhNiceScale {
  /** 圆整后的值域 [min, max] */
  domain: [number, number]
  /** 刻度值序列（domain[0] → domain[1]，步长一致） */
  ticks: number[]
}

/**
 * 由原始值域计算 nice 值域与刻度：先向外扩展 5% 防顶点贴边，再按 nice 步长取整
 *
 * @param rawMin 数据最小值
 * @param rawMax 数据最大值
 * @param tickCount 期望刻度数（实际数为近似值）
 * @param includeZero 是否强制包含 0 基线（柱状图必须包含，符合统计图规范）
 */
export function niceScale(
  rawMin: number,
  rawMax: number,
  tickCount = 4,
  includeZero = false,
): LhNiceScale {
  let min = Number.isFinite(rawMin) ? rawMin : 0
  let max = Number.isFinite(rawMax) ? rawMax : 1

  if (includeZero) {
    min = Math.min(min, 0)
    max = Math.max(max, 0)
  }

  if (min === max) {
    // 退化域：0 附近展开为 [0, 1]，非 0 值对称扩展
    const pad = min === 0 ? 1 : Math.abs(min) * 0.5
    min -= pad
    max += pad
  }

  // 数据边界直接 floor / ceil 到 nice 步长：刻度圆整且必包含数据，
  // 不做百分比外扩（否则正数域会被推出负刻度）
  const step = niceStep((max - min) / Math.max(1, tickCount))
  const domainMin = Math.floor(min / step) * step
  const domainMax = Math.ceil(max / step) * step

  const ticks: number[] = []
  const magnitude = Math.pow(10, Math.floor(Math.log10(step)))
  for (let v = domainMin; v <= domainMax + step * 0.5; v += step) {
    // 浮点累加修正：按步长量级取整
    ticks.push(Math.round(v / magnitude) * magnitude)
  }
  return { domain: [domainMin, domainMax], ticks }
}

/**
 * 线性比例尺（闭包，d3 scaleLinear 风格）
 *
 * @param domain 值域 [min, max]
 * @param range 映射目标 [start, end]（y 轴像素上传入 [bottom, top] 即倒序）
 */
export function createLinearScale(
  domain: [number, number],
  range: [number, number],
): LhLinearScale {
  const [d0, d1] = domain
  const [r0, r1] = range
  const span = d1 - d0 || 1
  return (value: number) => r0 + ((value - d0) / span) * (r1 - r0)
}

/** 从数据序列推导 nice 值域与刻度 */
export function getChartScale(
  values: number[],
  options: { tickCount?: number; includeZero?: boolean } = {},
): LhNiceScale {
  const { tickCount = 4, includeZero = false } = options
  let min = Infinity
  let max = -Infinity
  for (const v of values) {
    if (Number.isFinite(v)) {
      if (v < min) min = v
      if (v > max) max = v
    }
  }
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    return { domain: [0, 1], ticks: [0, 1] }
  }
  return niceScale(min, max, tickCount, includeZero)
}

/**
 * 系列归一化：过滤空系列，NaN → 0，数据长度按 labels 对齐（不足补 0、超长截断）
 *
 * 红线 #3 兜底：UI 层传入的运行时数据不受 default 收窄保护，纯函数统一清洗
 */
export function normalizeSeries(
  series: readonly LhChartSeries[],
  labelCount: number,
): LhChartNormalizedSeries[] {
  if (!Array.isArray(series) || labelCount <= 0) return []
  return series
    .map((s, index) => ({ s, index }))
    .filter(
      ({ s }) =>
        s != null && typeof s.name === 'string' && Array.isArray(s.data) && s.data.length > 0,
    )
    .map(({ s, index }) => ({
      name: s.name,
      color: typeof s.color === 'string' && s.color ? s.color : undefined,
      originIndex: index,
      data: s.data.slice(0, labelCount).map((v: number) => (Number.isFinite(v) ? v : 0)).concat(
        s.data.length < labelCount
          ? new Array<number>(labelCount - s.data.length).fill(0)
          : [],
      ),
    }))
}

/** 是否无可绘数据（UI 层据此切换空态占位） */
export function isChartEmpty(labels: readonly string[], series: readonly LhChartSeries[]): boolean {
  if (!Array.isArray(labels) || labels.length === 0) return true
  if (!Array.isArray(series) || series.length === 0) return true
  return series.every((s) => s == null || !Array.isArray(s.data) || s.data.length === 0)
}

/** 调色板取色：返回 --lh-chart-series-N 主题 token 字符串（超出 6 色循环） */
export function getChartPalette(index: number): string {
  const i = ((Math.trunc(index) % LH_CHART_PALETTE_SIZE) + LH_CHART_PALETTE_SIZE) %
    LH_CHART_PALETTE_SIZE
  return `var(--lh-chart-series-${i + 1})`
}

/** 解析系列颜色：自定义色优先，否则取调色板 */
export function resolveSeriesColor(
  series: LhChartNormalizedSeries,
  index: number,
): string {
  return typeof series.color === 'string' && series.color ? series.color : getChartPalette(index)
}

/**
 * 计算柱形几何（多系列分组并排，0 基线起算）
 *
 * @param labels 类目标签
 * @param series 归一化后的可视系列（图例隐藏后的子集）
 * @param layout 绘图区几何
 */
export function getBarGeometry(
  labels: readonly string[],
  series: readonly LhChartNormalizedSeries[],
  layout: LhChartLayout,
): LhBarGeometry {
  const { width, height, padding } = layout
  const plotWidth = width - padding.left - padding.right
  const plotHeight = height - padding.top - padding.bottom

  const values: number[] = []
  for (const s of series) values.push(...s.data)
  const { domain, ticks: tickValues } = getChartScale(values, {
    tickCount: 4,
    includeZero: true,
  })

  // y 轴：值大在上 —— domain min 映射到绘图区底部
  const scale = createLinearScale(domain, [padding.top + plotHeight, padding.top])
  const stepX = plotWidth / Math.max(1, labels.length)
  const zeroY = scale(0)

  const ticks: LhChartTick[] = tickValues.map((value) => ({ value, y: scale(value) }))

  // 组内带宽：类目步长的 60%，系列间均分，相邻柱留 2px 缝隙
  const bandWidth = stepX * 0.6
  const groupOffset = (stepX - bandWidth) / 2
  const slotWidth = series.length > 0 ? bandWidth / series.length : bandWidth
  const barGap = 2
  const barWidth = Math.max(1, slotWidth - barGap)

  const items: LhBarItem[] = []
  for (let i = 0; i < labels.length; i++) {
    for (let j = 0; j < series.length; j++) {
      const value = series[j].data[i] ?? 0
      const x = padding.left + i * stepX + groupOffset + j * slotWidth + barGap / 2
      // 正值从 0 基线向上生长，负值从 0 基线向下生长
      const y = value >= 0 ? scale(value) : zeroY
      const bottom = value >= 0 ? zeroY : scale(value)
      items.push({
        seriesIndex: j,
        labelIndex: i,
        seriesName: series[j].name,
        label: labels[i],
        value,
        x,
        y,
        width: barWidth,
        height: Math.max(0, bottom - y),
        color: resolveSeriesColor(series[j], series[j].originIndex ?? j),
        centerX: x + barWidth / 2,
      })
    }
  }

  return { items, scale, ticks, zeroY, stepX }
}

/**
 * 折线路径：直线段连接；pathLength 用于 stroke-dasharray 入场动画
 */
function polylinePath(points: readonly LhLinePoint[]): { path: string; pathLength: number } {
  if (points.length === 0) return { path: '', pathLength: 0 }
  let path = `M ${fmt(points[0].x)} ${fmt(points[0].y)}`
  let pathLength = 0
  for (let i = 1; i < points.length; i++) {
    path += ` L ${fmt(points[i].x)} ${fmt(points[i].y)}`
    pathLength += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)
  }
  return { path, pathLength }
}

/**
 * 平滑折线路径：单调三次贝塞尔（Fritsch–Carlson），防过冲
 * 取 ECharts smooth 之长、舍 Catmull-Rom 的越界缺陷
 */
function monotonePath(points: readonly LhLinePoint[]): { path: string; pathLength: number } {
  const n = points.length
  if (n < 3) return polylinePath(points)

  // 各段切线：相邻段斜率同号取均值，异号置 0（单调性保证）
  const dx: number[] = []
  const dy: number[] = []
  const m: number[] = new Array<number>(n).fill(0)
  for (let i = 0; i < n - 1; i++) {
    dx[i] = points[i + 1].x - points[i].x
    dy[i] = points[i + 1].y - points[i].y
  }
  m[0] = dx[0] !== 0 ? dy[0] / dx[0] : 0
  for (let i = 1; i < n - 1; i++) {
    if (dy[i - 1] * dy[i] <= 0 || dx[i - 1] + dx[i] === 0) {
      m[i] = 0
    } else {
      m[i] = (dy[i - 1] + dy[i]) / (dx[i - 1] + dx[i])
    }
  }
  m[n - 1] = dx[n - 2] !== 0 ? dy[n - 2] / dx[n - 2] : 0

  let path = `M ${fmt(points[0].x)} ${fmt(points[0].y)}`
  // 平滑路径长度用控制点折线近似（动画目视长度即可，无需精确弧长）
  let pathLength = 0
  for (let i = 0; i < n - 1; i++) {
    const seg = dx[i] / 3
    const c1x = points[i].x + seg
    const c1y = points[i].y + m[i] * seg
    const c2x = points[i + 1].x - seg
    const c2y = points[i + 1].y - m[i + 1] * seg
    path +=
      ` C ${fmt(c1x)} ${fmt(c1y)}, ${fmt(c2x)} ${fmt(c2y)}, ` +
      `${fmt(points[i + 1].x)} ${fmt(points[i + 1].y)}`
    pathLength += Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y)
  }
  return { path, pathLength }
}

/**
 * 计算折线几何（每个系列一条线，类目居中取点）
 *
 * @param smooth 是否平滑（单调三次贝塞尔）
 */
export function getLineGeometry(
  labels: readonly string[],
  series: readonly LhChartNormalizedSeries[],
  layout: LhChartLayout,
  options: { smooth?: boolean } = {},
): LhLineGeometry {
  const { smooth = false } = options
  return buildLineGeometry(labels, series, layout, { smooth, includeZero: false })
}

/**
 * 笛卡尔折线几何内部构建（line / area 共用）
 *
 * @param includeZero 是否强制 y 域包含 0 基线（面积图必须包含，否则闭合区域越出绘图区）
 */
function buildLineGeometry(
  labels: readonly string[],
  series: readonly LhChartNormalizedSeries[],
  layout: LhChartLayout,
  options: { smooth: boolean; includeZero: boolean },
): LhLineGeometry {
  const { width, height, padding } = layout
  const { smooth, includeZero } = options
  const plotWidth = width - padding.left - padding.right
  const plotHeight = height - padding.top - padding.bottom

  const values: number[] = []
  for (const s of series) values.push(...s.data)
  const { domain, ticks: tickValues } = getChartScale(values, {
    tickCount: 4,
    includeZero,
  })

  const scale = createLinearScale(domain, [padding.top + plotHeight, padding.top])
  const stepX = plotWidth / Math.max(1, labels.length)
  const zeroY = scale(0)

  const ticks: LhChartTick[] = tickValues.map((value) => ({ value, y: scale(value) }))

  const items: LhLineItem[] = series.map((s, j) => {
    const points: LhLinePoint[] = s.data.map((value, i) => ({
      x: padding.left + i * stepX + stepX / 2,
      y: scale(value),
      value,
      label: labels[i] ?? '',
      seriesIndex: j,
      labelIndex: i,
    }))
    const { path, pathLength } = smooth ? monotonePath(points) : polylinePath(points)
    return {
      seriesIndex: j,
      seriesName: s.name,
      color: resolveSeriesColor(s, s.originIndex ?? j),
      points,
      path,
      pathLength,
    }
  })

  return { items, scale, ticks, zeroY, stepX }
}

/**
 * 堆叠柱形几何：每类目单柱，系列自 0 基线逐层累加
 *
 * 负值按 0 计入堆叠（堆叠图不承载正负混排语义，需正负对比请用分组柱图）
 */
export function getStackedBarGeometry(
  labels: readonly string[],
  series: readonly LhChartNormalizedSeries[],
  layout: LhChartLayout,
): LhBarGeometry {
  const { width, height, padding } = layout
  const plotWidth = width - padding.left - padding.right
  const plotHeight = height - padding.top - padding.bottom

  // cum[j][i]：前 j + 1 层在类目 i 的累积值
  const cum: number[][] = []
  for (let j = 0; j < series.length; j++) {
    const layer: number[] = []
    for (let i = 0; i < labels.length; i++) {
      const value = Math.max(0, series[j].data[i] ?? 0)
      layer.push((j === 0 ? 0 : cum[j - 1][i]) + value)
    }
    cum.push(layer)
  }

  const values: number[] = cum.length > 0 ? cum[cum.length - 1] : [0]
  const { domain, ticks: tickValues } = getChartScale(values, {
    tickCount: 4,
    includeZero: true,
  })

  const scale = createLinearScale(domain, [padding.top + plotHeight, padding.top])
  const stepX = plotWidth / Math.max(1, labels.length)
  const zeroY = scale(0)
  const ticks: LhChartTick[] = tickValues.map((value) => ({ value, y: scale(value) }))

  // 堆叠单柱：类目带宽的 60%，居中
  const barWidth = Math.max(1, stepX * 0.6)

  const items: LhBarItem[] = []
  for (let i = 0; i < labels.length; i++) {
    for (let j = 0; j < series.length; j++) {
      const top = cum[j][i]
      const base = j === 0 ? 0 : cum[j - 1][i]
      const x = padding.left + i * stepX + (stepX - barWidth) / 2
      items.push({
        seriesIndex: j,
        labelIndex: i,
        seriesName: series[j].name,
        label: labels[i],
        value: series[j].data[i] ?? 0,
        x,
        y: scale(top),
        width: barWidth,
        height: Math.max(0, scale(base) - scale(top)),
        color: resolveSeriesColor(series[j], series[j].originIndex ?? j),
        centerX: x + barWidth / 2,
      })
    }
  }

  return { items, scale, ticks, zeroY, stepX }
}

/**
 * 面积图几何：折线向 0 基线垂落闭合
 *
 * @param smooth 是否平滑（与折线同算法）
 */
export function getAreaGeometry(
  labels: readonly string[],
  series: readonly LhChartNormalizedSeries[],
  layout: LhChartLayout,
  options: { smooth?: boolean } = {},
): LhAreaGeometry {
  const { smooth = false } = options
  const base = buildLineGeometry(labels, series, layout, { smooth, includeZero: true })

  const items: LhAreaItem[] = base.items.map((line) => {
    const first = line.points[0]
    const last = line.points[line.points.length - 1]
    // 折线 → 末点垂落到 0 基线 → 基线平移回首点 → 闭合
    const areaPath =
      line.points.length > 0
        ? `${line.path} L ${fmt(last.x)} ${fmt(base.zeroY)} L ${fmt(first.x)} ${fmt(base.zeroY)} Z`
        : ''
    return { ...line, areaPath }
  })

  return { ...base, items }
}

/**
 * 堆叠面积几何：第 j 层的顶线为前 j + 1 层累积值，底线为前 j 层累积值（首层底线为 0 基线）
 *
 * 平滑仅作用于各层顶线（单调贝塞尔），底线为顶线的逐层平移自然顺滑；
 * 与堆叠柱图同约定：负值按 0 计入
 */
export function getStackedAreaGeometry(
  labels: readonly string[],
  series: readonly LhChartNormalizedSeries[],
  layout: LhChartLayout,
  options: { smooth?: boolean } = {},
): LhAreaGeometry {
  const { width, height, padding } = layout
  const { smooth = false } = options
  const plotWidth = width - padding.left - padding.right
  const plotHeight = height - padding.top - padding.bottom

  // cum[j][i]：前 j + 1 层在类目 i 的累积值
  const cum: number[][] = []
  for (let j = 0; j < series.length; j++) {
    const layer: number[] = []
    for (let i = 0; i < labels.length; i++) {
      const value = Math.max(0, series[j].data[i] ?? 0)
      layer.push((j === 0 ? 0 : cum[j - 1][i]) + value)
    }
    cum.push(layer)
  }

  const totals = cum.length > 0 ? cum[cum.length - 1] : [0]
  const { domain, ticks: tickValues } = getChartScale(totals, {
    tickCount: 4,
    includeZero: true,
  })

  const scale = createLinearScale(domain, [padding.top + plotHeight, padding.top])
  const stepX = plotWidth / Math.max(1, labels.length)
  const zeroY = scale(0)
  const ticks: LhChartTick[] = tickValues.map((value) => ({ value, y: scale(value) }))

  const items: LhAreaItem[] = series.map((s, j) => {
    const points: LhLinePoint[] = s.data.map((value, i) => ({
      x: padding.left + i * stepX + stepX / 2,
      y: scale(cum[j][i]),
      value,
      label: labels[i] ?? '',
      seriesIndex: j,
      labelIndex: i,
    }))
    const { path, pathLength } = smooth ? monotonePath(points) : polylinePath(points)

    // 底线：前层累积线（首层为 0 基线）；顶线正序 + 底线倒序闭合成带
    const bottomYs = points.map((_, i) => (j === 0 ? zeroY : scale(cum[j - 1][i])))
    let areaPath = path
    for (let i = bottomYs.length - 1; i >= 0; i--) {
      areaPath += ` L ${fmt(points[i].x)} ${fmt(bottomYs[i])}`
    }
    areaPath += ' Z'

    return {
      seriesIndex: j,
      seriesName: s.name,
      color: resolveSeriesColor(s, s.originIndex ?? j),
      points,
      path,
      pathLength,
      areaPath,
    }
  })

  return { items, scale, ticks, zeroY, stepX }
}

/** 圆环扇区 path：外弧顺时针 + 内弧逆时针，nonzero 填充自然成环 */
function arcPath(
  cx: number,
  cy: number,
  radius: number,
  innerRadius: number,
  a0: number,
  a1: number,
): string {
  const r = fmt(radius)
  const x0 = cx + radius * Math.cos(a0)
  const y0 = cy + radius * Math.sin(a0)
  const x1 = cx + radius * Math.cos(a1)
  const y1 = cy + radius * Math.sin(a1)
  const largeArc = a1 - a0 > Math.PI ? 1 : 0

  // 整圆（单扇区 100%）：两段半弧拼接，避免 A 指令起终点重合画出空路径
  if (a1 - a0 >= Math.PI * 2 - 1e-6) {
    const right = `${fmt(cx + radius)} ${fmt(cy)}`
    const left = `${fmt(cx - radius)} ${fmt(cy)}`
    if (innerRadius <= 0) {
      return `M ${left} A ${r} ${r} 0 1 1 ${right} A ${r} ${r} 0 1 1 ${left} Z`
    }
    const ir = fmt(innerRadius)
    const iright = `${fmt(cx + innerRadius)} ${fmt(cy)}`
    const ileft = `${fmt(cx - innerRadius)} ${fmt(cy)}`
    return (
      `M ${left} A ${r} ${r} 0 1 1 ${right} A ${r} ${r} 0 1 1 ${left} Z ` +
      `M ${ileft} A ${ir} ${ir} 0 1 0 ${iright} A ${ir} ${ir} 0 1 0 ${ileft} Z`
    )
  }

  if (innerRadius <= 0) {
    return `M ${fmt(cx)} ${fmt(cy)} L ${fmt(x0)} ${fmt(y0)} A ${r} ${r} 0 ${largeArc} 1 ${fmt(x1)} ${fmt(y1)} Z`
  }
  const ix0 = cx + innerRadius * Math.cos(a0)
  const iy0 = cy + innerRadius * Math.sin(a0)
  const ix1 = cx + innerRadius * Math.cos(a1)
  const iy1 = cy + innerRadius * Math.sin(a1)
  const ir = fmt(innerRadius)
  return (
    `M ${fmt(x0)} ${fmt(y0)} A ${r} ${r} 0 ${largeArc} 1 ${fmt(x1)} ${fmt(y1)} ` +
    `L ${fmt(ix1)} ${fmt(iy1)} A ${ir} ${ir} 0 ${largeArc} 0 ${fmt(ix0)} ${fmt(iy0)} Z`
  )
}

/**
 * 计算扇区几何（pie / donut 复用，取首个可视系列的数据）
 *
 * @param labels 扇区标签
 * @param series 归一化后的可视系列（取首个）
 * @param layout 绘图区几何
 * @param options.innerRadius 内半径比例（0 为实心饼，0.6 为环）
 */
export function getPieGeometry(
  labels: readonly string[],
  series: readonly LhChartNormalizedSeries[],
  layout: LhChartLayout,
  options: { innerRadius?: number } = {},
): LhPieGeometry {
  const { width, height, padding } = layout
  // innerRadius 参数为内半径比例（0 实心 / 0.6 常见环图），几何体字段存像素值
  const innerRatio = clamp(options.innerRadius ?? 0, 0, 0.99)

  const centerX = width / 2
  const centerY = height / 2
  const radius = Math.max(
    1,
    Math.min(width - padding.left - padding.right, height - padding.top - padding.bottom) / 2,
  )
  const innerRadius = radius * innerRatio

  const first = series[0]
  if (!first) {
    return { items: [], centerX, centerY, radius, innerRadius }
  }
  const data = first.data
  const total = data.reduce((sum, v) => sum + Math.abs(v), 0)

  const items: LhPieSlice[] = []
  if (total <= 0) {
    return { items, centerX, centerY, radius, innerRadius }
  }

  let angle = -Math.PI / 2 // 12 点方向起笔
  for (let i = 0; i < data.length && i < labels.length; i++) {
    const value = data[i] ?? 0
    const ratio = Math.abs(value) / total
    const startAngle = angle
    const endAngle = angle + ratio * Math.PI * 2
    const midAngle = (startAngle + endAngle) / 2

    items.push({
      index: i,
      label: labels[i] ?? '',
      value,
      ratio,
      startAngle,
      endAngle,
      color: resolveSeriesColor(first, i),
      path: arcPath(centerX, centerY, radius, innerRadius, startAngle, endAngle),
      // 提示层定位：中点角度、半径 60% 处
      centerX: centerX + Math.cos(midAngle) * radius * 0.6,
      centerY: centerY + Math.sin(midAngle) * radius * 0.6,
    })
    angle = endAngle
  }

  return { items, centerX, centerY, radius, innerRadius }
}

/** 生成 Chart 的 class 列表 */
export function getChartClassNames(state: LhChartClassNamesState): string[] {
  const classes = ['lh-chart', `lh-chart--${state.type}`]
  if (state.animated) classes.push('lh-chart--animated')
  if (state.empty) classes.push('lh-chart--empty')
  return classes
}

/**
 * 柱状图触摸命中检测：点落在柱体矩形内即命中
 *
 * 倒序遍历——后绘制的柱视觉在上层，同位置优先命中顶层
 */
export function hitTestBar(geom: LhBarGeometry, x: number, y: number): LhBarItem | null {
  for (let i = geom.items.length - 1; i >= 0; i--) {
    const item = geom.items[i]
    if (x >= item.x && x <= item.x + item.width && y >= item.y && y <= item.y + item.height) {
      return item
    }
  }
  return null
}

/**
 * 折线图触摸命中检测：横轴落在类目半步长内（最小 16px 防稀疏点误触），
 * 取距离触摸点最近的数据点（跨系列比较）
 */
export function hitTestLine(geom: LhLineGeometry, x: number, y: number): LhLinePoint | null {
  const threshold = Math.max(geom.stepX / 2, 16)
  let best: LhLinePoint | null = null
  let bestDist = Infinity
  for (const item of geom.items) {
    for (const point of item.points) {
      const dx = Math.abs(point.x - x)
      if (dx > threshold) continue
      const dist = Math.hypot(dx, point.y - y)
      if (dist < bestDist) {
        bestDist = dist
        best = point
      }
    }
  }
  return best
}

/**
 * 饼图（环图）触摸命中检测：极坐标落在外圆内、内圆外（环图镂空），
 * 角度命中扇区区间（12 点方向起算、顺时针）
 */
export function hitTestPie(geom: LhPieGeometry, x: number, y: number): LhPieSlice | null {
  const dx = x - geom.centerX
  const dy = y - geom.centerY
  const dist = Math.hypot(dx, dy)
  if (dist > geom.radius + 1) return null
  if (geom.innerRadius > 0 && dist < geom.innerRadius - 1) return null

  // 归一到 [-π/2, 3π/2)：与扇区起算基准（12 点方向）对齐
  let angle = Math.atan2(dy, dx)
  while (angle < -Math.PI / 2) angle += Math.PI * 2
  while (angle >= Math.PI * 1.5) angle -= Math.PI * 2

  for (const slice of geom.items) {
    if (angle >= slice.startAngle && angle < slice.endAngle) return slice
  }
  return null
}

/** 图表无障碍属性包：role="img" + 可达名称 */
export function getChartAria(options: { label?: string }): LhAriaAttrs {
  const attrs: LhAriaAttrs = { role: 'img' }
  if (options.label) attrs['aria-label'] = options.label
  return attrs
}
