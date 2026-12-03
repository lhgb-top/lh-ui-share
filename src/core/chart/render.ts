/**
 * 统计图渲染引擎（框架无关，纯 SVG）
 *
 * ECharts 式命令式 API：createChart(container, options) 返回实例，
 * 各端 UI 库做薄封装——props → setOption、卸载 → destroy、事件转发为 emits。
 *
 * 设计要点：
 * - createElementNS 原生构建 SVG，零框架依赖、零三方依赖
 * - 自适应：ResizeObserver + rAF 合并，仅宽度变化才重绘
 *   （容器从隐藏到可见自动适配，v-show / 标签页切换免手动 resize）
 * - 主题：序列色以 var(--lh-chart-series-N) 字符串内联到元素 style，
 *   明暗主题与组件级 themeVars 覆盖经 CSS 变量层叠自动生效，引擎不读样式
 * - 入场动画：仅首次渲染挂 --animated，数据更新不重播（纯 CSS 关键帧）
 * - 无障碍：role="img" + 可达名称 + 视觉隐藏的原始数据表
 * - SSR 安全：无 document 时降级为 no-op 实例，不抛错
 *
 * 文案不引入 locales（10 语言包源码约 92KB，全引入违背轻量目标）；
 * emptyText / ariaLabel 由 UI 层从各自 locale 体系传入并响应式更新。
 */

import type {
  LhChartType,
  LhChartData,
  LhChartLayout,
  LhChartNormalizedSeries,
  LhLineItem,
} from './types'
import {
  LH_CHART_DONUT_INNER_RATIO,
  formatChartValue,
  getAreaGeometry,
  getBarGeometry,
  getChartClassNames,
  getLineGeometry,
  getPieGeometry,
  getStackedAreaGeometry,
  getStackedBarGeometry,
  isChartEmpty,
  normalizeSeries,
} from './logic'

const SVG_NS = 'http://www.w3.org/2000/svg'

export interface LhChartOptions {
  /** 图表类型，默认 'line' */
  type?: LhChartType
  /** 画布高度 px，默认 320 */
  height?: number
  /** 折线 / 面积平滑（单调三次贝塞尔，防过冲） */
  smooth?: boolean
  /** 堆叠（仅 bar / area 生效） */
  stack?: boolean
  /** 柱圆角（仅 bar 生效） */
  round?: boolean
  /** 图例（可点击显隐系列），默认 true */
  legend?: boolean
  /** 悬浮提示层，默认 true */
  tooltip?: boolean
  /** 网格线与坐标轴标签，默认 true */
  grid?: boolean
  /** 入场动画（仅首次渲染），默认 true */
  animated?: boolean
  /** 数值小数位上限，默认 2 */
  precision?: number
  /** 饼图内半径比例（0-0.95；donut 默认 0.6，pie 默认 0） */
  innerRadius?: number
  /** 无障碍可达名称（缺省时由数据兜底） */
  ariaLabel?: string
  /** 空态文案，默认「暂无数据」 */
  emptyText?: string
  /** 加载遮罩 */
  loading?: boolean
  /** 加载遮罩文案，默认「加载中」 */
  loadingText?: string
}

/** 引擎解析后的配置（options 浅合并入默认值） */
interface LhChartResolvedOptions extends Required<Omit<LhChartOptions, 'ariaLabel'>> {
  ariaLabel: string | undefined
}

/** 图例显隐状态（legend-change 事件载荷） */
export interface LhChartLegendItem {
  name: string
  hidden: boolean
}

export interface LhChartLegendChangeEvent {
  legend: LhChartLegendItem[]
}

export type LhChartEvent = 'legend-change'

export type LhChartHandler = (payload: LhChartLegendChangeEvent) => void

export interface LhChartInstance {
  /** 更新数据与配置（浅合并到既有 options） */
  setOption(data: LhChartData, options?: Partial<LhChartOptions>): void
  /** 手动触发重绘 */
  resize(): void
  /** 销毁实例：断开观测、移除 DOM、清引用 */
  destroy(): void
  /** 订阅事件，返回取消订阅函数 */
  on(event: LhChartEvent, handler: LhChartHandler): () => void
}

