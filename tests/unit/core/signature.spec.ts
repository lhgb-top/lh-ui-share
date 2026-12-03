import { describe, expect, it } from 'vitest'
import {
  dedupePoints,
  drawSignatureGuideline,
  drawSmoothSegment,
  drawStroke,
  isCanvasBlank,
  isSnapshotEmpty,
  pointDistance,
  pushStroke,
  redrawSnapshot,
  toSignaturePoint,
  undoStroke,
} from '../../../src/core/signature'
import { LH_SIGNATURE_DEFAULTS } from '../../../src/core/signature'
import type { LhSignaturePoint } from '../../../src/core/signature'

/** 桩 canvas 上下文（记录调用序列） */
function mockCtx() {
  const calls: string[] = []
  return {
    calls,
    ctx: {
      save: () => calls.push('save'),
      restore: () => calls.push('restore'),
      beginPath: () => calls.push('beginPath'),
      moveTo: (x: number, y: number) => calls.push(`moveTo:${x},${y}`),
      lineTo: (x: number, y: number) => calls.push(`lineTo:${x},${y}`),
      quadraticCurveTo: (cx: number, cy: number, x: number, y: number) =>
        calls.push(`quad:${cx},${cy},${x},${y}`),
      stroke: () => calls.push('stroke'),
      clearRect: (x: number, y: number, w: number, h: number) => calls.push(`clear:${x},${y},${w},${h}`),
      fillRect: (x: number, y: number, w: number, h: number) => calls.push(`fill:${x},${y},${w},${h}`),
      setLineDash: (dash: number[]) => calls.push(`dash:${dash.join(',')}`),
      lineWidth: 0,
      strokeStyle: '',
      fillStyle: '',
      lineCap: '',
      lineJoin: '',
    } as unknown as CanvasRenderingContext2D,
  }
}

const pts = (xs: number[]): LhSignaturePoint[] => xs.map((x) => ({ x, y: x * 2 }))

describe('pointDistance / dedupePoints', () => {
  it('两点欧氏距离', () => {
    expect(pointDistance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5)
  })

  it('dedupePoints：间距 <2px 的抖动点丢弃（含 y 轴距离）', () => {
    // pts 的 y = x * 2：x=0→1 的距离 √5 ≈ 2.24 ≥2 保留；x=0→0.5→1 的 y 分量递增
    expect(dedupePoints(pts([0, 0.2, 1, 2, 4]))).toEqual(pts([0, 1, 2, 4]))
    // 纯水平点列：0.5/1 均不足 2px，丢弃
    const flat = (xs: number[]): LhSignaturePoint[] => xs.map((x) => ({ x, y: 0 }))
    expect(dedupePoints(flat([0, 0.5, 1, 1.5, 3]))).toEqual(flat([0, 3]))
  })

  it('dedupePoints：空数组原样返回', () => {
    expect(dedupePoints([])).toEqual([])
  })
})

describe('drawSmoothSegment', () => {
  it('中点贝塞尔：moveTo(prev) + quad(prev→mid) + stroke', () => {
    const { ctx, calls } = mockCtx()
    drawSmoothSegment({ ctx, lineWidth: 5, color: '#f00' }, { x: 0, y: 0 }, { x: 10, y: 0 })
    expect(ctx.lineWidth).toBe(5)
    expect(ctx.strokeStyle).toBe('#f00')
    expect(ctx.lineCap).toBe('round')
    expect(calls).toContain('moveTo:0,0')
    expect(calls).toContain('quad:0,0,5,0')
    expect(calls).toContain('stroke')
    expect(calls.filter((c) => c === 'save' || c === 'restore').length).toBe(2)
  })
})

describe('drawStroke', () => {
  it('多点笔迹：起笔 moveTo + 中段贝塞尔 + 末段 lineTo', () => {
    const { ctx, calls } = mockCtx()
    drawStroke({ ctx }, { points: pts([0, 10, 20, 30]) })
    expect(calls).toContain('moveTo:0,0')
    // 中段：以相邻点中点为锚、当前点为控制点
    expect(calls).toContain('quad:10,20,15,30')
    expect(calls).toContain('quad:20,40,25,50')
    expect(calls).toContain('lineTo:30,60')
    expect(calls).toContain('stroke')
  })

  it('单点笔迹：绘制圆点（lineTo 微偏移）', () => {
    const { ctx, calls } = mockCtx()
    drawStroke({ ctx }, { points: [{ x: 5, y: 5 }] })
    expect(calls).toContain('moveTo:5,5')
    expect(calls.some((c) => c.startsWith('lineTo:5.1,5.1'))).toBe(true)
  })

  it('空点序列不绘制', () => {
    const { ctx, calls } = mockCtx()
    drawStroke({ ctx }, { points: [] })
    expect(calls).not.toContain('stroke')
  })
})

