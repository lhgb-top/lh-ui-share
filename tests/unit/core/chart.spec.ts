import { describe, it, expect, afterEach } from 'vitest'
import {
  LH_CHART_TYPE_CONST,
  createLinearScale,
  formatChartValue,
  getAreaGeometry,
  getBarGeometry,
  getChartAria,
  getChartClassNames,
  getChartPalette,
  getChartScale,
  getLineGeometry,
  getPieGeometry,
  getStackedAreaGeometry,
  getStackedBarGeometry,
  hitTestBar,
  hitTestLine,
  hitTestPie,
  isChartEmpty,
  createChart,
  niceScale,
  niceStep,
  normalizeSeries,
  resolveSeriesColor,
} from '../../../src/core/chart'

const LAYOUT = {
  width: 480,
  height: 320,
  padding: { top: 16, right: 16, bottom: 28, left: 40 },
}

describe('Chart Core Logic', () => {
  it('exposes bar / line / area / pie / donut type constant', () => {
    expect(LH_CHART_TYPE_CONST).toEqual(['bar', 'line', 'area', 'pie', 'donut'])
  })

  it('formats values without float noise', () => {
    expect(formatChartValue(0.1 + 0.2)).toBe('0.3')
    expect(formatChartValue(NaN)).toBe('0')
    expect(formatChartValue(Infinity)).toBe('0')
    expect(formatChartValue(42)).toBe('42')
  })

  it('snaps raw steps to 1 / 2 / 5 × 10ⁿ', () => {
    expect(niceStep(0.9)).toBe(1)
    expect(niceStep(1.4)).toBe(1)
    expect(niceStep(2.5)).toBe(2)
    expect(niceStep(4)).toBe(5)
    expect(niceStep(6)).toBe(5)
    expect(niceStep(12)).toBe(10)
    expect(niceStep(0.04)).toBe(0.05)
    expect(niceStep(0)).toBe(1)
    expect(niceStep(-1)).toBe(1)
  })

  it('produces rounded nice ticks', () => {
    const { domain, ticks } = niceScale(3.2, 97.4, 4)
    expect(domain[0]).toBe(0)
    expect(domain[1]).toBe(100)
    expect(ticks.at(-1)).toBe(100)
    for (let i = 1; i < ticks.length; i++) {
      expect(ticks[i] - ticks[i - 1]).toBe(ticks[1] - ticks[0])
    }
  })

  it('forces zero baseline when requested (bar charts)', () => {
    const { domain } = niceScale(30, 90, 4, true)
    expect(domain[0]).toBeLessThanOrEqual(0)
    expect(domain[1]).toBeGreaterThanOrEqual(90)
  })

  it('degenerates domain [5, 5] symmetrically', () => {
    const { domain, ticks } = niceScale(5, 5, 4)
    expect(domain[0]).toBeLessThan(5)
    expect(domain[1]).toBeGreaterThan(5)
    expect(ticks.length).toBeGreaterThan(1)
  })

  it('maps values through a linear scale (inverted range for y axis)', () => {
    const scale = createLinearScale([0, 10], [200, 0])
    expect(scale(0)).toBe(200)
    expect(scale(10)).toBe(0)
    expect(scale(5)).toBe(100)
  })

  it('ignores non-finite values when deriving scale', () => {
    const { domain } = getChartScale([NaN, 5, Infinity, 15])
    expect(domain[0]).toBeLessThanOrEqual(5)
    expect(domain[1]).toBeGreaterThanOrEqual(15)
  })

  it('normalizes series: NaN → 0, pad / truncate to label count', () => {
    const normalized = normalizeSeries(
      [
        { name: 'a', data: [1, NaN, 3] },
        { name: 'b', data: [4] },
        { name: 'c', data: [] },
      ],
      3,
    )
    expect(normalized).toHaveLength(2)
    expect(normalized[0].data).toEqual([1, 0, 3])
    expect(normalized[1].data).toEqual([4, 0, 0])
  })

  it('keeps custom color and drops empty color string', () => {
    const [first, second] = normalizeSeries(
      [
        { name: 'a', data: [1], color: '#f00' },
        { name: 'b', data: [1], color: '' },
      ],
      1,
    )
    expect(first.color).toBe('#f00')
    expect(second.color).toBeUndefined()
  })

  it('detects empty chart data', () => {
    expect(isChartEmpty([], [])).toBe(true)
    expect(isChartEmpty(['a'], [])).toBe(true)
    expect(isChartEmpty([], [{ name: 'a', data: [1] }])).toBe(true)
    expect(isChartEmpty(['a'], [{ name: 'a', data: [] }])).toBe(true)
    expect(isChartEmpty(['a'], [{ name: 'a', data: [1] }])).toBe(false)
  })

  it('cycles the palette over 6 theme tokens', () => {
    expect(getChartPalette(0)).toBe('var(--lh-chart-series-1)')
    expect(getChartPalette(5)).toBe('var(--lh-chart-series-6)')
    expect(getChartPalette(6)).toBe('var(--lh-chart-series-1)')
    expect(getChartPalette(-1)).toBe('var(--lh-chart-series-6)')
  })

  it('prefers custom color over palette', () => {
    expect(resolveSeriesColor({ name: 'a', data: [1], color: '#0f0' }, 2)).toBe('#0f0')
    expect(resolveSeriesColor({ name: 'a', data: [1] }, 2)).toBe('var(--lh-chart-series-3)')
  })

  it('lays out grouped bars from a 0 baseline', () => {
    const series = normalizeSeries([{ name: 'a', data: [10, 40] }], 2)
    const geom = getBarGeometry(['一月', '二月'], series, LAYOUT)
    expect(geom.items).toHaveLength(2)
    const [bar1, bar2] = geom.items
    // 值大者 y 更小（更靠上），高度自 0 基线生长
    expect(bar2.y).toBeLessThan(bar1.y)
    expect(bar2.height).toBeGreaterThan(bar1.height)
    // 第二根柱在第一根右侧，等宽
    expect(bar2.x).toBeGreaterThan(bar1.x)
    expect(bar2.width).toBe(bar1.width)
    // 0 基线在两柱底端
    expect(bar1.y + bar1.height).toBeCloseTo(geom.zeroY, 5)
  })

  it('grows negative bars below the zero baseline', () => {
    const series = normalizeSeries([{ name: 'a', data: [-20] }], 1)
    const geom = getBarGeometry(['一月'], series, LAYOUT)
    const bar = geom.items[0]
    expect(bar.y).toBe(geom.zeroY)
    expect(bar.height).toBeGreaterThan(0)
  })

  it('stacks bars per category (single column per category, layers cumulated)', () => {
    const series = normalizeSeries(
      [
        { name: 'a', data: [10, 20] },
        { name: 'b', data: [5, 8] },
      ],
      2,
    )
    const geom = getStackedBarGeometry(['一月', '二月'], series, LAYOUT)
    expect(geom.items).toHaveLength(4)
    // 同类目两柱 x 相同（层叠）、宽度一致
    expect(geom.items[0].x).toBe(geom.items[1].x)
    expect(geom.items[0].width).toBe(geom.items[1].width)
    // 类目一：底层 a=10，上层 b=5 —— 上层柱底贴合下层柱顶
    expect(geom.items[0].value).toBe(10)
    expect(geom.items[1].value).toBe(5)
    expect(geom.items[1].y + geom.items[1].height).toBeCloseTo(geom.items[0].y, 5)
    // 堆叠不承载正负混排：负值按 0 计入
    const neg = getStackedBarGeometry(
      ['一月'],
      normalizeSeries([{ name: 'a', data: [-30] }], 1),
      LAYOUT,
    )
    expect(neg.items[0].height).toBe(0)
  })

  it('builds area paths closed at the zero baseline', () => {
    const series = normalizeSeries([{ name: 'a', data: [10, 40, 20] }], 3)
    const geom = getAreaGeometry(['一月', '二月', '三月'], series, LAYOUT)
    expect(geom.items).toHaveLength(1)
    const area = geom.items[0]
    expect(area.areaPath.startsWith('M ')).toBe(true)
    // 垂落 0 基线并闭合：末段为「L <末点x> <zeroY> L <首点x> <zeroY> Z」
    expect(area.areaPath.endsWith(' Z')).toBe(true)
    const zeroYText = (Math.round(geom.zeroY * 100) / 100).toString()
    expect(area.areaPath.endsWith(`${zeroYText} Z`)).toBe(true)
    expect(area.pathLength).toBeGreaterThan(0)
    // 面积域含 0 基线（防闭合区域越出绘图区）
    expect(geom.zeroY).toBeGreaterThanOrEqual(LAYOUT.padding.top)
    expect(geom.zeroY).toBeLessThanOrEqual(LAYOUT.height - LAYOUT.padding.bottom)
  })

  it('stacks areas: upper layer ceiling equals lower layer floor', () => {
    const series = normalizeSeries(
      [
        { name: 'a', data: [10, 20] },
        { name: 'b', data: [5, 8] },
      ],
      2,
    )
    const geom = getStackedAreaGeometry(['一月', '二月'], series, LAYOUT)
    expect(geom.items).toHaveLength(2)
    // 首层底线 = 0 基线；第二层底线 = 首层顶线
    expect(geom.items[0].areaPath).toContain(' Z')
    expect(geom.items[1].areaPath).toContain(' Z')
    // 顶线 x 序列与点序列一致
    expect(geom.items[0].points.map((p) => p.x)).toEqual(geom.items[1].points.map((p) => p.x))
  })

  it('produces per-series line paths and centered points', () => {
    const series = normalizeSeries(
      [
        { name: 'a', data: [10, 20] },
        { name: 'b', data: [30, 5] },
      ],
      2,
    )
    const geom = getLineGeometry(['一月', '二月'], series, LAYOUT)
    expect(geom.items).toHaveLength(2)
    const [line] = geom.items
    expect(line.path.startsWith('M ')).toBe(true)
    expect(line.path).toContain(' L ')
    expect(line.pathLength).toBeGreaterThan(0)
    // 类目居中：首点在第一格中点，次点跨越一个步长
    expect(line.points[1].x - line.points[0].x).toBeCloseTo(geom.stepX, 5)
  })

  it('keeps monotone smoothing inside the y range (no overshoot)', () => {
    const series = normalizeSeries([{ name: 'a', data: [0, 40, 0, 40, 0] }], 5)
    const straight = getLineGeometry(['a', 'b', 'c', 'd', 'e'], series, LAYOUT)
    const smooth = getLineGeometry(['a', 'b', 'c', 'd', 'e'], series, LAYOUT, {
      smooth: true,
    })
    const ys = smooth.items[0].points.map((p) => p.y)
    const [minY, maxY] = [
      Math.min(...straight.items[0].points.map((p) => p.y)),
      Math.max(...straight.items[0].points.map((p) => p.y)),
    ]
    // 控制点不产生数据点之外的尖峰（Fritsch–Carlson 单调性）
    for (const y of ys) expect(y).toBeGreaterThanOrEqual(minY - 1)
    for (const y of ys) expect(y).toBeLessThanOrEqual(maxY + 1)
    expect(smooth.items[0].path).toContain(' C ')
  })

  it('slices a pie from 12 o’clock with cumulated ratios', () => {
    const series = normalizeSeries([{ name: 'a', data: [25, 75] }], 2)
    const geom = getPieGeometry(['A', 'B'], series, LAYOUT)
    expect(geom.items).toHaveLength(2)
    expect(geom.items[0].startAngle).toBe(-Math.PI / 2)
    expect(geom.items[0].ratio).toBeCloseTo(0.25, 6)
    expect(geom.items[1].ratio).toBeCloseTo(0.75, 6)
    // 末扇区收尾角度 = 起始 + 2π
    expect(geom.items[1].endAngle - geom.items[0].startAngle).toBeCloseTo(Math.PI * 2, 5)
    expect(geom.items[0].path).toMatch(/^M \d+(\.\d+)? \d+(\.\d+)? L/)
  })

  it('draws a full-circle path for a single 100% slice', () => {
    const series = normalizeSeries([{ name: 'a', data: [100] }], 1)
    const geom = getPieGeometry(['only'], series, LAYOUT)
    expect(geom.items).toHaveLength(1)
    // 整圆：两段半弧（0 1 1 sweep 各一次），非 A 起终点重合
    expect(geom.items[0].path.match(/A \S+ \S+ 0 1 1/g)).toHaveLength(2)
  })

  it('hollows donut slices by inner radius', () => {
    const series = normalizeSeries([{ name: 'a', data: [50, 50] }], 2)
    const pie = getPieGeometry(['A', 'B'], series, LAYOUT)
    const donut = getPieGeometry(['A', 'B'], series, LAYOUT, { innerRadius: 0.6 })
    expect(pie.innerRadius).toBe(0)
    expect(donut.innerRadius).toBeCloseTo(donut.radius * 0.6, 5)
    // 环图扇区带两段弧（外弧 + 内弧）
    expect(donut.items[0].path.match(/A /g)!.length).toBeGreaterThanOrEqual(2)
  })

  it('returns empty slices when total is 0', () => {
    const series = normalizeSeries([{ name: 'a', data: [0, 0] }], 2)
    const geom = getPieGeometry(['A', 'B'], series, LAYOUT)
    expect(geom.items).toHaveLength(0)
  })

  it('builds class names with animated / empty modifiers', () => {
    expect(getChartClassNames({ type: 'bar', animated: false, empty: false })).toEqual([
      'lh-chart',
      'lh-chart--bar',
    ])
    expect(getChartClassNames({ type: 'pie', animated: true, empty: true })).toEqual([
      'lh-chart',
      'lh-chart--pie',
      'lh-chart--animated',
      'lh-chart--empty',
    ])
  })

  it('builds aria attrs with optional label', () => {
    expect(getChartAria({})).toEqual({ role: 'img' })
    expect(getChartAria({ label: '季度营收统计' })).toEqual({
      role: 'img',
      'aria-label': '季度营收统计',
    })
  })
})