const DEFAULT_OPTIONS: LhChartResolvedOptions = {
  type: 'line',
  height: 320,
  smooth: false,
  stack: false,
  round: false,
  legend: true,
  tooltip: true,
  grid: true,
  animated: true,
  precision: 2,
  innerRadius: 0,
  ariaLabel: undefined,
  emptyText: '暂无数据',
  loading: false,
  loadingText: '加载中',
}

/** 容器无宽度（隐藏 / SSR）时的回退画布宽 */
const FALLBACK_WIDTH = 300

/** 笛卡尔图内边距：左留 y 轴标签、下留类目标签 */
const PADDING = { top: 12, right: 16, bottom: 28, left: 40 }

/** 提示层行数据（饼图附占比百分比） */
interface LhTooltipRow {
  name: string
  value: number
  color: string
  percent?: number
}

function resolveOptions(options: LhChartOptions): LhChartResolvedOptions {
  return { ...DEFAULT_OPTIONS, ...options }
}

/** 创建 SVG 元素的 shortcut */
function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs?: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag)
  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value))
  }
  return node
}

/** 创建 HTML 元素的 shortcut */
function htmlEl<T extends HTMLElement = HTMLElement>(tag: string, className?: string): T {
  const node = document.createElement(tag) as T
  if (className) node.className = className
  return node
}

function applyStyle(node: SVGElement | HTMLElement, style: Record<string, string>): void {
  for (const [key, value] of Object.entries(style)) {
    ;(node.style as unknown as Record<string, string>)[key] = value
  }
}

function isPieType(type: LhChartType): boolean {
  return type === 'pie' || type === 'donut'
}

/**
 * 创建统计图实例
 *
 * @param container 宿主元素（引擎在其内部构建并完全管理 .lh-chart 根节点）
 * @param options 配置（可由 setOption 增量更新）
 */