describe('drawSignatureGuideline', () => {
  it('画布 2/3 处水平虚线', () => {
    const { ctx, calls } = mockCtx()
    drawSignatureGuideline(ctx, 300, 200)
    expect(ctx.strokeStyle).toBe('#E5E6EB')
    expect(ctx.lineWidth).toBe(1)
    expect(calls).toContain('dash:6,6')
    expect(calls).toContain('moveTo:0,132')
    expect(calls).toContain('lineTo:300,132')
  })
})

describe('isCanvasBlank', () => {
  it('空像素数据判定空白', () => {
    expect(isCanvasBlank([])).toBe(true)
  })

  it('无背景参照：找任意非透明像素', () => {
    expect(isCanvasBlank([0, 0, 0, 0, 0, 0, 0, 0])).toBe(true)
    expect(isCanvasBlank([0, 0, 0, 0, 255, 0, 0, 255])).toBe(false)
  })

  it('背景色参照：像素与背景一致判定空白', () => {
    const bg = { r: 255, g: 255, b: 255 }
    expect(isCanvasBlank([255, 255, 255, 255, 255, 255, 255, 255], bg)).toBe(true)
    expect(isCanvasBlank([255, 255, 255, 255, 0, 0, 0, 255], bg)).toBe(false)
  })
})

describe('快照操作', () => {
  const snapshot = {
    strokes: [{ points: pts([1, 2]) }, { points: pts([3, 4]) }],
  }

  it('LH_SIGNATURE_DEFAULTS 对齐', () => {
    expect(LH_SIGNATURE_DEFAULTS.lineWidth).toBe(3)
    expect(LH_SIGNATURE_DEFAULTS.disabled).toBe(false)
    expect(LH_SIGNATURE_DEFAULTS.guideline).toBe(false)
    expect(LH_SIGNATURE_DEFAULTS.height).toBe(200)
    expect(LH_SIGNATURE_DEFAULTS.eraser).toBe(false)
  })

  it('pushStroke 不可变追加', () => {
    const next = pushStroke(snapshot, pts([5]))
    expect(next.strokes.length).toBe(3)
    expect(snapshot.strokes.length).toBe(2)
  })

  it('undoStroke 撤销最后一笔', () => {
    expect(undoStroke(snapshot).strokes.length).toBe(1)
    expect(undoStroke({ strokes: [] }).strokes).toEqual([])
  })

  it('isSnapshotEmpty', () => {
    expect(isSnapshotEmpty({ strokes: [] })).toBe(true)
    expect(isSnapshotEmpty({ strokes: [{ points: [] }] })).toBe(true)
    expect(isSnapshotEmpty(snapshot)).toBe(false)
  })
})

describe('redrawSnapshot', () => {
  it('清屏 → 背景填充 → guideline → 各笔重绘', () => {
    const { ctx, calls } = mockCtx()
    const snapshot = { strokes: [{ points: pts([0, 10, 20]) }] }
    redrawSnapshot(ctx, 300, 200, snapshot, {
      backgroundColor: '#fff',
      guideline: true,
    })
    expect(calls).toContain('clear:0,0,300,200')
    expect(calls).toContain('fill:0,0,300,200')
    expect(calls).toContain('dash:6,6')
    expect(calls.some((c) => c.startsWith('quad:'))).toBe(true)
    expect(ctx.fillStyle).toBe('#fff')
  })

  it('无背景 / 无 guideline 时跳过对应绘制', () => {
    const { ctx, calls } = mockCtx()
    redrawSnapshot(ctx, 300, 200, { strokes: [] })
    expect(calls).not.toContain('dash:6,6')
    expect(calls.filter((c) => c.startsWith('fill:')).length).toBe(0)
  })
})

describe('toSignaturePoint', () => {
  it('事件坐标 → 画布坐标（减布局偏移 × 比例）', () => {
    expect(toSignaturePoint(110, 120, 100, 100)).toEqual({ x: 10, y: 20 })
    expect(toSignaturePoint(110, 120, 100, 100, 2)).toEqual({ x: 20, y: 40 })
  })
})