describe('Chart 命中检测（触摸 tooltip 前置）', () => {
  const LAYOUT_HIT = {
    width: 360,
    height: 300,
    padding: { top: 16, right: 16, bottom: 28, left: 40 },
  }
  const labels = ['一月', '二月', '三月']
  const series = normalizeSeries(
    [
      { name: 'a', data: [10, 40, 20] },
      { name: 'b', data: [30, 15, 25] },
    ],
    3,
  )

  it('hitTestBar：柱体内命中、柱间隙与越界不命中', () => {
    const geom = getBarGeometry(labels, series, LAYOUT_HIT)
    const item = geom.items[0]
    expect(hitTestBar(geom, item.centerX, item.y + item.height / 2)).toBe(item)
    expect(hitTestBar(geom, item.centerX, item.y - 4)).toBeNull()
    expect(hitTestBar(geom, -50, 100)).toBeNull()
    expect(hitTestBar(geom, 9999, 100)).toBeNull()
  })

  it('hitTestBar：同位置重叠时后绘制（列表后者）优先命中', () => {
    const geom = getBarGeometry(labels, series, LAYOUT_HIT)
    const base = geom.items[0]
    const overlap = {
      ...geom,
      items: [
        { ...base, x: 50, y: 50, width: 40, height: 40 },
        { ...geom.items[1], x: 50, y: 50, width: 40, height: 40 },
      ],
    }
    expect(hitTestBar(overlap, 60, 60)).toBe(overlap.items[1])
  })

  it('hitTestLine：最近点命中；类目带宽外不命中', () => {
    const geom = getLineGeometry(labels, series, LAYOUT_HIT)
    const target = geom.items[0].points[2]
    expect(hitTestLine(geom, target.x, target.y)).toEqual(target)
    expect(hitTestLine(geom, target.x + 500, target.y)).toBeNull()
    expect(hitTestLine(geom, -200, target.y)).toBeNull()
  })

  it('hitTestPie：扇区角度区间命中；环图内圆镂空；外圆外不命中', () => {
    const pieGeom = getPieGeometry(
      labels,
      normalizeSeries([{ name: 'a', data: [10, 30, 60] }], 3),
      LAYOUT_HIT,
    )
    const mid = (pieGeom.items[2].startAngle + pieGeom.items[2].endAngle) / 2
    const hit = hitTestPie(
      pieGeom,
      pieGeom.centerX + Math.cos(mid) * pieGeom.radius * 0.7,
      pieGeom.centerY + Math.sin(mid) * pieGeom.radius * 0.7,
    )
    expect(hit?.label).toBe('三月')

    const donut = getPieGeometry(
      labels,
      normalizeSeries([{ name: 'a', data: [10, 30, 60] }], 3),
      LAYOUT_HIT,
      { innerRadius: 0.5 },
    )
    expect(hitTestPie(donut, donut.centerX, donut.centerY)).toBeNull()
    expect(hitTestPie(pieGeom, pieGeom.centerX, pieGeom.centerY - pieGeom.radius - 10)).toBeNull()
  })
})