export function createChart(
  container: HTMLElement,
  options: LhChartOptions = {},
): LhChartInstance {
  // SSR / 无 DOM 环境降级：返回 no-op 实例，不破坏调用方
  if (typeof document === 'undefined') {
    return {
      setOption: () => {},
      resize: () => {},
      destroy: () => {},
      on: () => () => {},
    }
  }

  let opts = resolveOptions(options)
  let chartData: LhChartData | null = null
  let rendered = false

  const root = htmlEl('div')
  container.appendChild(root)

  const listeners = new Map<LhChartEvent, Set<LhChartHandler>>([['legend-change', new Set()]])

  // 图例隐藏集合：笛卡尔类按系列 originIndex，饼图按数据索引
  const hiddenSeries = new Set<number>()
  const hiddenSlices = new Set<number>()

  let svg: SVGSVGElement | null = null
  let canvas: HTMLDivElement | null = null
  let tooltipEl: HTMLDivElement | null = null

  // 自适应：rAF 合并 + 仅宽度变化重绘
  let resizeFrame = 0
  let lastWidth = -1
  const supportRO = typeof ResizeObserver !== 'undefined'
  const resizeObserver = supportRO
    ? new ResizeObserver(() => {
        if (resizeFrame) return
        resizeFrame = window.requestAnimationFrame(() => {
          resizeFrame = 0
          const width = container.clientWidth
          if (width > 0 && width !== lastWidth) render()
        })
      })
    : null
  if (resizeObserver) resizeObserver.observe(container)

  function on(event: LhChartEvent, handler: LhChartHandler): () => void {
    const set = listeners.get(event)
    if (!set) return () => {}
    set.add(handler)
    return () => set.delete(handler)
  }

  function emitLegendChange(): void {
    const series = chartData?.series ?? []
    const labels = chartData?.labels ?? []
    const legend: LhChartLegendItem[] = isPieType(opts.type)
      ? labels.map((name, i) => ({ name: name ?? String(i + 1), hidden: hiddenSlices.has(i) }))
      : series.map((s, i) => ({ name: s.name || `系列${i + 1}`, hidden: hiddenSeries.has(i) }))
    for (const handler of listeners.get('legend-change') ?? []) handler({ legend })
  }

  /** 清空根节点内容（保留 root 本身，类名由下一次 render 重设） */
  function clearRoot(): void {
    while (root.firstChild) root.removeChild(root.firstChild)
    svg = null
    canvas = null
    tooltipEl = null
  }

  function getLayout(): LhChartLayout {
    const width = container.clientWidth > 0 ? container.clientWidth : FALLBACK_WIDTH
    return { width, height: opts.height, padding: PADDING }
  }

  /** 可达名称：缺省时由图表类型 + 系列名兜底 */
  function resolveAriaLabel(): string {
    if (opts.ariaLabel) return opts.ariaLabel
    const names = (chartData?.series ?? []).map((s) => s.name).filter(Boolean)
    const typeText = isPieType(opts.type) ? '占比图' : '统计图'
    return names.length > 0 ? `${names.join('、')}${typeText}` : typeText
  }

  /** 数据 → 可视系列（滤除图例隐藏项；originIndex 保持调色板位置稳定） */
  function visibleSeries(): LhChartNormalizedSeries[] {
    const labelCount = Math.max(1, (chartData?.labels ?? []).length)
    const normalized = normalizeSeries(chartData?.series ?? [], labelCount)
    return normalized.filter((s) => !hiddenSeries.has(s.originIndex ?? -1))
  }

  /** 饼图：未被图例隐藏且非 0 的扇区数 */
  function visibleSlicesCount(): number {
    const items = chartData?.series?.[0]?.data ?? []
    const labels = chartData?.labels ?? []
    let count = 0
    for (let i = 0; i < items.length && i < labels.length; i++) {
      if (!hiddenSlices.has(i) && items[i] !== 0) count++
    }
    return count
  }

  function isEmptyState(): boolean {
    if (!chartData) return true
    const labels = chartData.labels ?? []
    if (isChartEmpty(labels, chartData.series)) return true
    if (!isPieType(opts.type)) return visibleSeries().length === 0
    return visibleSlicesCount() === 0
  }

  /** 根节点无障碍属性 + 类名（含入场动画 / 空态 / 圆角柱修饰） */
  function applyRootAttrs(empty: boolean): void {
    const classes = getChartClassNames({
      type: opts.type,
      animated: !rendered && opts.animated,
      empty,
    })
    if (opts.round) classes.push('lh-chart--round')
    root.className = classes.join(' ')
    root.setAttribute('role', 'img')
    root.setAttribute('aria-label', resolveAriaLabel())
    rendered = true
  }

  /** 视觉隐藏的原始数据表（屏读器读数用） */
  function buildSrTable(): HTMLTableElement {
    const table = htmlEl('table', 'lh-chart__sr-table') as HTMLTableElement
    const caption = htmlEl('caption')
    caption.textContent = resolveAriaLabel()
    table.appendChild(caption)

    const labels = chartData?.labels ?? []
    const series = chartData?.series ?? []
    const pie = isPieType(opts.type)
    const pieData = pie ? series[0]?.data ?? [] : []

    const headRow = htmlEl('tr')
    const thHead = htmlEl('th')
    thHead.textContent = '类目'
    headRow.appendChild(thHead)
    if (pie) {
      const thValue = htmlEl('th')
      thValue.textContent = series[0]?.name ?? '数值'
      headRow.appendChild(thValue)
    } else {
      for (const s of series) {
        const th = htmlEl('th')
        th.textContent = s.name
        headRow.appendChild(th)
      }
    }
    table.appendChild(headRow)

    for (let i = 0; i < labels.length; i++) {
      const row = htmlEl('tr')
      const th = htmlEl('th')
      th.textContent = labels[i] ?? String(i + 1)
      row.appendChild(th)
      if (pie) {
        const td = htmlEl('td')
        td.textContent = formatChartValue(pieData[i] ?? 0, opts.precision)
        row.appendChild(td)
      } else {
        for (const s of series) {
          const td = htmlEl('td')
          td.textContent = formatChartValue(s.data[i] ?? 0, opts.precision)
          row.appendChild(td)
        }
      }
      table.appendChild(row)
    }
    return table
  }

  /** 图例（笛卡尔类按系列、饼图按扇区；点击切换显隐并重绘） */
  function buildLegend(): HTMLDivElement | null {
    if (!opts.legend) return null
    const labels = chartData?.labels ?? []
    const series = chartData?.series ?? []
    const pie = isPieType(opts.type)

    const legend = htmlEl<HTMLDivElement>('div', 'lh-chart__legend')

    if (pie) {
      for (let i = 0; i < labels.length; i++) {
        legend.appendChild(
          buildLegendItem(
            labels[i] ?? String(i + 1),
            `var(--lh-chart-series-${(i % 6) + 1})`,
            () => {
              if (hiddenSlices.has(i)) hiddenSlices.delete(i)
              else hiddenSlices.add(i)
              render()
              emitLegendChange()
            },
            hiddenSlices.has(i),
          ),
        )
      }
    } else {
      for (let i = 0; i < series.length; i++) {
        const color = series[i].color ?? `var(--lh-chart-series-${(i % 6) + 1})`
        legend.appendChild(
          buildLegendItem(series[i].name || `系列${i + 1}`, color, () => {
            if (hiddenSeries.has(i)) hiddenSeries.delete(i)
            else hiddenSeries.add(i)
            render()
            emitLegendChange()
          }, hiddenSeries.has(i)),
        )
      }
    }

    return legend
  }

  function buildLegendItem(
    name: string,
    color: string,
    onClick: () => void,
    hidden: boolean,
  ): HTMLButtonElement {
    const item = htmlEl('button', 'lh-chart__legend-item') as HTMLButtonElement
    item.type = 'button'
    item.setAttribute('aria-pressed', String(!hidden))
    if (hidden) item.classList.add('lh-chart__legend-item--hidden')
    const dot = htmlEl('span', 'lh-chart__legend-dot')
    applyStyle(dot, { backgroundColor: color })
    const text = htmlEl('span')
    text.textContent = name
    item.append(dot, text)
    item.addEventListener('click', onClick)
    return item
  }

  /** 笛卡尔类绘制：网格线 + 轴标签 + 数据形状 + 提示层 */
  function renderCartesian(
    series: LhChartNormalizedSeries[],
    labels: string[],
    layout: LhChartLayout,
  ): void {
    const isBar = opts.type === 'bar'
    const isArea = opts.type === 'area'

    const bar = isBar
      ? opts.stack
        ? getStackedBarGeometry(labels, series, layout)
        : getBarGeometry(labels, series, layout)
      : null
    // LhAreaItem extends LhLineItem：面积图几何按线统一处理，areaPath 按需判断
    const lineGeom = isBar
      ? null
      : isArea
        ? opts.stack
          ? getStackedAreaGeometry(labels, series, layout, { smooth: opts.smooth })
          : getAreaGeometry(labels, series, layout, { smooth: opts.smooth })
        : getLineGeometry(labels, series, layout, { smooth: opts.smooth })
    const line: LhLineItem[] | null = lineGeom ? (lineGeom.items as LhLineItem[]) : null

    // 网格 / 轴取笛卡尔几何的 ticks：bar 优先，line / area 从各自几何取
    const { ticks, stepX } = bar ?? lineGeom ?? { ticks: [], stepX: 0 }

    // ---------- 网格线 + y 轴刻度标签 ----------
    if (opts.grid) {
      const gridGroup = svgEl('g')
      for (const tick of ticks) {
        const lineEl = svgEl('line', {
          x1: layout.padding.left,
          y1: tick.y,
          x2: layout.width - layout.padding.right,
          y2: tick.y,
        })
        // 0 基线加粗：统计图的零线语义
        lineEl.setAttribute(
          'class',
          tick.value === 0
            ? 'lh-chart__grid-line lh-chart__grid-line--zero'
            : 'lh-chart__grid-line',
        )
        gridGroup.appendChild(lineEl)
        const tickText = svgEl('text', { x: layout.padding.left - 8, y: tick.y + 4 })
        tickText.setAttribute('class', 'lh-chart__axis-label')
        tickText.setAttribute('text-anchor', 'end')
        tickText.textContent = formatChartValue(tick.value, opts.precision)
        gridGroup.appendChild(tickText)
      }
      svg!.appendChild(gridGroup)

      // ---------- x 轴类目标签（类目过密时抽样，避免文字相撞） ----------
      const axisGroup = svgEl('g')
      const labelStep =
        labels.length > 12 && stepX < 40
          ? Math.ceil(labels.length / Math.floor(layout.width / 48))
          : 1
      for (let i = 0; i < labels.length; i += labelStep) {
        const labelText = svgEl('text', {
          x: layout.padding.left + i * stepX + stepX / 2,
          y: layout.height - 8,
        })
        labelText.setAttribute('class', 'lh-chart__axis-label')
        labelText.setAttribute('text-anchor', 'middle')
        labelText.textContent = labels[i] ?? ''
        axisGroup.appendChild(labelText)
      }
      svg!.appendChild(axisGroup)
    }

    // ---------- 数据形状 ----------
    const seriesGroup = svgEl('g')
    if (bar) {
      for (const item of bar.items) {
        const rect = svgEl('rect', { x: item.x, y: item.y, width: item.width, height: item.height })
        rect.setAttribute('class', 'lh-chart__bar')
        applyStyle(rect, { fill: item.color })
        seriesGroup.appendChild(rect)
      }
    } else if (line) {
      for (const item of line) {
        const areaPath = (item as LhLineItem & { areaPath?: string }).areaPath
        if (typeof areaPath === 'string' && areaPath) {
          const areaEl = svgEl('path', { d: areaPath })
          areaEl.setAttribute('class', 'lh-chart__area')
          applyStyle(areaEl, { fill: item.color })
          seriesGroup.appendChild(areaEl)
        }
        const lineEl = svgEl('path', { d: item.path })
        lineEl.setAttribute('class', 'lh-chart__line')
        applyStyle(lineEl, { stroke: item.color })
        seriesGroup.appendChild(lineEl)
        for (const point of item.points) {
          const dot = svgEl('circle', { cx: point.x, cy: point.y, r: 3 })
          dot.setAttribute('class', 'lh-chart__line-point')
          applyStyle(dot, { fill: item.color })
          seriesGroup.appendChild(dot)
        }
      }
    }
    svg!.appendChild(seriesGroup)

    // ---------- 悬浮提示（类目吸附） ----------
    if (opts.tooltip && svg && canvas && tooltipEl) {
      const onMove = (event: MouseEvent): void => {
        if (!svg || !tooltipEl || labels.length === 0) return
        const rect = svg.getBoundingClientRect()
        // viewBox 等比换算到逻辑坐标系
        const logicalX = ((event.clientX - rect.left) / rect.width) * layout.width

        let labelIndex = Math.round((logicalX - layout.padding.left - stepX / 2) / stepX)
        labelIndex = Math.max(0, Math.min(labels.length - 1, labelIndex))

        // 锚点：该类目所有可视系列中最高（y 最小）的数据点
        const anchorX = layout.padding.left + labelIndex * stepX + stepX / 2
        const points: { y: number }[] = bar
          ? bar.items.filter((b) => b.labelIndex === labelIndex)
          : line!.map((item) => ({ y: item.points[labelIndex]?.y ?? layout.padding.top }))
        let anchorY = layout.padding.top
        for (const p of points) if (p.y < anchorY) anchorY = p.y

        const rows: LhTooltipRow[] = bar
          ? bar.items
              .filter((b) => b.labelIndex === labelIndex)
              .map((b) => ({ name: b.seriesName, value: b.value, color: b.color }))
          : line!.map((item) => ({
              name: item.seriesName,
              value: item.points[labelIndex]?.value ?? 0,
              color: item.color,
            }))

        showTooltip(labels[labelIndex] ?? '', rows)
        positionTooltip(anchorX, anchorY, layout)
      }
      const onLeave = (): void => hideTooltip()
      svg.addEventListener('mousemove', onMove)
      svg.addEventListener('mouseleave', onLeave)
      // 监听器随 svg 节点移除而释放（clearRoot 每次渲染重建节点）
    }
  }

  /** 饼图 / 环图绘制 */
  function renderPie(series: LhChartNormalizedSeries[], labels: string[]): void {
    const layout = getLayout()
    const innerRadius =
      opts.innerRadius > 0 ? opts.innerRadius : opts.type === 'donut' ? LH_CHART_DONUT_INNER_RATIO : 0

    // 图例隐藏的扇区从数据中剔除，保留原始索引用于调色板取色
    const items = series[0]?.data ?? []
    const visibleData: number[] = []
    const visibleLabels: string[] = []
    const colorIndices: number[] = []
    for (let i = 0; i < items.length && i < labels.length; i++) {
      if (hiddenSlices.has(i)) continue
      visibleData.push(items[i])
      visibleLabels.push(labels[i] ?? String(i + 1))
      colorIndices.push(i)
    }

    const geom = getPieGeometry(
      visibleLabels,
      [{ name: series[0]?.name ?? '', data: visibleData }],
      layout,
      { innerRadius },
    )

    const seriesGroup = svgEl('g')
    for (const slice of geom.items) {
      const colorIndex = colorIndices[slice.index] ?? slice.index
      const path = svgEl('path', { d: slice.path })
      path.setAttribute('class', 'lh-chart__slice')
      applyStyle(path, { fill: `var(--lh-chart-series-${(colorIndex % 6) + 1})` })
      seriesGroup.appendChild(path)
    }
    svg!.appendChild(seriesGroup)

    if (opts.tooltip && svg && tooltipEl) {
      const onMove = (event: MouseEvent): void => {
        if (!svg || !tooltipEl || geom.items.length === 0) return
        const rect = svg.getBoundingClientRect()
        const x = ((event.clientX - rect.left) / rect.width) * layout.width
        const y = ((event.clientY - rect.top) / rect.height) * layout.height

        let angle = Math.atan2(y - geom.centerY, x - geom.centerX)
        while (angle < -Math.PI / 2) angle += Math.PI * 2
        while (angle >= Math.PI * 1.5) angle -= Math.PI * 2
        const slice = geom.items.find((s) => angle >= s.startAngle && angle < s.endAngle)
        if (!slice) {
          hideTooltip()
          return
        }
        const colorIndex = colorIndices[slice.index] ?? slice.index
        showTooltip(series[0]?.name || '', [
          {
            name: slice.label,
            value: slice.value,
            color: `var(--lh-chart-series-${(colorIndex % 6) + 1})`,
            percent: slice.ratio,
          },
        ])
        positionTooltip(slice.centerX, slice.centerY, layout)
      }
      const onLeave = (): void => hideTooltip()
      svg.addEventListener('mousemove', onMove)
      svg.addEventListener('mouseleave', onLeave)
    }
  }

  function showTooltip(title: string, rows: LhTooltipRow[]): void {
    if (!tooltipEl) return
    tooltipEl.replaceChildren()
    const titleEl = htmlEl('div', 'lh-chart__tooltip-title')
    titleEl.textContent = title
    tooltipEl.appendChild(titleEl)
    for (const row of rows) {
      const rowEl = htmlEl('div', 'lh-chart__tooltip-row')
      const dot = htmlEl('span', 'lh-chart__tooltip-dot')
      applyStyle(dot, { backgroundColor: row.color })
      const name = htmlEl('span', 'lh-chart__tooltip-name')
      name.textContent = row.name
      const value = htmlEl('span', 'lh-chart__tooltip-value')
      value.textContent =
        row.percent !== undefined
          ? `${formatChartValue(row.value, opts.precision)}（${Math.round(row.percent * 100)}%）`
          : formatChartValue(row.value, opts.precision)
      rowEl.append(dot, name, value)
      tooltipEl.appendChild(rowEl)
    }
    applyStyle(tooltipEl, { opacity: '1' })
  }

  function hideTooltip(): void {
    if (tooltipEl) applyStyle(tooltipEl, { opacity: '0' })
  }

  /** 提示层定位（逻辑坐标 → 画布百分比）；靠近顶部时翻转到下方 */
  function positionTooltip(x: number, y: number, layout: LhChartLayout): void {
    if (!tooltipEl) return
    tooltipEl.classList.toggle('lh-chart__tooltip--below', y < layout.padding.top + 40)
    applyStyle(tooltipEl, {
      left: `${(x / layout.width) * 100}%`,
      top: `${(y / layout.height) * 100}%`,
    })
  }

  /** 主渲染：全量重建 SVG（数据量小，重建成本远低于 diff；入场动画仅首次挂） */
  function render(): void {
    const empty = isEmptyState()
    applyRootAttrs(empty)
    clearRoot()

    if (!chartData || empty) {
      const emptyEl = htmlEl('div', 'lh-chart__empty')
      emptyEl.textContent = opts.emptyText
      root.appendChild(emptyEl)
      lastWidth = container.clientWidth > 0 ? container.clientWidth : FALLBACK_WIDTH
      return
    }

    const labels = chartData.labels ?? []
    const visible = visibleSeries()

    root.appendChild(buildSrTable())

    const legend = buildLegend()
    if (legend) root.appendChild(legend)

    canvas = htmlEl<HTMLDivElement>('div', 'lh-chart__canvas')
    if (canvas) applyStyle(canvas, { height: `${opts.height}px` })

    svg = svgEl('svg', {
      viewBox: `0 0 ${container.clientWidth > 0 ? container.clientWidth : FALLBACK_WIDTH} ${opts.height}`,
    }) as SVGSVGElement
    svg.setAttribute('class', 'lh-chart__svg')
    svg.setAttribute('aria-hidden', 'true')
    if (canvas) canvas.appendChild(svg)

    tooltipEl = htmlEl<HTMLDivElement>('div', 'lh-chart__tooltip')
    if (tooltipEl && canvas) {
      applyStyle(tooltipEl, { opacity: '0' })
      canvas.appendChild(tooltipEl)
    }

    if (opts.loading && canvas) {
      const loadingEl = htmlEl<HTMLDivElement>('div', 'lh-chart__loading')
      loadingEl.textContent = opts.loadingText
      canvas.appendChild(loadingEl)
    }

    if (isPieType(opts.type)) {
      renderPie(visible, labels)
    } else {
      renderCartesian(visible, labels, getLayout())
    }

    if (canvas) root.appendChild(canvas)
    lastWidth = container.clientWidth > 0 ? container.clientWidth : FALLBACK_WIDTH
  }

  function setOption(data: LhChartData, options?: Partial<LhChartOptions>): void {
    if (!data || !Array.isArray(data.series)) return
    chartData = {
      labels: Array.isArray(data.labels) ? data.labels : [],
      series: data.series,
    }
    if (options) opts = { ...opts, ...options }
    render()
  }

  /** 手动触发重绘（契约要求；隐藏→可见的容器恢复场景兜底） */
  function resize(): void {
    render()
  }

  function destroy(): void {
    if (resizeFrame) {
      window.cancelAnimationFrame(resizeFrame)
      resizeFrame = 0
    }
    resizeObserver?.disconnect()
    clearRoot()
    root.remove()
    listeners.forEach((set) => set.clear())
    chartData = null
  }

  return { setOption, resize, destroy, on }
}
