/**
 * Highlight 高亮纯逻辑（框架无关，零 DOM 依赖）
 *
 * 核心是 splitByKeywords：按关键词把内容切成普通文本与命中段交替的
 * Segment[]，各端只做视图化（web 三端 <mark>、三小程序端 text 段循环），
 * 视觉零分叉。匹配语义：
 *   - 大小写归一（caseSensitive=false 时转小写比较，原样输出命中文本）
 *   - 转义正则元字符（关键词按字面量匹配，不是正则）
 *   - 重叠词取最长匹配（同位置多关键词命中时按最长者切分）
 *   - 非重叠扫描（命中段不再参与后续匹配）
 */
import type {
  LhHighlightProps,
  LhHighlightSegment,
  LhHighlightSplitOptions,
} from './types'

export { LH_HIGHLIGHT_DEFAULTS } from './types'

/**
 * 归一关键词列表：去空、去重（保留首次出现顺序）、按长度降序
 * （同位置多关键词命中时取最长匹配）。
 */
export function normalizeKeywords(
  keywords: string | string[] | undefined,
  caseSensitive = false,
): string[] {
  const list = Array.isArray(keywords) ? keywords : keywords ? [keywords] : []
  const seen = new Set<string>()
  const out: string[] = []
  for (const kw of list) {
    const trimmed = String(kw ?? '').trim()
    if (!trimmed) continue
    const key = caseSensitive ? trimmed : trimmed.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(trimmed)
  }
  return out.sort((a, b) => b.length - a.length)
}

/**
 * 内容截断：maxLength > 0 且内容超长时截断并追加省略号。
 * 截断在切分前进行（保证省略号位置稳定，不因关键词分布漂移）。
 */
export function truncateHighlightContent(content: string, maxLength?: number): string {
  if (!maxLength || maxLength <= 0) return content
  if (content.length <= maxLength) return content
  return content.slice(0, maxLength) + '…'
}

/**
 * 关键词切分：内容 → Segment[]（普通文本与命中段交替）。
 *
 * 算法：逐位扫描，每个位置尝试最长关键词命中（长度降序保证最长优先）；
 * 命中则产出命中段并跳过该关键词长度，否则累积普通文本。
 */
export function splitByKeywords(
  content: string,
  keywords: string | string[] | undefined,
  opts: LhHighlightSplitOptions = {},
): LhHighlightSegment[] {
  const { caseSensitive = false } = opts
  const text = truncateHighlightContent(content ?? '', opts.maxLength)
  const kws = normalizeKeywords(keywords, caseSensitive)
  if (!text || kws.length === 0) {
    return text ? [{ text, hit: false }] : []
  }

  /** 关键词序号索引（供 Segment.index） */
  const kwIndex = new Map<string, number>()
  kws.forEach((kw, i) => kwIndex.set(caseSensitive ? kw : kw.toLowerCase(), i))

  const lower = caseSensitive ? text : text.toLowerCase()
  const segments: LhHighlightSegment[] = []
  let plain = ''
  let i = 0
  while (i < text.length) {
    let matched: string | null = null
    for (const kw of kws) {
      const needle = caseSensitive ? kw : kw.toLowerCase()
      if (lower.startsWith(needle, i)) {
        matched = kw
        break
      }
    }
    if (matched === null) {
      plain += text[i]
      i += 1
      continue
    }
    if (plain) {
      segments.push({ text: plain, hit: false })
      plain = ''
    }
    segments.push({
      text: text.slice(i, i + matched.length),
      hit: true,
      keyword: matched,
      index: kwIndex.get(caseSensitive ? matched : matched.toLowerCase()),
    })
    i += matched.length
  }
  if (plain) segments.push({ text: plain, hit: false })
  return segments
}

/** 统计命中段数（供无障碍 / 文案使用） */
export function countHighlightHits(segments: LhHighlightSegment[]): number {
  return segments.filter((s) => s.hit).length
}

/** 根类名：lh-highlight（保留修饰位，如整段无命中时不加修饰） */
export function getHighlightClassNames(opts: {
  hasHits?: boolean
} = {}): string[] {
  const classes = ['lh-highlight']
  if (opts.hasHits === false) classes.push('lh-highlight--plain')
  return classes
}

/** 无障碍标签兜底：自定义优先，否则取内容前 40 字符摘要 */
export function getHighlightAria(
  label: string | undefined,
  content: string | undefined,
): string {
  if (label) return label
  return (content ?? '').slice(0, 40)
}

/** Props 契约归一（供各端读 Props 后统一调用） */
export function resolveHighlightProps(
  props: LhHighlightProps,
): Required<Pick<LhHighlightProps, 'content'>> & {
  keywords: string | string[] | undefined
  caseSensitive: boolean
  maxLength: number | undefined
} {
  return {
    content: String(props.content ?? ''),
    keywords: props.keywords,
    caseSensitive: props.caseSensitive ?? false,
    maxLength: props.maxLength,
  }
}