describe('Chart 渲染引擎（createChart，jsdom DOM 断言）', () => {
  const DATA = {
    labels: ['一月', '二月', '三月'],
    series: [
      { name: '营收', data: [10, 40, 20] },
      { name: '成本', data: [30, 15, 25] },
    ],
  }

  const mounted: { container: HTMLElement; chart: ReturnType<typeof createChart> }[] = []

  function mount(): { container: HTMLElement; chart: ReturnType<typeof createChart> } {
    const container = document.createElement('div')
    // jsdom 无布局：给一个显式宽度，引擎回退 FALLBACK_WIDTH 亦可渲染
    Object.defineProperty(container, 'clientWidth', { value: 480, configurable: true })
    document.body.appendChild(container)
    const chart = createChart(container)
    chart.setOption(DATA)
    mounted.push({ container, chart })
    return { container, chart }
  }

  afterEach(() => {
    for (const { container, chart } of mounted) {
      chart.destroy()
      container.remove()
    }
    mounted.length = 0
  })

  it('构建 .lh-chart 根并按类型挂修饰符类名', () => {
    const { container, chart } = mount()
    const root = container.querySelector('.lh-chart')
    expect(root).toBeTruthy()
    // 默认 type=line + 首次渲染入场动画
    expect(root!.className).toContain('lh-chart--line')
    expect(root!.className).toContain('lh-chart--animated')

    chart.setOption(DATA, { type: 'bar' })
    expect(container.querySelector('.lh-chart')!.className).toContain('lh-chart--bar')
    // 数据更新不重播入场动画
    expect(container.querySelector('.lh-chart')!.className).not.toContain('lh-chart--animated')
  })

  it('渲染 SVG 画布 + 序列形状 + y 轴刻度', () => {
    const { container } = mount()
    const svg = container.querySelector('.lh-chart__svg') as SVGSVGElement
    expect(svg).toBeTruthy()
    expect(svg.getAttribute('viewBox')).toMatch(/^0 0 \d+ 320$/)
    // 折线两条（两系列）
    expect(container.querySelectorAll('.lh-chart__line').length).toBe(2)
    // 网格线与刻度标签
    expect(container.querySelectorAll('.lh-chart__grid-line').length).toBeGreaterThan(0)
    expect(container.querySelectorAll('.lh-chart__axis-label').length).toBeGreaterThan(0)
    // 数据点
    expect(container.querySelectorAll('.lh-chart__line-point').length).toBe(6)
  })

  it('柱图 / 堆叠 / 面积 / 环图按类型渲染对应形状', () => {
    const { container, chart } = mount()
    chart.setOption(DATA, { type: 'bar' })
    expect(container.querySelectorAll('.lh-chart__bar').length).toBe(6)

    chart.setOption(DATA, { type: 'bar', stack: true })
    // 堆叠：同类目单柱，每系列一层 → 3 类目 × 2 层 = 6
    expect(container.querySelectorAll('.lh-chart__bar').length).toBe(6)

    chart.setOption(DATA, { type: 'area' })
    expect(container.querySelectorAll('.lh-chart__area').length).toBe(2)

    chart.setOption(DATA, { type: 'donut' })
    const slices = container.querySelectorAll('.lh-chart__slice')
    expect(slices.length).toBe(3)
    // 环图内半径 > 0（donut 默认 0.6）
    expect(container.querySelector('.lh-chart')!.className).toContain('lh-chart--donut')
  })

  it('序列色走 --lh-chart-series-N CSS 变量（主题层叠的前提）', () => {
    const { container } = mount()
    const line = container.querySelector('.lh-chart__line') as SVGPathElement
    expect(line.style.stroke).toBe('var(--lh-chart-series-1)')
  })

  it('图例可点击隐藏系列并重绘，触发 legend-change 事件', () => {
    const { container, chart } = mount()
    const legendItems = container.querySelectorAll('.lh-chart__legend-item')
    expect(legendItems.length).toBe(2)

    const received: { legend: { name: string; hidden: boolean }[] }[] = []
    chart.on('legend-change', (payload) => received.push(payload))

    legendItems[0].dispatchEvent(new MouseEvent('click', { bubbles: true }))
    // 第一系列隐藏：折线只剩一条
    expect(container.querySelectorAll('.lh-chart__line').length).toBe(1)
    expect(received).toHaveLength(1)
    expect(received[0].legend[0]).toEqual({ name: '营收', hidden: true })
    expect(received[0].legend[1]).toEqual({ name: '成本', hidden: false })
    // 再次点击恢复
    container.querySelector('.lh-chart__legend-item')!.dispatchEvent(
      new MouseEvent('click', { bubbles: true }),
    )
    expect(container.querySelectorAll('.lh-chart__line').length).toBe(2)
  })

  it('无障碍：role=img + 可达名称 + 视觉隐藏数据表', () => {
    const { container } = mount()
    const root = container.querySelector('.lh-chart') as HTMLElement
    expect(root.getAttribute('role')).toBe('img')
    expect(root.getAttribute('aria-label')).toContain('营收')

    const table = container.querySelector('.lh-chart__sr-table') as HTMLTableElement
    expect(table).toBeTruthy()
    // sr-table 表头含系列名，单元格含原始数值
    expect(table.textContent).toContain('一月')
    expect(table.textContent).toContain('40')
  })

  it('空数据渲染空态占位', () => {
    const { container, chart } = mount()
    chart.setOption({ labels: [], series: [] })
    expect(container.querySelector('.lh-chart__empty')?.textContent).toBe('暂无数据')
    expect(container.querySelector('.lh-chart__svg')).toBeNull()
    // 自定义空态文案
    chart.setOption({ labels: [], series: [] }, { emptyText: '暂无统计' })
    expect(container.querySelector('.lh-chart__empty')?.textContent).toBe('暂无统计')
  })

  it('destroy 移除 DOM 并断开观测', () => {
    const { container, chart } = mount()
    expect(container.children.length).toBe(1)
    chart.destroy()
    expect(container.children.length).toBe(0)
    // destroy 后 setOption 不再生效（实例已失效）
    chart.setOption(DATA)
    expect(container.children.length).toBe(0)
  })
})
