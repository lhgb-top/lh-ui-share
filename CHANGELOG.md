# @lh-ui/share

## 0.6.0

### Minor Changes

- 新增 `core/{navbar,tabbar,action-sheet,notice-bar,barcode}` 五件纯逻辑（批次 4 移动导航与编码族）+ 对应 `styles/` 与 locales ariaLabels 五键（10 语言镜像）：

  - **navbar**：`resolveNavbarProps`（placeholder 默认跟随 fixed）、`hasNavbarLeft/Right` 侧位存在性判定、`getNavbarClassNames`（--fixed/--borderless）、`getNavbarAria`；与原生血脉 D17 navbar 契约对齐（title / leftText+leftIcon / rightText+rightIcon / bordered）
  - **tabbar**：`clampTabbarIndex` 激活下标钳制、`formatTabbarBadge`（数字 >99 → 99+、true/未传+dot → 圆点标记）、`getTabbarItemClassNames/--active/--disabled`、`getTabbarItemAria`（「当前{text}，第 n 项」）、`tabbarPlaceholderHeight`；不集成路由（DEV-F1 先例，只抛 select）
  - **action-sheet**：`groupActionSheetItems` 相邻同 key 分组（组间分隔线）、`isActionSheetItemEnabled` 禁用语义、`canCloseActionSheet`（maskClick/escape，对齐 dialog canClose 口径）、`showActionSheetCancel`（空串隐藏）、`--visible/--safe-area` 类名
  - **notice-bar**：`splitNoticeLines` 多行拆分滤空、`shouldRollNotice`（mode=none 或未溢出不滚）、`noticeRollDurationMs`（时长 = (内容宽+容器宽)/速率，向上取整，0 除守卫）、`noticeLoopText` 无缝循环复制（含 `\u00A0` 间隔）、--rollable/--closeable 类名
  - **barcode**：CODE128（A/B/C 子集自动择优 + 起始符 103/104/105、切换 99/100/101、加权和 mod 103 校验位、终止符 13 模块；Set A 控制字符 0-31 → 值 64-95）+ EAN-13（12 位补校验位 / 13 位校验失败抛错、L/G/R 三表 + 首位奇偶结构、三段守护条）；`encodeBarcode` 统一入口（含静区）+ `barcodeToSvgPath` / `drawBarcodeToCanvas` / `countBarcodeDarkModules` 渲染收口（与 qrcode 同构）；单测 31 例，encodeCode128 非法输入前置守卫防死循环
  - 与两个公开参考实现逐模块位交叉验证：jsbarcode@3.11.6（npm tarball cache）**29 组全绿**（21 CODE128 + 8 EAN13）；校验位加权口径另经 zint-wasm（Zint C 库）SVG 模块位互证；长期对照脚本沉淀 `scripts/crosscheck-barcode.cjs`

- 新增 `core/circle-progress` 纯逻辑：环几何换算（`getCircleRadius` / `getCircleCircumference` / `getCircleDashArray` / `getCircleRotation` / `getStartRadians` / `percentToSweepAngle`）、SVG 弧线 path（`getArcPath`）、颜色归一（`resolveCircleColors` 支持单色与渐变色组）、文案（`formatCircleText`）、类名与无障碍（`getCircleProgressClassNames` / `getCircleProgressAria`，复用 progress 的 `clampPercent` / `formatPercentText` / `getProgressAria` 同源口径），以及 canvas 2d 绘制收口（`drawCircleTrack` / `drawCircleArc`，供 web 与三小程序端同构消费）；与 `styles/circle-progress`（BEM `lh-circle-progress`，SVG `__svg/__track/__arc/__text` + `--no-text`，轨道走 `--lh-bg-color-disabled` 令牌）。
- 新增 Countdown 组件 core 与样式（新组件族批次 3 打样，全血脉首件）：

  - **core**（`src/core/countdown/`）：`splitDuration`（时长拆分，负值/非法值归零）、
    `parseCountdownFormat`（令牌 DD/HH/mm/ss/S 长令牌优先解析，未识别字符并入字面量段）、
    `formatCountdown`（无 DD 时 HH 承载总小时数可超 24、S 毫秒三位补零）、
    `computeRemaining`（墙钟差值 + 钳制 ≥0，后台切换不漂移）、
    `getCountdownClassNames` / `getCountdownAria`（role=timer + 可达名称兜底格式化文案）
  - **styles**（`styles/countdown/`）：tabular-nums 等宽数字防抖版，令牌段
    `__value` / 分隔字面量段 `__sep`，禁用态灰化，focus-ring mixin 接入
  - 单测 `tests/unit/core/countdown.spec.ts` 6 例全绿；各 UI 库（plus / vue2 / react /
    uniapp / wxapp）已按各自流水线接线（见各仓 changeset）

- 新增 `core/ellipsis` 纯逻辑（`clampEllipsisRows` / `normalizeEllipsisPosition` / `resolveEllipsisExpanded` / `truncateMiddle` / `truncateEnd` / `shouldRenderEllipsisAction` / `getEllipsisClassNames` / `getEllipsisClampStyle`——`--lh-ellipsis-rows` CSS 变量 / `getEllipsisAria`）与 `styles/ellipsis`（BEM `lh-ellipsis`，`__text` 走 `-webkit-line-clamp: var(--lh-ellipsis-rows)`，`--middle` 单行 JS 截断、`--expanded` 释放截断、`__action`）。十语言包新增 `ellipsis.expand` / `ellipsis.collapse` 键。
- 新增 `core/floating-panel` 纯逻辑：锚点几何（`anchorToPx` 数值/百分比混合换算、`normalizeAnchors` 升序去空回退默认 `[60, '40%']`）、吸附换算（`nearestAnchorIndex` 最近锚点并列取较低、`resolveSnapIndex` 松手吸附）、`clampPanelHeight` 高度钳制、`computeDragHeight` 拖拽中跟手换算（向下拖降低/向上拖升高）、`anchorHeightAt` 档位高度（越界守卫）、类名与无障碍（`getFloatingPanelClassNames` / `getContentDraggableClass` / `getFloatingPanelAria`）、`resolveFloatingPanelProps`（contentDraggable true / safeAreaInsetBottom true / disabled false 默认值补齐）；与 `styles/floating-panel`（BEM `lh-floating-panel`，fixed 底部面板 + `__header` 拖拽把手区 + `__handle` 指示条 + `__content` 滚动容器 + `--dragging` 关过渡 / `--disabled` / `--safe-area` 修饰）。
- 新增 `core/highlight` 纯逻辑：`splitByKeywords`（关键词切分 → Segment[]，大小写归一、正则元字符转义、重叠词取最长匹配、非重叠扫描）、`normalizeKeywords`（去空去重 + 长度降序）、`truncateHighlightContent`（maxLength 截断追加省略号）、`countHighlightHits`、`getHighlightClassNames`（`lh-highlight` / `--plain` 修饰）、`getHighlightAria`、`resolveHighlightProps`，与 `styles/highlight`（BEM `lh-highlight`，`__mark` 走 `--lh-warning-color` 令牌的透明底加粗形态）。
- 新增 `core/image-preview` 纯逻辑：下标换算（`resolveImagePreviewIndex` 循环取模回绕 / 非循环钳制）、`getPrevIndex` / `getNextIndex`（边界返回 -1）、`isPreviewOpen`（modelValue < 1 = 关闭态哨兵 `LH_IMAGE_PREVIEW_CLOSED`）、缩放钳制 `clampScale`、拖拽边界 `clampPan`（图片放大后不露边缘）、`getImagePreviewClassNames`（`lh-image-preview` + `--visible`）、`getImagePreviewIndexText`（「1 / 5」）、`getImagePreviewAria`、`resolveImagePreviewProps`（images 去空字符串化 + 默认值补齐：loop/showIndex/swipeDuration 300/closeOnPressOverlay/showClose/minZoom 1/maxZoom 3）；与 `styles/image-preview`（BEM `lh-image-preview`，遮罩 `__overlay`、手势载体 `__wrapper`、`__image`、`__index`、`__close`、桌面翻页 `__nav--prev/next` + 窄屏手势接管）。
- 新增 `core/index-bar` 索引栏纯函数（新组件族批次 1 收尾件）：

  - `resolveActiveIndex(groups, scrollTop, stickyOffsetTop)` scroll-spy 激活
    分组换算（吸顶偏移计入阈值）
  - `hitIndexBar(indexList, y, rect)` 触摸侧栏换算命中索引（越界 / 零高度 /
    空表返回 null，端侧保留上一命中）
  - `normalizeIndexList`（未传走 A-Z 26 项，空数组保留渲染无侧栏）、
    `isActiveIndex`、`getIndexBarClassNames` / `getIndexBarItemClassNames` /
    `getIndexBarAnchorClassNames`、`getIndexBarAria`
  - 配套 `styles/index-bar/`（侧栏 / 索引项 / 分组头吸顶 / 条目 / 提示气泡，
    令牌 `--lh-index-bar-sidebar-width` 等）
  - core 单测 25 例（core 单测唯一一份）

- 新增 `core/qrcode` **自研纯 JS QR 编码器**（零第三方依赖，版本 1-40 全支持、四纠错级别、8 掩码惩罚择优、Reed-Solomon over GF(256)、UTF-8 字节模式、格式/版本信息 BCH）：`encodeQrcode`（矩阵主入口）、`getQrcodeByteCapacity` / `recommendQrcodeVersion`（容量换算，ISO 表口径）、`normalizeQrcodeLevel/Version/Mask`、`utf8EncodeQrcode`（无 TextEncoder 环境可用）、`qrcodeToSvgPath`（web 三端 SVG 渲染）、`drawQrcodeToCanvas`（三小程序端 canvas 消费）、`countQrcodeDarkModules`；与 `styles/qrcode`（BEM `lh-qrcode`，`__svg/__canvas/__img`，尺寸由 `--lh-qrcode-size` 变量驱动，默认 120px）。编码器已与两个公开参考实现（Project Nayuki MIT / qrcode-generator MIT）逐模块交叉验证：28 组 v1-v16 矩阵 + 4 组高版本（至 v36）全部位级一致，含多块交织与多对齐场景。

  > 参考来源仅用于验证与表格核对（ECC 码字表/块数表、对齐位置公式取 ISO/IEC 18004 附录），实现为本仓自研。

- 新增 `core/search` 纯函数 + `styles/search` 样式源（新组件族批次 1 第三件）：

  - **core**：`createSearchThrottle`（trailing 防抖合并，push/flush/cancel）、
    `isSearchSubmitKey`（Enter 判定）、`clampSearchValue`（复用 input 的
    clampString）、`getSearchClassNames`（形状 / 聚焦 / 禁用 / 只读修饰）、
    `shouldShowSearchClear`（clearable + 有值 + 可交互）、`shouldShowSearchCancel`
    （非空文案才渲染）、`getSearchAria`（label > placeholder > 值兜底）
  - **styles**：`styles/search/index.scss`（BEM lh-search：prefix / input /
    clear / action 四区 + round/square 形状 + 聚焦/禁用/只读修饰 + focus-ring）
  - core 单测 13 例（防抖合并 / flush / cancel / 非法窗口回退 / 派生纯函数）

- 新增 `core/signature` 纯逻辑：笔迹平滑（`drawSmoothSegment` / `drawStroke` 二次贝塞尔插值 + 点重采样 `dedupePoints` 去抖动）、`drawSignatureGuideline`（画布 2/3 处基准虚线）、`isCanvasBlank`（像素空白判定，支持背景色参照）、快照操作（`pushStroke` / `undoStroke` / `isSnapshotEmpty` / `redrawSnapshot`，undo 与跨端重绘）、`toSignaturePoint`（事件坐标 → 画布坐标系换算，供各端触控映射收口）；与 `styles/signature`（BEM `lh-signature`，`__canvas`、`__placeholder` 空态文案、`--disabled` / `--eraser` 修饰，touch-action:none）。
- 新增 `core/watermark` 水印纯函数（新组件族批次 2 首件）：

  - `splitWatermarkLines`（多行拆分）、`estimateWatermarkTextSize`
    （无 canvas 场景的文本尺寸估算，字符宽度比 0.62 / 行高比 1.5）
  - `computeWatermarkTile`（内容尺寸 + gap → 平铺 tile 尺寸与
    background-size/position，1px 下限）
  - `shouldRenderWatermark`（disabled / 内容双缺判定）、
    `getWatermarkClassNames` / `getWatermarkLayerClassNames` /
    `getWatermarkLayerStyle` / `getWatermarkFont`、`LH_WATERMARK_DEFAULTS`
  - 新增 `layoutWatermarkCells`：容器尺寸 + tile → 覆盖网格单元位置列表
    （uniapp / wxapp / alipay 端 CSS 网格平铺形态的真源，平台差异登记）
  - 配套 `styles/watermark/`（平铺层 / 网格单元 / 单元文本 / 图片）
  - core 单测 17 例

- ### 新增 core/chart：跨端统计图纯函数底座

  框架无关的图表计算层（`src/core/chart/`），几何产出同时服务 web 端 SVG
  渲染与各端 canvas 渲染（render.ts 另提供 createElementNS 的命令式渲染
  引擎，createChart(container, options) 即 ECharts 式薄 API）：

  - **数据契约**：`LhChartData { labels, series[] }`（uCharts 同构形态）；
    `normalizeSeries` 清洗（NaN→0、长度按类目对齐、空系列过滤、originIndex
    保色位稳定）。
  - **刻度**：d3 同款 nice-number 步长（1/2/5×10ⁿ）；`niceScale` /
    `createLinearScale` / `getChartScale`；柱状 / 面积强制含 0 基线。
  - **几何**：`getBarGeometry`（分组并排、正负值锚 0 基线）、
    `getStackedBarGeometry`（类目单柱逐层累加）、`getLineGeometry`（折线 /
    单调三次贝塞尔平滑，Fritsch–Carlson 防过冲；pathLength 供描画动画）、
    `getAreaGeometry` / `getStackedAreaGeometry`（面积带向 0 基线垂落闭合、
    堆叠层顶线=下层底线）、`getPieGeometry`（pie / donut 复用，12 点方向
    起笔顺时针，单扇区 100% 退化为整圆路径）。几何体 `path` 字段为 SVG
    path 字符串——canvas 端经 Path2D 直接消费，与 web SVG 同源。
  - **命中检测**：`hitTestBar` / `hitTestLine` / `hitTestPie`（极坐标环带
    镂空），触摸 / 悬浮 tooltip 的纯函数前置。
  - **色板令牌**：`--lh-chart-series-1…6`（+ axis / grid / tooltip / legend /
    empty 系列令牌，明色 / 暗色双写），`getChartPalette` 返回 token 字符串——
    颜色解析交给 CSS 级联，明暗主题与预设自动联动。
  - **类型常量**：`LH_CHART_TYPE_CONST`（bar / line / area / pie / donut）、
    `LH_CHART_DONUT_INNER_RATIO`。
  - **其他**：`formatChartValue`（两位去尾防浮点噪声）、`isChartEmpty`、
    `getChartClassNames`、`getChartAria`。
  - **locale**：新增 `chart.empty` / `chart.ariaLabel` / `chart.loading`（十语言包同步；引擎本身不引 locales，文案由各端 UI 层经 `createChart` options 传入）。

### Patch Changes

- f57167f: styles/color-picker 补 `.lh-color-picker__clear` 清除按钮段（clearable 且已有值时的触发器内清除钮，与 autocomplete__clear 同风格：圆形透明底 + 次要色 hover 加深）。此前 plus 的 SFC 引用了该类但样式源缺失，按钮裸奔；uniapp 端 color-picker 组件落地（对齐 plus 同构契约）同样需要。
- f57167f: docs 站补齐 7 个组件的共享层文档页：autocomplete / color-picker / input-tag / mentions（表单）、link / text（基础）、result（反馈），每页 9 语言全量镜像（根目录中文真源 + en/zh-TW/ja/ko/es/ar/fr/ru 八镜像，共 63 个 mdx），astro.config.mjs sidebar 同步登记 7 条目（含 9 语言 translations）。页面内容对齐 src/core 真源：函数表、类型定义、aria 属性包语义、FnPlayground 演示。
- 移除 `core/highlight/logic.ts` 中未被使用的私有函数 `escapeRegExp`
  （切分算法改用 `startsWith` 字面量匹配后遗留的死代码，被 react 仓
  typecheck 的 noUnusedLocals 门禁拦截）。无 API 与行为变化。
- f57167f: locales 十语言包为 autocomplete / mentions 补 `label` 键（各语言译文），供 uniapp 端组件的 aria-label 取值（`lhlocale.t('autocomplete.label', ...)`）；此前 0.5.0 批次漏了这两个可达性名称键，uniapp 的 locale 键门禁会报缺键回退。

## 0.5.0

### Minor Changes

- Input 支持 label 位置切换（labelPosition）：core 新增 `LhInputLabelPosition` 类型（`float` 默认 / `top` / `bottom` / `left` / `right`）与纯函数 `isInputLabelFloating`、`getInputLabelClassNames`、`getInputWrapperModifiers`，浮动判定（Material 3 floating label 口径：聚焦或有值浮起、有值失焦不回落）收敛到 core，各 UI 库不再各自硬编码。styles 新增 wrapper 五档位置修饰类（`--label-float/top/left/right/bottom`，静态位置零 `:has` 依赖、WXSS 可直接消费）与 form-item 的 `--left`/`--right`/`--bottom` 修饰类（`left`/`right` 沿 Element Plus 文字对齐口径，`bottom` 为新增位置档）。
- 7d0259f: share 语言包补齐四种语言并完善现有翻译：

  - 新增 `zh-TW` / `es` / `ar` / `ru` 四个语言包（`src/locales/lang/`），`LhLocaleType` 与 `constants` 同步扩展
  - `locale.ts` 注册新语言，语言列表注释由骨架标记改为「已完整翻译」
  - `de-DE` / `en-US` / `fr-FR` / `ja-JP` / `ko-KR` 现有语言包翻译补全
  - `tests/unit/locales.spec.ts` 扩展覆盖：各语言包键集合一致、注册表与导出同步

- # 新增四个组件的共享层（core 纯函数 + BEM 样式 + 单测）
  - **link**：`getLinkClassNames` / `getLinkAria`（类型 / 下划线三态 / 禁用，白名单校验收口）
  - **text**：`getTextClassNames` / `getTextTag` / `getEllipsisRows` / `getEllipsisStyle` / `getTextAria`（h1~h6 / p / caption 八级排版 + 语义色 + mark/code/ellipsis/copyable 修饰）
  - **autocomplete**：`filterSuggestions`（包含匹配 / 大小写开关 / trim / 自定义 matcher）/ `getAutocompleteOptionId` / `getAutocompleteTriggerAria` / `getAutocompleteListboxAria` / `getAutocompleteOptionAria` / `getAutocompleteOptionValue`
  - **mentions**：`getMentionContext`（光标上下文解析：邮箱伪前缀排除，CJK 不误判）/ `insertMention` / `getMentions`（文本反解）/ `filterMentionOptions` / 三个 aria 构建器
  - styles：<name>/index.scss 各一份（BEM `lh-*`，令牌 `var(--lh-*, fallback)` 驱动）
  - locales：十语言补 autocomplete / mentions / text 词条
  - core 单测 4 份（覆盖白名单降级、行数钳制、邮箱伪前缀、自定义前缀等边界）

- # 新增三组件 core 纯逻辑与样式（配合 lh-ui-plus 新组件批次）
  - **color-picker core**：颜色模型互转纯函数（`hexToRgb` / `rgbToHex` / `rgbToHsv` / `hsvToRgb` / `parseColorString` / `formatColor`）、通道 / 色相 / 透明度钳制（`clampColorChannel` / `clampColorHue` / `clampColorAlpha`）、`isSameColor` 感知比较、容器类名；配套 `styles/color-picker`（触发器三档尺寸 + 面板：饱和度板 / 色相滑杆 / 透明度棋盘格 / hex 输入 / 预设色板）
  - **result core**：四状态映射（`LH_RESULT_STATUS_CONST`）、状态默认图标名（`check` / `warning` / `error` / `info`）、`getResultClassNames` 与自定义图标回退（空串 = 不显示图标）；配套 `styles/result`
  - **input-tag core**：`insertInputTag`（trim / 去重 / `max` 上限拦截，不可变更新）、`removeInputTag` / `removeLastInputTag`（Backspace 语义）、`isInputTagTriggerKey`（enter / space / comma）；配套 `styles/input-tag`
  - **locale**：十语言包新增 `colorPicker.label` / `inputTag.label`（ariaLabels 另增 `saturation` / `hue` / `alpha` / `removeTag`），键树镜像 zh-CN 校验保持绿
  - 续完既有 WIP：text / link / autocomplete / mentions 的 core 与 scss（原为未提交半成品，本轮补齐注册、单测与封装）

- 4cf960e: # 组件样式支持 RTL：物理方向声明改为逻辑属性

  为支持阿拉伯语等从右向左语言，`styles/` 中所有方向相关声明改用 CSS 逻辑属性，
  `dir="rtl"` 下布局随阅读方向自动镜像。规范见 `docs/i18n/glossary.md` §4.1，
  例外登记簿见 `_work/rtl-exceptions.md`。

  ## 改造范围（17 个组件样式）

  button、form、date-picker、time-picker、message、progress、tag、descriptions、
  cascader、input-number、steps、badge、dialog、select、slider、input、switch
  的方向相关声明，统一改为 `margin-inline-*` / `padding-inline-*` / `border-inline-*` /
  `inset-inline-*` / `text-align: start|end` / 逻辑角圆角（`border-start-start-radius` 等）。

  - 变换驱动的位移（badge 角标缩放、switch 滑块滑动）新增 `[dir='rtl']` 覆盖块翻转，
    LTR 行为完全不变
  - tooltip / popover / popconfirm 的箭头定位与 popper 的 JS 数学耦合，按已登记例外保留物理值
  - drawer `--left/--right`、notification 四角等 API 语义方位保留物理值（例外第二类）
  - 全幅拉伸（`left: 0; right: 0`）、`left: 50%` 居中等方向无关形态保留物理值（例外第四类）

  ## 顺带修复

  `switch/index.scss` 的 `&--small &--checked` 与 `&--large &--checked` 编译为后代选择器
  （`.lh-switch--small .lh-switch--checked`），而两修饰符实际在同一根元素上，永不匹配——
  small / large 档位的滑块位移（14px / 22px）此前一直退化为基础 18px。改为复合选择器后
  各尺寸位移生效。

### Patch Changes

- 061bc00: # 家族协议统一为 Apache-2.0

  - LICENSE 由 MIT 替换为 Apache License 2.0（家族十仓统一开源协议）
  - `package.json` 的 `license` 字段同步改为 `Apache-2.0`

- # core 逻辑 bug 修复批次（双血脉全面审计）
  - **time-picker `parseTime` 位置依赖解析错位【P1】**：原实现按 format 里的 token 下标切输入串，用户手输个位数小时（`9:30:00`）时后续 token 整体错位、仍能 parseInt 出合法数字，静默返回错误时间（9:30 → 9:00）。改为按分隔符结构整体匹配（token 各自 `(\d{1,2})`），结构不匹配一律返回 null
  - **avatar `isImageSource` 误判裸相对路径【P1】**：`me.png`、`icon/avatar.png` 这类合法 HTML 相对文件名被判为不可用、静默降级文字头像。补图片扩展名分支（允许尾随 ?query/#fragment）
  - **pagination `siblingCount` NaN 穿透【P1】**：`Math.max(0, NaN)` 仍为 NaN，窗口收缩算法全部比较恒 false，500 页会一次性渲染全部页码。改走 `sanitizeNumber`（与 clampPage / getPageCount 同口径）
  - **virtual `computeRange` overscan 未净化**：负数 / 小数 overscan 导致跳过可见行或白屏。与 `findVirtualRange` 统一为「取整 + 非负 + 非有限回退默认值」
  - **virtual-list `patchMeasuredSize` defaultSize 未净化**：非法 defaultSize + 实测 NaN 时沿 offset 链污染整条偏移链，二分查找全部退化。与 `buildVirtualItems` 同口径守卫
  - **popper `shift` 语义澄清（不改行为）**：安全网对交叉轴的无条件钳制是既有契约（`popper.spec`「clamps the high side」回归测试编码：flip/shift 全关时超宽弹出层仍不许整体探出视口）。为 `shift` 选项与安全网补文档说明——`shift:false` 只豁免主动夹回段，不代表「允许弹层整体飞出视口」
  - **cascader `searchNodes` 就地 mutate 入参数组**：内部改用新数组累积，入参 `results` 仅作初始累积合并（返回新数组）
  - **focus-trap `setInertOutside` 返回值契约**：无 body 分支返回豁免清单而非空数组（与 @returns「被加锁的节点」矛盾），统一为 `[]`
  - **`resolveDelay` 兑现注释承诺的非负钳制**：`showAfter: -500` 等负延迟原样返回
  - **loading `resolveLoadingTarget` 补 SSR 守卫**（与同文件 `isLoadingFullscreen` / `ensurePositioned` 一致）
  - **notification `getNotificationIconName` 非法 type 兜底 info**（与 `groupNotificationsByPosition` 脏数据处置一致）
  - **segmented `moveSegmentedIndex` 全禁用兜底**：内核返回 -1 时回退当前下标（兑现「无可用项返回当前」文档）

- # core 性能与校验修复批次

  ## tree 性能重构（O(depth × n) → O(n)）
  - 新增 `buildParentIndex(roots)`：一次性构建 key → 父节点索引（含全部层级，循环引用保护），供逐层回溯场景复用
  - `toggleCheckKeys` 的祖先回溯从「每上一层 findParentNode 全树扫描」改为走索引：深树下单次勾选 O(depth × n) → O(n)
  - `getNodeCheckState` 的 `checkedKeys.includes` 线性查找改为入口转 Set：千键级联勾选下每个父节点的渲染从 O(leaves × checkedKeys) 降到 O(leaves)
  - `flattenTree` / `getDescendantKeys` / `findTreeNode` / `collectCheckableLeafKeys` / `collectLeafKeys` 的递归判重从「每层 `new Set(seen)` 复制祖先链」改为单 Set 沿链 add / 返回后 delete（语义等价、省去 O(depth) × 每层拷贝）
  - 补深链（50 层）+ 千键宽树的正确性/性能回归用例
  - 行为零变化：全部 26 项 tree 既有断言不变

  ## 校验与格式化
  - **table `getStickyOffsets`**：无有效宽度的固定列不再赋 sticky 偏移（兑现既有「不参与偏移」注释——此前照常赋 0 会让相邻固定列都钉在 left:0 重叠）
  - **cascader `normalizeCascaderNodes`**：源数据缺 value 字段（或别名）时，dev 环境输出警告——缺 value 的节点会带着 undefined 流进依赖值唯一性的展开/回显/emit 逻辑
  - **statistic 科学计数法**：`|x| ≥ 1e21` 时 `toFixed` 按规范返回指数记数（"1e+21"），此区间不再做 toFixed 格式化，数值与科学计数法字符串原样返回（纯数字大数仍走 formatBigString 全字符串路径）
  - **popper `shift` 语义澄清**：交叉轴安全网的无条件钳制是既有契约（popper.spec「clamps the high side」回归测试编码），补 `shift` 选项文档说明——`shift:false` 只豁免主动夹回段

- core 纯逻辑健壮性修复批（审计低优收尾）：

  - `input`：`isInputLabelFloating` / `getInputWrapperModifiers` 对 `value` 同时校验 `null` 与 `''`——react / uni 挂载前 `state.value` 可能为 `undefined`，旧逻辑 `!== ''` 误判为"有值"导致标签错浮起；补单测（undefined → 不浮起 / 不输出 `--has-value`）。
  - `tabs` `getNameAfterRemove`：JSDoc 显式声明契约「records 须为移除前的列表」（内部 `names.indexOf(removedName)` 假设被移除项仍在表中，当前四端调用方均正确，属语义澄清不改行为）。
  - `form` `validateFormField`：必填规则无 `message` 且调用方未传 `requiredMessage` 时增加 dev 警告（core 无文案红线下不内置兜底文案，四端 UI 层均已透传 `t('form.required')`）。
  - `upload` `normalizeUploadAccept`：数组形态补净化（过滤非字符串与空串），与字符串形态同口径；`['.png', undefined]` 不再在 `isFileRejected` 抛 TypeError。
  - `cascader` types：`emitPath` 注释明确「多选固定输出末级值数组，仅对单选生效」（不改行为）。

- CSS 按需注入优化（方向 B 落地）：`build:styles` 组件编译循环新增后处理，为每个组件另写 `dist/<name>/style-standalone.css` 净样式产物——剔除内嵌的 `:root { --lh-* }` 令牌块（括号配平定位）、`.lh-sr-only` 公共规则与「no-fallback」标记行。**现有 `style.css` 逐字节不变**，纯新增双轨产物：

  - 组件合计 801.1 KB / 215.2 KB gz → standalone 合计 **228.6 KB / 93.1 KB gz**（省 71.5%，58 组件每件省约 10–13 KB 重复令牌）
  - 使用方先引一次 `@lh-ui/share/theme.css`，再按需引 `@lh-ui/share/dist/<name>/style-standalone.css`；`./dist/*` exports 通配已自动覆盖
  - `css-size-report.mjs` 同步纳入 standalone 列与双轨节流汇总；四端框架库均不消费单组件 dist 产物，既有路径零影响

- f914472: 修复文档站两处问题：

  - 暗色模式整页仍是白底：custom.css 的 `:root` 把背景 / 文本 / 分割线令牌写成明色值，而本文件不分进任何 CSS layer，未分层声明在级联中恒胜过 Starlight 分层声明的暗色令牌。改为把这些明色专属令牌移进 `:root[data-theme='light']`，暗色回落 Starlight 默认暗色盘；与主题无关的主色 / 圆角 / 字体留在 `:root`。
  - 首页 hero 按钮（快速开始 / 主题预设，中英双语）此前以 `/` 开头写成，Astro 的 `base` 不会作用于 hero CTA 与 markdown 正文链接，部署到 `/lhui/share/` 后跳到站点根路径。hero 按钮改为写完整前缀；正文 240 条绝对路径链接由 `astro.config.mjs` 新增的 `basePrefixPlugin` 插件在构建期自动补 base，内容里仍可写绝对路径。
  - 顺带修正主题文档与源码不一致的示例值（中英双语 dark-mode / tokens / overview / customization 六份）：`--lh-bg-color` 暗色 `#14141F` → 源码实际值 `#2A2520`、暗色文本 `#E8E0D8`、边框 `#3A3530`；主色 `#2B5FA6` → `#2B4C7C`、hover `#3D72BC` → `#3D649E`、明色背景 `#FAF6F0`；commands.md 里 dev 端口 4321 → 实际 5180。
  - 重写 tokens.mdx「令牌的分层结构」一节（中英）：原文档编造了一个「基础调色板」中间层（`--lh-blue-6` 等）并声称语义令牌经 `var()` 引用它，实际源码是 SCSS 变量 → 全局 CSS 变量的编译期插值，没有调色板层；第 3 档例子换成真实存在的组件级变量（`.lh-card` 的 `--lh-card-bg` 等）。同步修正 verification.md「EP 调色板」一节（中英）：该检查是 EP 遗留 9 色的黑名单回归护栏，而非「校验颜色落在合法色阶上」。

- f914472: 文档站页脚接入家族统一备案/版权方案（机制见家族 docs/备案资源同步方案.md）：

  - 页脚新增备案行（中文界面展示「版权 | 宁ICP备2024006574号 | [公安图标]苏公网安备32040002010537」，非中文仅版权），数据由工作区根 `scripts/sync-beian.mjs` 从 `lh-feng-mo-workspace` 真源同步到 `docs/.beian/beian.json`，结束年份动态取当前年。
  - 站点差异化入口 `docs/.beian/beian.local.json`（深合并，未覆盖项继续随真源）。

- f914472: 文档站搜索结果图标（favicon）与社交分享图补齐（家族统一整改，机制见家族 docs/SEO提交与曝光指南.md「搜索结果图标」一节）：

  - 品牌图标统一为家族 logo（靛蓝印章 + lh 字标，源 lh-ui-plus/docs/public/logo.svg），栅格化产物（favicon.ico 16/32/48、apple-touch-icon 180、og.png 512）分发到本站静态目录。
  - head 补齐 icon 声明：SVG 主链接 + ICO fallback（供 Bing/Google 等搜索引擎与老浏览器）+ apple-touch-icon；社交卡片补 og:image / twitter:image。

- f914472: 文档站补齐五种语言内容（ko / es / ar / fr / ru 各 95 篇，与中文源 1:1 镜像），加上 W0 的日语站，share 文档站九语言内容齐全：

  - 三段式组件标题按 W4 裁决统一（`<slug> <译名> —— <分类译名>`，分类与 astro.config.mjs 侧栏标签对齐）
  - 相对 import 深度 +1、站内绝对链接带 locale 前缀、`reference/locales` 语言包真实值保留原文等口径已全树校验
  - 同步修复：ar/ru 部分文件 CRLF 行尾归一为 LF、fr 12 篇 frontmatter 单引号标量内直撇号（YAML 解析必崩）改排版撇号、四处跨语言锚点 slug 与 ja 站 cascader 区域 demo 未译

- f914472: 文档站语言切换体验改进：

  - 切换语言由 `window.location.pathname =`（push）改为 `location.replace()`：语言切换被视为「同一页换语言」而非新页面，浏览器回退不再逐语言回退堆积历史条目，back 直达切换前页面。以 Starlight 组件覆盖机制 `components: { LanguageSelect: './src/components/LanguageSelect.astro' }` 实现，覆盖组件内联了 0.42.6 原组件的 `localizedUrl`（该工具未公开导出，升级 Starlight 时需同步对齐原组件）。
  - Starlight `locales` 提取为 `STARLIGHT_LOCALES` 常量并加 `buildStarlightLocales()` 内容门禁：目标语言内容目录 `src/content/docs/<locale>/` 尚不存在时不注册（切换器不展示空内容语言，避免点到无翻译的语言），目录出现后守卫自动失效，无需手工撤销。

- 文档站换用家族新品牌 logo（AIGC 新标，母版存 docs/部署/favicon-src/masters/，机制见家族 docs/SEO提交与曝光指南.md「搜索结果图标」一节）：

  - 旧品牌标（靛蓝印章 + lh 字标 SVG）废止，改用新品牌 logo 的 PNG 栅格体系：logo.png（浅底主标，真透明）/ logo-dark.png（暗底主标，浅色字标透明）/ logo-banner.png（首页横幅）/ favicon.ico 16/32/48 / apple-touch-icon 180 / og.png 512。
  - 导航栏新增品牌 logo 展示（明暗双图自动切换）；favicon head 声明改指 logo.png；og:image / apple-touch-icon 换用新品牌深色方版。
  - 首页 hero 区新增家族统一横幅。
  - empty 组件文档 demo 的占位图随品牌资产迁移（logo.svg → logo.png）。

- 修复发布阻断的两处环境/翻译问题：

  - `scripts/build-styles.mjs` 末尾追加 `process.exit(0)`：本机 Node v24 下 sass 全量编译完成后，进程自然退出的 teardown 阶段触发 V8 fatal（`AllowHeapAllocationInRelease`，exit 134）。产物此时已全部写盘，仅退出码被污染，导致 `pnpm build` 与 `prepublishOnly` 链路误报失败。显式退出绕过 teardown，构建与发版链恢复正常。
  - 补齐 9 个非简中语言包（zh-TW / en-US / ja-JP / ko-KR / es / ar / fr-FR / ru / de-DE）缺失的 4 个 Wave G 文案键：`colorPicker.placeholder`、`colorPicker.inputLabel`、`inputTag.placeholder`、`inputTag.removeTag`。此前 `locales.spec.ts` 的「every registered pack mirrors the zh-CN key tree」断言失败（209 vs 205），补齐后语言包对齐。

- # core 聚合导出补齐 avatar / badge + 回归门禁
  - `src/core/index.ts` 漏挂 `export * from './avatar'` 与 `./badge'`：深路径 `@lh-ui/share/core/avatar` 可用，但根入口 `@lh-ui/share` 静默缺失 `getAvatarClassNames` / `getBadgeClassNames` 等导出，两种消费形态行为分裂
  - `tests/unit/exports.spec.ts` 新增「src/core 聚合导出完整性」双向 diff 门禁：有 `index.ts` 的模块目录必须被导出、每条 re-export 必须对应真实目录，杜绝再次漏挂

- f914472: 修复文档站两处构建阻断：

  - ja 版 `theme/presets.mdx` 正文里的裸 `<style>` 标签未加反引号，MDX 解析成未闭合 JSX 标签导致构建失败（`Expected a closing tag for <style> before the end of paragraph`）。其他语言同句均为 `` `<style>` ``，仅 ja 漏了。
  - `docs/src/components/LanguageSelect.astro` 文件开头缺少 `---` frontmatter 栅栏（注释直接开头），导致整个 frontmatter 处于未闭合状态、astro 编译报 `Unexpected token`。Astro 要求开头栅栏在文件绝对起始位置（修复方式：栅栏置于首字符，注释随入 frontmatter 内部）。

- f914472: 修复文档站两处法/西语言页面问题：

  - `fr/core/popper.mdx`：frontmatter `description` 是单引号 YAML 标量，其中的 `l\'axe` 写法对 YAML 无效（单引号串的正确转义是重复一次引号 `''`），astro 解析 frontmatter 直接失败。改为 `l''axe`。
  - `fr/components/basic/card.mdx`、`fr/components/basic/empty.mdx`：同类问题——单引号串内含未转义的 `l'interactivité` / `l'image`，改写为 `''`。
  - `es/development/commands.md`：代码围栏信息串写成了 ` ```bash# 注释…`，astro-expressive-code 把 `bash#` 当语言名找不到，退化成 txt 并告警；注释移入代码块内部。

- f914472: 修复文档站非根语言（zh-TW / ja）页面构建失败：mdx 中 `FnPlayground` / `TokenTable` / `LocaleInspector` / `PresetPreview` 等组件的相对导入沿用了根语言的 `../` 级数，但 locale 目录比根语言深一级，路径全部解析到不存在的 `content/components/`。

  - `zh-TW/components/**`（56 份）：`../../../../components/` → `../../../../../components/`
  - `zh-TW/{core,theme,reference}/**` 与 `ja/core/**`：`../../../components/` → `../../../../components/`
  - en 语言此前已修正，本次未改动；根语言不受影响

- 4cf960e: 修复 `styles/switch/index.scss` 两个复合修饰符选择器在 dart-sass 下的编译失败：

  - 原写法 `&--small&--checked` / `&--large&--checked` 中 `&` 出现在复合选择器中间，dart-sass 报「"&" may only used at the beginning of a compound selector」，react 文档站直接编译 SCSS 时构建失败。
  - 改为 `&--small.lh-switch--checked` / `&--large.lh-switch--checked`（第二段修饰符写全类名），并修正内部嵌套：原 `&__core::after` 会拼成永不匹配的 `.lh-switch--checked__core::after`，改为后代选择器后输出为预期的 `.lh-switch--small.lh-switch--checked .lh-switch__core::after`，与文件末尾 RTL 块的手写形式一致。
  - 注意：dist/ 里的旧产物仍是更早的错误形式（`.lh-switch--small .lh-switch--checked__core::after`，永不命中），需重跑 `pnpm build:styles` 重新生成——这同时修复 small/large 档 switch 勾选后滑块位移退化为基础 18px 的运行时 bug。

- locale 使用键门禁 + CSS 体积台账工具链：

  - 新增 `scripts/collect-used-locale-keys.mjs`：收集源码里 `t()` / `tm()` 字面量键（纯 JS，经 `createRequire` 加载以绕开 vite 对仓外路径的模块图拦截），配套导出 `collectLocaleLeafKeys` / `findMissingKeys`。四端 UI 库测试新增门禁用例（plus / vue2 / react / uniapp 的 locale spec）：**本仓使用的键 ⊆ share zh-CN 叶子键**，是 S-23 类「语言包漏键导致非中文语言回显中文 fallback」的根本防线；兄弟仓不存在时（CI 单仓 clone）自动跳过。
  - share 侧新增 `tests/unit/scripts/collect-used-locale-keys.spec.ts` 自检：脚本可加载、目录跳过、叶子键展平正常，并守护 **share/src 自身不出现 `t()` 调用**（core 无文案红线）。
  - 新增 `scripts/css-size-report.mjs`：测量 `build:styles` 产物的原始 / gzip 字节并排序，`--json` 出机器可读格式。基线落盘见 docs/share/share包计划.md「CSS 体积基线（2026-11-03）」：全量 822 KB / gzip 50 KB；**单组件产物 71% 为重复内嵌的 `:root` 令牌块**（58 组件合计 801 KB 中约 572 KB 重复），是后续按需注入优化的首选课题（本期只测量不优化）。

- # 十语言包补齐 8 个组件文案键

  补齐各 UI 库组件实际消费、但语言包未收录而永远走中文 fallback 的文案键（切到任意非中文语言仍显示中文）：

  - `dialog.confirm` / `dialog.cancel` / `dialog.ariaLabel`（对话框确定/取消按钮与无障碍名）
  - `input.clear`、`select.clear`（清除按钮）
  - `select.filter` / `select.empty`（选择器筛选占位与空态）
  - `cascader.filter`（级联筛选占位）

  译法与各语言包既有 `popconfirm`/`datepicker` 同名键保持一致；uniapp 仓 `adapter/locale.ts` 的 6 键 `add()` 过渡副本随之拆除（UI 库不再持有文案副本）。

- # 新增 shared/scroll-lock：元素滚动锁引用计数

  弹层族（dialog / drawer / loading 服务）此前各自快照 `target.style.overflow` 再写 `hidden`、关闭时写回快照——两个弹层先后打开都锁同一个 body 时，先开者先关会提前解锁（后开者仍显示但页面可滚动），或后关者按过期快照 `'hidden'` 写回导致 body 永久锁死。

  - 新增 `lockScrollTarget(target)` / `unlockScrollTarget(target)` / `scrollLockCount(target)`：模块级 `Map<target, {count, original}>`，**首个锁记录原始 overflow、引用数归零才真正还原**；无 DOM 环境 no-op；空串 original 用 `removeProperty` 还原
  - `src/core/shared/index.ts` 聚合导出；新增 6 项单测覆盖双持有者、嵌套、多 target、no-op 场景
  - 四端弹层族（plus dialog/drawer/loading、vue2 dialog/drawer/loading、react dialog/drawer/loading、uniapp adapter）均改引本模块，详见各仓 changeset

- # styles 令牌化扫尾 + getInputStyle 标 deprecated

  ## 令牌化（视觉零变化——fallback 值与令牌当前值逐字相等）
  - 33 个组件 scss 的 **87 处** `font-size: Npx` / `gap: Npx` 硬编码改引令牌：`font-size: var(--lh-font-size-{extra-small|small|base|medium}, Npx)`、`gap: var(--lh-spacing-{xs|sm|md|base}, Npx)`。此前这些字面量绕过 `--lh-font-size-*` / `--lh-spacing-*` 令牌（令牌早已定义却未被消费），主题自定义对它们无效
  - 5 处特化阴影按 card 局部令牌模式收敛（声明在组件自身规则内、teleport/搬迁安全）：`--lh-select-dropdown-shadow`、`--lh-table-fixed-left/right-shadow`、`--lh-table-filter-shadow`、`--lh-time-picker-panel-shadow`
  - tooltip 的阴影恰为 `--lh-box-shadow-base` 精确值，直接改引通用令牌

  ## core 双源收敛
  - `getInputStyle` 标 `@deprecated`：尺寸映射已由 SCSS `.lh-input--<size>` 类（带 `--lh-control-height-*` 高度令牌 + `--lh-font-size-*` 字号令牌）承载，JS 内联字面量会覆盖 CSS 类、令主题覆盖失效。函数保留仅为存量消费方（wxapp 内联样式）兼容；plus / vue2 的死代码消费已随之移除
  - 非标准值保留不改：avatar 的 24~56px（头像尺寸语义）、badge/tag 的 11px、gap 2/6/10/14（非标准间距刻度）——映射最近令牌会改变视觉，留待令牌刻度扩展时再定

## 0.4.1

### Patch Changes

- # date / time-picker 内容行高显式化，外高不再随页面字体漂移

  0.4.0 把 `.lh-date-picker__input` / `.lh-time-picker__input` 的外高钉到
  `--lh-control-height-medium`（border-box + `min-height`），但触发器内的
  `.lh-date-picker__value` / `__input-inner`（time-picker 同）未声明 `line-height`，
  继承了页面的 `line-height: normal`。`normal` 的实际值随字体漂移：
  lh-ui-vue2 沙箱字体下约 16.8px 塞得进内容预算（32 − padding 12 − 边框 2 = 18px），
  lh-ui-plus 的 Noto Sans SC 下约 19.28px，顶破预算把触发器撑到 32.37px，
  令牌外高在两仓表现不一致。

  给这四个元素补 `line-height: 18px`（= 令牌外高 − 垂直 padding − 边框），
  内容收缩进内容盒，`min-height` 兜底生效。实测 plus 页全部 date / time-picker
  触发器由 32.37px 回到整 32px，与其他控件齐平。

  属 0.4.0 高度令牌的补全修复：`min-height` 只能兜下限、压不住内容溢出，
  外高对齐必须同时钉住内容行的行高。

- # verify:versions 修正 0.x 的 caret 语义（此前会漏报跨 minor 的滞后升级）

  `scripts/check-version-sync.mjs` 判定 `^x.y.z` 覆盖关系时只比较了主版本号
  （`v[0] === base[0] && cmp(v, base) >= 0`），这与 semver 对 0.x 的实际解析不符：

  - `^1.2.3` 是 `>=1.2.3 <2.0.0`，主版本号不变；
  - `^0.2.3` 是 `>=0.2.3 <0.3.0`，主版本号为 0 时 caret 锁的是 minor；
  - `^0.0.3` 是 `>=0.0.3 <0.0.4`，主、次均为 0 时锁的是 patch。

  旧实现误以为 `^0.3.0` 覆盖 `0.4.0`，于是「share 已发 0.4.0、下游仍写 `^0.3.0`」
  这种本该报的滞后被静默放过。修成三级判定（主版本号 → 0.x 再锁 minor →
  0.0.x 再锁 patch），命中时给出具体原因，方便定位是哪一仓的哪一段依赖滞后。

  另外修脚本刚上线就抓到的真实缺口：`lh-ui-uniapp` 的 `devDependencies`
  里 `@lh-ui/share` 还停在 `^0.3.0`（`dependencies` 已随回归升到 `^0.4.0`），
  此前正是被上面这个 bug 掩盖；现已一并升到 `^0.4.0`。

## 0.4.0

### Minor Changes

- c873c82: # 高度令牌专项：统一控件高度 + 居中体系收尾

  新增 `--lh-control-height-{mini,small,medium,large,x-large}` 令牌（`theme/common/variables.scss` + `var.scss`，
  语义为控件**外高 border-box**），全部表单控件改引令牌，同表单混排时垂直中心与基线对齐。

  ## 破坏性变化（视觉）

  此前多数控件未声明 `box-sizing: border-box`，`min-height`/子元素高度并不等于外高；本次统一按外高对齐，下列控件实际渲染高度**降低**：

  - **input**：由 padding 派生改为固定高度，各档 mini 28→20、small 32→24、medium 39→32、large 50→40
  - **cascader**：42→32（原 `min-height: 32px` 被 padding 4px×2 + 边框 2px 顶到 42px，"与 select 同高"此前未兑现）
  - **tree-select**：44→32（同上，padding 5px×2 + 边框 2px）
  - **input-number**：small 30→24（边框在根元素，子元素高度改 `令牌 - 2px`，外高才等于令牌）
  - **date-picker / time-picker**：约 35→32（垂直 padding 8px→6px，由 `min-height` 兜底到令牌）
  - **input has-label**：单行输入框移除 `--has-label` 的 `padding-top: 16px`（改固定高度后不再需要，否则带 label 的输入框会比令牌高 16px）；textarea 分支保留

  ## 非破坏性变化
  - button / select medium 已在本次前置改动中改引令牌，select 的 small / large 补齐
  - checkbox 对勾与 indeterminate 横杠由固定 `top/left` 改为 `50%` 居中（与盒子尺寸解耦）
  - switch 的 loading 指示器由绝对定位 + `translate(-50%,-50%)` 改为 `__core` 的 flex 居中，keyframes 只留 `rotate(360deg)`，消除 base 与 keyframes 的重复硬编码
  - input 的四个零引用死变量 `$lh-input-height*` 删除

  ## 配套
  - docs 令牌页更新：组件令牌示例改用真实存在的 `--lh-switch-knob-color`；"已知令牌缺口"清掉本次已修项
  - customization 页的 componentTheme 示例改为有效键 `control-height-medium`（原 `control-height` 无组件消费）

  ## 仍不在本次范围
  - spinner 与 icon 同名尺寸档位不一致（small 16 vs 14 等）：改任一侧波及全库，触发条件为同槽位混用的视觉投诉，届时单独立项
  - size 档位不齐（select/switch 仅 3 档、date/time validator 收窄、tree-select/rate/segmented/pagination 无 size）：属 API 层改动，与高度令牌解耦

- c873c82: # divider 竖向支持文案

  `hasContent` 在四端胶水层此前被锁死为 `direction === 'horizontal' && 有子节点`，导致
  `needsAriaOrientation(direction, hasContent)` 要求的「有文案且竖向」恒不可达，
  `aria-orientation="vertical"` 从未被输出。本次让竖向分割线与横向对齐，支持默认插槽文案：

  - `getDividerClassNames`：`--label-left/center/right` 是横向语义，竖向文案恒居中，
    只在横向产出该修饰类（竖向 `hasContent: true` 仍产出 `--with-text`）。
  - `styles/divider/index.scss`：新增 `.lh-divider--vertical.lh-divider--with-text` 纵向
    flex 布局（线段在文案上下，几何相对横向整体反转），含虚线变体的纵向渐变。
  - `needsAriaOrientation` 不变——现在可达，且与 APG 语义一致（separator 默认横向，竖向需声明）。

  各 UI 库（plus / vue2 / react / uniapp）同步放开 `hasContent` 的横向门控，竖向带文案时
  输出 `role="separator"` + `aria-orientation="vertical"`。

- 5374698: # 文档站（Astro Starlight，中英双语）

  新增独立文档站，作为本包的「开发者电子说明书」：部署在 <https://www.lhgb.top/lhui/share/>。

  ## 覆盖范围
  - **指南**：项目介绍、快速开始、包入口与子路径（77 个 exports 键全表）、包结构、
    命名约定、各端样式注入策略、各端如何消费（Vue3 / Vue2 / React / uniapp 四端接线样例）、
    0.4.0 迁移指南。
  - **组件 API（56 页）**：每个 core 组件一页，含定位、何时使用、导入方式、设计意图、
    函数表（签名 + 入参 + 返回值 + 边界）、类型定义、无障碍、使用示例、样式与令牌、注意事项。
  - **共享内核（12 页）**：sx / pt / popper / virtual / keyboard / focus-trap / a11y /
    date / format / delay / sanitize / types。
  - **主题系统（6 页）**：总览、预设、令牌、运行时定制、暗色模式、花纹。
  - **参考（6 页）**与**开发（5 页）**：locales / utils / constants / types / styles /
    transition mixin；命令、验证、脚本、发版、贡献指南。

  ## 可交互试运行

  每个组件页末尾的 `<FnPlayground>` 直接调用真实 core 纯函数（构建时把模块打成
  可执行签名源码），改入参即时看返回值——文档里的每个示例值都在构建期对照源码核对过。

  ## 双语

  中文为主源，`src/content/docs/en/` 镜像全部页面；Starlight `locales` 配 `en` 子路径，
  未翻译页面自动回退到中文内容 + 英文外壳。

  ## 其他
  - `pnpm docs:build` 加入 `.github/workflows/ci.yml` 门禁。
  - README 中英双版本补文档站链接，英文版顺带修正滞后事实（组件数 55 → 56、
    共享内核 10 → 12、`THEME_PRESETS` → `LH_THEME_PRESETS`、补 56 / 58 计数口径说明）。

- c873c82: 命名规范收敛：非第三方公共符号补齐 `LH` 前缀（breaking rename）

  与 plus 仓 `docs/project/development-guide.md` 的家族命名规范对齐：反域名根 `top.lhgb`，
  JS / npm 端包名维持 `@lh-ui/*`（npm 不允许点号），非第三方符号必须带 `LH` 前缀。
  share 仓此前未跟进，本次补齐自己这一侧。规范已写入本仓 `AGENTS.md`「命名规范」小节。

  **类型 / 接口（`LhXxx`）**

  - `ThemePreset` → `LhThemePreset`、`ThemePresetName` → `LhThemePresetName`、
    `ThemeVars` → `LhThemeVars`（`src/theme/types.ts`）
  - `SxProps` → `LhSxProps`（`core/shared/sx`，下游 plus / vue2 / uniapp 大量引用）
  - `DOMRectLike` → `LhDOMRectLike`、`ComputePositionOptions` → `LhComputePositionOptions`、
    `PopperPosition` → `LhPopperPosition`（`core/shared/popper`）
  - `PtAttrs` → `LhPtAttrs`、`SanitizeNumberOptions` → `LhSanitizeNumberOptions`、
    `VirtualRange` → `LhVirtualRange`、`AxisRange` → `LhAxisRange`（`core/shared`）
  - `LocalePath` → `LhLocalePath`（`locales`）、`Leaves` → `LhLeaves`、
    `LocaleOptions` → `LhLocaleOptions`（`types/locale`）

  **常量（`LH_<模块>_<概念>`，默认值以 `DEFAULT` 作后缀）**

  - `DEFAULT_THEME` → `LH_THEME_DEFAULT`（`core/config`）
  - `DEFAULT_DRAWER_DIRECTION` → `LH_DRAWER_DIRECTION_DEFAULT`、
    `DEFAULT_DRAWER_SIZE` → `LH_DRAWER_SIZE_DEFAULT`（`core/drawer`）
  - `DEFAULT_DROPDOWN_PLACEMENT` → `LH_DROPDOWN_PLACEMENT_DEFAULT`、
    `DROPDOWN_TRIGGERS` → `LH_DROPDOWN_TRIGGERS`（`core/dropdown`）
  - `DEFAULT_POPCONFIRM_TYPE` → `LH_POPCONFIRM_TYPE_DEFAULT`、
    `DEFAULT_POPCONFIRM_PLACEMENT` → `LH_POPCONFIRM_PLACEMENT_DEFAULT`（`core/popconfirm`）
  - `POPOVER_TRIGGERS` → `LH_POPOVER_TRIGGERS`、
    `DEFAULT_POPOVER_PLACEMENT` → `LH_POPOVER_PLACEMENT_DEFAULT`（`core/popover`）
  - `THEME_PRESETS` → `LH_THEME_PRESETS`、
    `PRESET_THEME_STYLE_ID` → `LH_PRESET_THEME_STYLE_ID`、
    预设对象 `cerblue` / `songhua` / `zhusha` / `shuimo` / `golden` →
    `LhCerblue` / `LhSonghua` / `LhZhusha` / `LhShuimo` / `LhGolden`（`theme`）

  **不改（豁免，理由见 AGENTS.md「命名规范 · 豁免登记」）**

  - 语言包导出 `zhCN` / `enUS`——标准 locale 命名，且是三个 UI 库的公开 API。
  - 主题预设名的**字符串值**（`name: 'cerblue'` 等）——用户在 ConfigProvider `theme`
    里写的配置值，改了破坏全部下游用户配置；只有 TS 标识符加前缀。
  - 函数名（`getThemeVars` / `sxToStyle` 等）——本次只收敛常量 / 类型 / 接口 / 类。

  **迁移**：全是标识符级机械替换。各 UI 库（plus / vue2 / uniapp）已同步改名，本地联动
  即时生效；独立用户请按上方映射改 import。

- c873c82: # 本地联动 + 样式治理 + 主题审计

  ## 新增（样式源）
  - **`styles/index.scss` 全量聚合**：`@use 'theme/index.scss'` + 全部组件样式，
    由 `scripts/build-styles.mjs` 按组件清单生成。供各端 docs / dev 沙箱一行引入全量样式，
    也作为主题定制台的导出基础。`package.json` exports 同步新增 `"./styles/index.scss"`
    （置于 `./styles/*` 通配之前，精确优先），`files` 已含 `styles`——这是各端单仓 clone
    回退 npm 包时解析 `@lh-ui/share/styles/index.scss` 的必要条件，随本次发版进入 npm。
    `verify:styles` 新增「聚合与组件目录一致」检查。
  - **过渡类名 mixin**（`styles/theme/common/transition.scss`）：
    `lh-enter-both` / `lh-leave-both` / `lh-transition-ends`，内部双写 `-enter` 与
    `-enter-from`（及 leave 对），收编此前散在 16 个组件里逐文件手写的过渡双份
    （dialog / drawer / select / cascader / tree-select / date-picker / time-picker /
    notification / menu / dropdown / table / popover / popconfirm / tooltip / message / backtop）。
    编译产物等价，SCSS 源码消费方改用 `@include`，`verify:styles` 禁止组件再手写
    `-enter-from` / `-leave-from`。mixin 内的 `if()` 内置函数已改为 `@if` 赋值，
    消除 Dart Sass `[if-function]` 弃用警告。
  - **`styles/index.scss` 聚合命名空间**：每条 `@use` 改为 `as <组件名>` 显式命名空间，
    否则 59 条 `@use '<name>/index'` 的默认命名空间都叫 `index`，Sass modern API 下
    直接 `There's already a module with namespace "index"` 编译失败。生成器同步修改。
  - **暗色令牌缺口补齐**：审计全部组件引用的 `--lh-*` 令牌，补上 `var-dark.scss` 缺失的
    暗色覆盖（共 12 处），「所有组件默认支持暗色与亮色」从约定变成可验证——
    `verify:styles` 新增「组件引用的令牌在明/暗都有定义」检查。
  - **`/* hairline */` 标记审计**：全部 1px 边框规则补上行级标记（65 处），
    为未来 uniapp 的 px→rpx 注入留 sanctioned seam；`verify:styles` 新增「细边框有标记」检查。

  ## 开发体验（不发版，scripts 不在 files 内）
  - **`tsconfig.build.json` 开 `declarationMap`**：各 UI 库编辑器可从 d.ts 跳回 share 源码。
  - **`verify:theme`**：对比度自查脚本（按真实消费配对复算每个预设的 AA 对比度），新预设门禁。
  - **`verify:versions`**（`scripts/check-version-sync.mjs`）：家族布局下检查各 UI 库的
    `@lh-ui/share` 依赖范围是否覆盖 share 当前版本，并拦截已废止的 `link:` / `file:` 联调形态。

  ## 约定更新（AGENTS.md）

  新增「本地联动」章节（带存在性守卫的 vite alias 机制、CI 不受影响、npm 包定位调整为
  服务终端用户独立引入）与「注入契约」章节（两端 dev 注入方式、产物落位、`./style/*`
  子路径形态差异表，明确「注入分散、内容单源」）。

  > 发版顺序：share 先发，各 UI 库随后 `pnpm up @lh-ui/share` 回归（本次为 `^0.4.0`）。

- c873c82: 三库审计修复批次（2026-10 审计报告 S-02 ~ S-15 / D-07 收尾）：

  **修复**

  - **affix**：`isAffixFixed` 底部吸附判定引入视口高度（新增第 4 参数），修复 offsetBottom 模式几乎恒固定的功能错误；同步修正测试断言与两库调用点
  - **statistic**：`safePrecision` 下沉至 `core/shared/sanitize` 并与 input-number 共用，precision 超界/负数不再抛 RangeError
  - **space**：预设档位改引用实际注册的令牌（small→`--lh-spacing-sm` / medium→`--lh-spacing-base` / large→`--lh-spacing-xl`），JS 与 SCSS 兜底值对齐，用户定制 `--lh-spacing-*` 不再静默失效
  - **dialog**：遮罩硬编码 rgba 换 `var(--lh-bg-color-overlay, …)`，暗色正常翻转；Esc 关闭默认值对齐 drawer（默认 true）
  - **image**：注册 `--lh-image-viewer-mask` 语义令牌（明/暗两套），verify:styles 门禁由红转绿（D-07 收尾）
  - **on-primary 迁移收尾**：badge / button / steps / date-picker 约 15 处写死 `#fff` 换 `var(--lh-color-on-primary, #fff)`，浅主色预设对比度达标
  - **button**：plain 变体烤死主色 rgba 换 `color-mix()` 派生；`@use` 语句丢空格笔误还原
  - **table**：`buildHeaderCells` 组列跨度改为递归实际发射叶子数，DAG 共享列不再与 `flattenLeafColumns` 错位
  - **grid**：col 定位起点随跨度钳制在 24 列坐标系内，越界组合不再生成隐式轨道撑破容器
  - **popper**：安全网双向钳制，flip/shift 关闭时超宽弹出层不再从视口高侧整体溢出
  - **transfer**：移动键集合运算由 O(n²) 降为 Set
  - **form**：required 规则的显式空串 message 按内置规则同口径原样使用
  - **utils**：throttle 补尾沿执行与 cancel；debounce 补 cancel / flush
  - **backtop / loading**：补 SSR 环境守卫（与 popper / focus-trap 风格一致）
  - **avatar**：头像字按码点提取，emoji 等增补平面字符不再截半
  - **导出面**：新增 `./package.json` 导出；移除空文件 `src/types/components/utils.ts`；`grid-demo-cell` 文档演示样式迁出组件样式源（改由 plus 文档站自定义样式承载）

### Patch Changes

- c873c82: hairline 规范随 uniapp v3 px 直出废止（bugfix-log D-01 / D-02 / D-05）：

  - `scripts/verify-styles.mjs` 移除第 6 项「1px 细边框必须带 `/* hairline */` 行级标记」校验（七项→六项），头部注释与尾部通过信息同步
  - `AGENTS.md` 红线第 4 条废止：hairline 标记原供 uniapp 的 px→rpx 转译跳过 1px 声明，v3 不再转译即失去用途；`styles/` 内既有的 65 处标记保留为普通注释，新增 1px 边框无需再标记
  - `README.md` 组件计数「55 个」改为「56 个」并新增计数口径说明：`src/core/config/` 与 `styles/config-provider/` 是同一组件（目录名不一致），`styles/layout` / `styles/tree-select` 两个组件无 core 纯函数层（逻辑仍在各 UI 库），故 core 计 56、styles 计 58

  纯治理性改动（脚本门禁 + 文档），不改变运行时产物；`pnpm verify:styles` 实跑通过（六项、67 个 scss 文件）。

- c873c82: # 补齐 divider borderStyle 单测

  迁移核对 plus 的 `tests/unit/core/` 与本仓库的 `tests/unit/core/` 时发现：`getDividerClassNames`
  的 `borderStyle` 优先级逻辑（显式 `borderStyle` 压过 `dashed` prop、`dotted` 修饰类）在 plus 侧有
  3 个用例，本仓库此前缺测。逻辑本身已随迁移完整保留，本次只补用例，无运行时改动：

  - `adds dashed class from borderStyle even when dashed is false`
  - `adds dotted class from borderStyle`
  - `prefers borderStyle over the dashed prop`

  背景：plus 迁移到消费 `@lh-ui/share` 后会删除自身的 `tests/unit/core/`（core 单测唯一一份在本仓库），
  补齐后 coverage 不回退。

- 9e21865: # 拆除 date-picker 循环依赖，修正 notification 的类型值导入

  - `core/date-picker`：`formatDate` / `parseDate` 下沉到共享内核 `core/shared/date`，
    `adapter.ts` 改为直接依赖内核，不再反向 import `logic.ts`。此前
    `logic ↔ adapter` 的二元值环会在下游（如 lh-ui-plus 的 UMD 全量打包）触发
    Rollup 循环依赖告警；拆环后只剩 `logic → adapter` 单向。
    `@lh-ui/share/core/date-picker` 的导出面一字不变（formatDate / parseDate 由
    logic.ts 按原路径转发）。
  - `core/notification`：`LhIconName` 只用于类型位置，原值导入会把 `icon/svgs.ts`
    的大对象打进 notification 产物 chunk，改为 `import type`。

- c873c82: GUI 回归测试发现的缺陷修复（share 侧逻辑/样式/语言包，随 share 发版对 @lh-ui/vue3 生效）。

  - **Form 必填文案优先级**（BUG-02）：`validateFormField` 在空值分支用
    `rules.find((rule) => rule.required)` 取首个必填规则。组件层在 `required` 为真时会合成一条
    无 `message` 的 `{ required: true }` 规则并排在用户规则之前，`find` 命中合成规则后回退通用文案，
    吞掉用户自定义 `message`。现改为先取「显式提供了 message 的必填规则」，取不到再回退首个必填规则；
    `message` 显式提供（含空串）仍原样使用，仅 `undefined` 回退通用文案。
  - **深主色预设暗色提亮**（BUG-07）：水墨（`#2C2C2C`）等深主色预设切暗色后，主色对暗色页面底
    （`#1A1A2E`，与 `var-dark.scss` 同源）对比度不足 3:1，主要按钮近乎不可见。新增
    `buildPresetDarkVars(vars)`：在既有 `primary-color-bg` / `selected-color` 两条暗色覆盖之外，
    按 WCAG 相对亮度判定，主色对暗底对比度低于 3:1 时追加
    `--lh-primary-color: color-mix(in srgb, <主色字面值> 55%, #fff)`（字面值代入，避免 CSS 自引用）
    及配套 hover/active，并改用墨字 `#101410` 保证按钮文字对比度。浅主色预设（松花绿/藤黄）不动。
    `buildPresetStyleText` 与 docs 主题台的预览区都调用同一函数，导出文件与预览一致。
  - **Calendar 面板标题 locale 化**（F-03）：新增 `datepicker.panelTitle` 模板，
    中文 `'{year}年{month}'`（→「2026年10月」）、英文 `'{month} {year}'`（→「Oct 2026」），
    月份名复用既有 `month1~12`，组件层不再硬编码中文标题格式。
  - **花纹背景消费面**（F-12）：`bg-pattern` 令牌原本只有 button 消费，card / dialog / drawer /
    dropdown / icon / input / popconfirm / popover / steps / tooltip 十个组件的根容器补上
    `background-image: var(--lh-bg-pattern, none)` 及 blend-mode / repeat / size 四件套，
    默认仍为 `none`，仅在用户显式配 `bg-pattern` 且组件在 `patternComponents` 白名单内时生效。
  - **Table 表头横向滚动**（BUG-04 配套）：`.lh-table__header` 加 `overflow-x: auto`，
    滚动条隐藏（`scrollbar-width: none` + `::-webkit-scrollbar { display: none }`），
    横向滚动只由表体那一根承担，配合组件层的 scrollLeft 双向同步。

- c873c82: verify:theme 在 Windows 上无法运行：动态 `import()` 传的是 Windows 绝对路径
  （如 `D:\...\es\theme\index.js`），Node 的 ESM 加载器只接受 `file://` URL，
  直接抛 `ERR_UNSUPPORTED_ESM_URL_SCHEME`（CI 跑 ubuntu 不触发，本地发版必踩）。
  改用 `pathToFileURL(entry).href` 再 import。纯脚本修复，不改变运行时产物。
- c873c82: # 表单控件居中与间距修复（cascader/button/switch/date/time-picker/pagination/spinner）

  全面排查各组件「图标在输入框中垂直居中」与「旋转动画居中」时定位出一批 scss 层缺陷，本次统一修复。

  > 与「高度令牌专项」（见 `control-height-tokens.md`）同批落地、相互配套：本文件记录**居中与间距**侧的修复，
  > 控件**外高统一**由令牌专项承载。两项 changeset 同时消费、同期发版，changelog 会合并展示。

  ## 修复内容
  - **cascader**：`.lh-cascader__input` / `.lh-cascader__tags` 此前零样式，`__input-inner` 的 `flex:1; min-width:0` 是死代码——补中间层 flex 容器规则后输入框才能随容器收缩，窄容器下不再把右侧清空/箭头图标顶出
  - **button**：`.lh-button__loading` 的 `margin-right: 4px` 与 `&__loading + &__text` 的 `margin-left: 4px` 双写，导致圆形 loading-only 按钮的 spinner 向左偏心约 2px、loading 态与文字间距 8px（非 loading 态只有 4px）。去掉 `margin-right`，间距统一由相邻选择器控制
  - **switch**：loading 指示器居中于轨道，checked 时滑块右移与之重叠，新增 `&--loading &__core::after { opacity: 0 }` 在 loading 期间隐藏滑块
  - **date-picker / time-picker**：`__input-inner` 补 `flex:1; min-width:0`，长占位符不再顶出右侧图标；`__icon` 补 `flex-shrink: 0`
  - **pagination**：跳页框 `height: 30px` 缺 `line-height`，垂直位置原交 UA 默认处理，补 `line-height: 30px`
  - **spinner**：补 `vertical-align: middle`，行内语境下与 LhIcon 对齐、不再落基线

  ## 已并入高度令牌专项、不在本文件范围

  下列缺陷在排查时一并定位，但属控件外高体系问题，由 `control-height-tokens.md` 承载（此处不重复记录，避免 changelog 双开）：

  - 各表单控件外高不统一（input 39 / cascader 42 / tree-select 44 / date-time 35 / input-number 34），根因是缺 `--lh-control-height-*` 令牌且多数控件未声明 `box-sizing: border-box`
  - input `--has-label` 的非对称 `padding-top: 16px`、checkbox 对勾固定 `top:2/left:5`、switch 的 `translate(-50%,-50%)` 在 base 与 keyframes 重复硬编码

  仍未处理的体系问题（单列后续专项）：spinner 与 icon 同名尺寸档位不一致（small 16 vs 14、medium 24 vs 16 等）。

- c873c82: # Steps 标题换行修复 + 横向定宽折行

  `title` 在容器宽度不足时被挤压换行（步骤项 `flex:1` 且 `__main` 为 `min-width:0`，标题无
  `white-space` 规则），连接线与圆圈错位、整行高度被撑乱。本次从「换行」这一本质入手，让标题
  保持一行、由步骤项整体承担折行，横向纵向两种方向都不再换标题。

  ## 修复内容
  - **标题一行**：`.lh-steps__title` 补 `white-space: nowrap; overflow: hidden;
text-overflow: ellipsis`，宽度不足时省略号截断，绝不换行（横向纵向均适用）
  - **横向定宽折行**：`--horizontal` 开 `flex-wrap: wrap`（行间距取 `--lh-spacing-lg`），
    步骤项改为 `flex: 1 1 var(--lh-steps-item-basis)`。宽容器下仍是等分一行、视觉不变；
    装不下基准宽度时整步折到下一行，而不是逼标题换行
  - **新增组件级变量** `--lh-steps-item-basis`（默认 `160px`，定义在 `.lh-steps` 上），
    可通过各端 UI 库的 `themeVars` 机制覆盖，调节折行节奏
  - **行末连接线**：横向新增 `lh-steps__item--line-last` 类，行末项的 `::after` 连接线
    `display: none`，不再指向行尾空白。是否为行末项由 UI 层测量 `offsetTop` 后经
    `getStepsLineLastIndices` 计算，纯函数 + 单测随附
  - **顺带修复「末项连接线首屏全漏画」**：连接线的「非末项」判定原本依赖 JS 类
    `lh-steps__item--last`，而该类基于子项注册总数计算——子项在各自 setup 阶段渲染，
    此时后续兄弟尚未注册，导致**每一个步骤在首屏（含 SSR/SSG 快照）都被判为末项**，
    连接线全部被隐藏，一个 tick 后才自纠正。现改为结构性 `:last-child`，纯 CSS、
    任意渲染时机都正确；`LhStepClassState` 的 `isLast` 字段与 `lh-steps__item--last`
    类随之移除（vue2 仓无 steps 组件，无下游影响）

  ## core 变更
  - `getStepsLineLastIndices(offsetTops)`：按各步骤项纵向偏移判定每行最后一项索引
  - `LhStepClassState` 新增可选 `lineLast`，移除 `isLast`；`getStepClassNames` 据此输出
    `lh-steps__item--line-last`，不再输出 `lh-steps__item--last`

  > 行末连接线的测量由各端 UI 库（如 lh-ui-plus）在 Vue/React 层完成，本仓只提供判定函数
  > 与样式钩子，不引入框架 API（红线 1）。

## 0.3.0

### Minor Changes

- # 主题令牌收敛与 config 纳管 theme

  前提结论：**主题不单独拆包**——theme 就是 `@lh-ui/share` 的一部分（TS 侧纯对象 + scss 令牌零框架依赖），
  各 UI 库统一从 share 消费主题。本轮把 lh-ui-plus 侧真实改进的令牌与样式择优回流 share，
  并让 config 模块纳管主题预设名，为 plus 迁移到消费 share 做准备。

  ## 阶段 0：清理主题多源
  - 删除 `src/theme/themes/{cerblue,golden,shuimo,songhua,zhusha}.scss` 五个孤立文件：
    与 `themes/index.ts` 的 TS `vars` 逐字重复、全仓无引用、不参与编译也不被 exports 暴露。
    删除后 TS `vars` 成为预设主色的唯一来源，消除双源漂移。

  ## 阶段 1：令牌收敛（plus 的三个变量回流）

  新增三个设计令牌，贯通 SCSS 变量 → `:root` 映射 → 暗色覆盖 → **浅主色预设取值**：

  - `--lh-color-on-primary`：主色底上的文字色。此前各组件写死 `#fff`，在金色 / 松花等浅主色底上
    对比度不足 AA；默认值仍为 `#fff`，暗色侧显式声明防外部覆盖丢失。
  - `--lh-hover-bg-color`：列表 / 面板项的中性悬停底色，与选中态主色底区分开；暗色翻转为
    `rgba(255,255,255,.08)`（此前暗色下拉悬停为写死的深色，形成「反向悬停」）。
  - `--lh-selected-color`：选中态文字色。`buildPresetStyleText` 的暗色块**已经在用**
    `color-mix(... 40%, #fff)` 派生它，但明色侧缺失——补齐 share 现有的不自洽。
    明色侧直接引用 `--lh-primary-color-active`（不做编译期烤死），各预设 active 在其 bg 上的
    对比度已验证 ≥4.5:1。

  **浅主色预设的对比度兜底**（预设层取值，WCAG 数值全部重新验算）：

  - songhua / golden 的主色属浅主色，白字仅 3.93:1 / 3.25:1（不足 AA），改用墨字
    `#101410`（4.73:1）/ `#1E1A16`（5.31:1）——`--lh-color-on-primary` 显式写进预设 vars。
  - active 色作选中文字在悬停底上仅 3.48:1 / 3.41:1，两个预设各自加深 `--lh-selected-color`
    至 `#456F44`（5.17:1）/ `#82600A`（5.37:1）；按压底色同步加深至 `#4F8F4C` / `#A87F0A`
    （墨字对比 4.75:1 / 4.70:1，原值 3.70:1 / 3.94:1 均不足）。
  - cerblue / zhusha / shuimo 为深主色，白字 8.65:1 / 5.90:1 / 13.97:1 已达标，不额外声明，
    回落 `--lh-color-on-primary` 默认 `#fff` 与 `--lh-selected-color` 默认 active 变体。
  - 暗色下两个预设仍走 `buildPresetStyleText` 暗色块的 color-mix 提亮值（注入文本中暗色块在
    `:root` 块之后，同特异性后者胜，明色值不会泄漏进暗色）。

  同时 5 处编译期烤死的主色改为引用 CSS 变量（预设主题只覆盖 `--lh-primary-*`，烤死值会让选中态不跟随预设）：
  `$lh-dropdown-item-hover-bg-color`、`$lh-menu-item-active-color` / `-bg`、
  `$lh-tree-node-selected-color` / `-bg`。

  > 层叠说明：var-dark.scss 暗色块的取值已与 `buildPresetStyleText` 注入的暗色块**完全一致**
  > （`--lh-primary-color-bg` 同为 25% 掺透明、`--lh-selected-color` 同为 40% 掺白），
  > 二者谁后插入结果都相同，层叠顺序不再是风险点。`:root` 上编译为 var() 引用的 token
  > 只在 :root 求值、暗色下不会自动翻转，故在 var-dark.scss 显式重新指向暗色值。

  顺手修正 `variables.scss` / `var.scss` / `var-dark.scss` 头部过时注释（仍写「lh-ui-plus」，应为 lh-ui-share）。

  ## 阶段 2：组件样式择优回流

  plus 的 58 个组件样式与 share 无一相同，但绝大多数差异是「share 已有的双写过渡类名 /
  focus-ring / reduced-motion」造成的假阳性。择优回流 plus 的真实改进（保留 share 侧已有的
  无障碍成果，不反向覆盖）：

  - 19 处令牌引用点：alert / cascader / date-picker / select / tabs / time-picker 的悬停底色
    走 `--lh-hover-bg-color`；button / calendar / date-picker / pagination / table / tree 的
    主色底文字走 `--lh-color-on-primary`；cascader / select / time-picker / tree 的选中态
    走 `--lh-selected-color` + `--lh-primary-color-bg`。
  - dialog 补 `--center` 居中变体（header / body / footer 居中，关闭按钮绝对定位到右上角）。
  - avatar `__icon` 补 `svg { width: 1em; height: 1em; }`，图标随头像尺寸缩放。
  - calendar / date-picker 的「今日」补 `box-shadow: inset 0 0 0 1px` 内描边环；
    date-picker 面板阴影改用 `--lh-box-shadow-base` 令牌。

  **未回流**（plus 侧缺陷或死代码）：popconfirm / popover / drawer 引用未定义的
  `--lh-line-height-primary`、loading 的 `--lh-loading-color`、notification 的 `--lh-notification-color`
  （share 的正确名分别为 `--lh-font-line-height-primary` / `--lh-loading-text-color` /
  `--lh-notification-content-color`）；divider 的 `--dotted`（plus 模板不产出该类，死 CSS）；
  time-picker 激活态 `font-weight: 600`（share 为 500，属行为变更，不做）。

  ## 阶段 4：config 模块纳管 theme

  core 保持纯函数、零 DOM（红线 #1）：config 状态只存主题**名**（字符串，可序列化），
  vars 取值与 `<style>` 注入由 UI 层调 `getThemeVars` + `buildPresetStyleText` 完成。

  - `LhConfigState` 新增 `theme: ThemePresetName`，默认 `'cerblue'`（`DEFAULT_THEME` 常量，
    与 `variables.scss` 的默认主色同源，theme.spec.ts 有回归守护）。
  - 新增纯函数 `getEffectiveTheme(localTheme, globalTheme)`：局部 > 全局 > 默认青花瓷。
  - `src/core/index.ts` 导出 config 模块；单测补 `DEFAULT_THEME` ↔ `THEME_PRESETS[0].name`
    一致性护栏、`mergeConfig` 主题覆盖与 `getEffectiveTheme` 三级回退。
  - theme.spec.ts 的预设键集断言放宽为「包含必需键」（浅主色预设现在额外声明两个令牌），
    新增浅主色预设必须成对声明 `--lh-color-on-primary` / `--lh-selected-color` 的护栏。

  ## 包面
  - 全部为**新增导出 + 内部令牌收敛 + 样式增量**：`getEffectiveTheme` / `DEFAULT_THEME` 为新增，
    既有导出零删除、旧签名零变更，下游既有引用不需要改动。
  - 三个令牌均为新增 CSS 自定义属性，不覆盖任何既有令牌；组件样式改动只把写死色值换成令牌引用，
    默认值与原值一致，无主题时视觉不变。

  ## 阶段 3 / 5（后续，另仓）

  plus 迁移到消费 share（import `@lh-ui/share/core/*`、删 `packages/core` / `packages/theme` /
  各组件 `style/`、build-styles 改编译 share 源、rollup / vite / workspace 配置同步）
  在 plus 仓单独进行，按红线 #5：**share 先发版，plus 随其后 `pnpm up @lh-ui/share` 回归**。

## 0.2.0

### Minor Changes

- e38b52e: # 无障碍 + 键盘快捷键全面适配

  本轮补齐 core 层缺失的键盘原语与无障碍语义输出，并补齐样式侧的焦点环与减弱动画缺口。
  全部为**纯新增导出 + 内部实现收敛 + 样式增量**：零删除、旧签名零变更，下游既有引用不需要改动。

  ## 新增共享内核
  - `core/shared/keyboard`：按键常量 `LH_KEYS`（Escape / Enter / Space / 方向键 / Home / End / Tab 等），
    判定函数 `isActivationKey` / `isArrowKey` / `isEscapeKey` / `isHomeOrEndKey` / `isSpaceKey` /
    `isHorizontalArrowKey` / `isVerticalArrowKey`，通用列表导航 `getNextListIndex`（支持 loop / skipDisabled /
    首尾直达，空列表或全禁用返回 -1），type-ahead `findTypeAheadIndex`，roving tabindex `getRovingTabIndex`。
    收编 5 处散写导航实现：`select/getNextEnabledIndex`、`segmented/moveSegmentedIndex`、
    `tree/moveTreeFocus`、`menu/moveMenuFocus`、`tabs/getNextActiveName`——外壳签名全部保留并标 `@deprecated`，
    内部改调内核，既有语义（含「当前值无效回退首项」）逐项保留。
  - `core/shared/a11y`：aria id 生成 `generateAriaId`；原子构建器 `ariaExpanded` / `ariaControls` /
    `ariaLabelledby` / `ariaDescribedby` / `ariaInvalid` / `ariaRequired` / `ariaCurrent` / `ariaHaspopup`；
    弹出层触发器属性包 `getPopupTriggerAria`；装饰件助手 `getDecorativeAria`。

  ## 弹出层 a11y + Escape 闸门
  - popover / popconfirm / tooltip / dropdown / cascader / date-picker / time-picker / select：
    新增触发器与浮层的无障碍属性包（aria-expanded / aria-controls / aria-haspopup / role），
    UI 层 v-bind 即可；select 补齐 combobox pattern 硬性要求（role=combobox + aria-activedescendant +
    listbox / option 全套，`getSelectOptionId` 确定性拼接选项 id）。
  - popover / popconfirm 新增 `canCloseOnEscape`（disabled 时阻止 Esc 关闭）；
    drawer 补齐 `canDrawerClose(state, 'maskClick' | 'escape')`——此前 `closeOnEsc` 只在 state 中声明、
    logic 从不读取，现补为可计算的逃逸闸门（默认允许，与 dialog 的 `canClose` 对称）。
  - dialog / drawer / image 新增焦点陷阱接线点 `shouldTrapFocus` 与 `getDialogAria` / `getDrawerAria` /
    `getImageViewerAria`（role=dialog + aria-modal + aria-labelledby）：把「是否圈焦点」变成 core 可计算的决策，
    具体圈焦由 UI 层配合既有的 `core/shared/focus-trap`（saveActiveElement / trapTabKey /
    setInertOutside / restoreActiveElement）实现。

  ## 表单 a11y
  - form 新增 `getFormFieldAria({ prop, error, required })` 与 `getFormFieldErrorId`：
    校验失败时把 `aria-invalid` 与错误提示经 `aria-describedby` 绑到控件（此前 `validateFormField` 只吐文案字符串）。
  - input `getInputAria`、input-number `getInputNumberAria`（role=spinbutton + 值域 + valuetext）、
    switch `getSwitchAria`（role=switch + aria-checked）、slider `getSliderThumbAria`（role=slider + 值域 + orientation）、
    rate `getRateAria`（role=slider，复用 `getRateAriaText` 的文案）、upload `getUploadFileAria` / `getUploadDropzoneAria`。

  ## 导航型与值语义组件
  - tabs `getTablistAria` / `getTabAria` / `getTabpanelAria`、tree `getTreeAria` / `getTreeNodeAria`、
    menu `getMenuAria` / `getMenuItemAria` / `getSubMenuAria`、segmented `getSegmentedAria` /
    `getSegmentedItemAria`——此前这四类「有键盘导航函数却无配套 role/aria」的不对等补齐。
  - pagination `getPaginationItemAria`（当前页 aria-current="page" + 页码 aria-label 模板，支持 {page} 插值）、
    breadcrumb `getBreadcrumbItemAria`（末项 aria-current="page"）、steps `getStepAria`（aria-current="step"）、
    table `getTableSortAria`（aria-sort，与 `cycleSortOrder` 状态机对齐）、progress `getProgressAria`（role=progressbar）。
  - notification 补 `getNotificationRole` / `getNotificationAria`，与 message / alert 的 live region 范式对齐。
  - icon / skeleton / loading 应用 `getDecorativeAria`（aria-hidden），loading 同时输出 `aria-busy`。
  - calendar `getCalendarCellAria`（选中日 aria-current="date"，禁用日 aria-disabled）。

  ## locales
  - 六个语言包新增 `ariaLabels` 命名空间（close / expand / collapse / clear / openDropdown / page / step /
    upload / rating / sort 等约 50 条），供各 UI 层经 `t('ariaLabels.close')` 取用；
    ja-JP / ko-KR / de-DE / fr-FR 按既有约定给英文兜底文案。

  ## 样式侧
  - 新增焦点环设计令牌 `--lh-focus-color` / `--lh-focus-ring-width` / `--lh-focus-ring-offset`
    （var.scss 默认跟随主色，var-dark.scss 深色提亮保证对比度）。
  - 新建 `styles/theme/common/a11y.scss`（经 common/index 转发）：`@mixin focus-ring`、
    `@mixin visually-hidden` / `not-visually-hidden`、`.lh-sr-only` 工具类（全仓此前无任何 sr-only）。
  - 为 16 个缺失的交互组件补键盘焦点环（cascader / checkbox / date-picker / dialog / form / input /
    input-number / popconfirm / popover / radio / select / slider / switch / tag / time-picker / tooltip，
    统一走 focus-ring 令牌）；为 22 个缺失的组件补 `prefers-reduced-motion`（alert / anchor / breadcrumb /
    calendar / cascader / checkbox / date-picker / dialog / input / input-number / pagination / progress /
    radio / rate / segmented / slider / steps / switch / tabs / time-picker / transfer / tree）。

  ## 包面
  - 根 barrel 显式清单跟进：popconfirm / popover 的 `canCloseOnEscape` 同名二义按既有 `getDefaultDelay` 方式
    别名处理（`getPopconfirmCanCloseOnEscape`），子路径导出保持原名。
  - `./core/*` 与 `./styles/theme/common/*.scss` 导出映射自动覆盖新增的 `core/shared/a11y`、
    `core/shared/keyboard`、`styles/theme/common/a11y.scss`。

- e38b52e: # 扩展性落地：主题注册 / locale 插值 / 日期适配器 / 虚拟滚动轴无关 / 表单内置规则

  本轮把 5 个低成本扩展点与 3 个结构性扩展件全部落地。均为**增量 API**，既有导出保持兼容（个别旧别名标注 `@deprecated` 但功能不变）。

  ## theme：开放自定义预设注册
  - 新增 `registerTheme(preset)`：注册（同名覆盖）自定义主题预设，`getThemePreset` / `getThemeVars` 即可按名取用。
  - `ThemePresetName` 以 `string & {}` 开放：保留 5 个内置名的自动补全，同时接受任意自定义名称（未注册名在 get 系列返回 undefined 而非编译错误）。
  - 删除 `src/theme/themes/*.scss` 五个零引用文件：真实 CSS 变量链路是 `styles/theme/common/variables.scss → var.scss :root`，这些文件是误导性的第二事实源。防漂移由 theme.spec 的 TS↔SCSS 一致性护栏继续保障（覆盖内置预设需与 variables.scss 同步修改）。

  ## locale：插值与数组取值
  - `t(path, params?)` 第二参支持对象：`{key}` 占位符插值（如 `'共 {total} 条'`）；传 string 仍是原 fallback 语义，完全兼容。
  - 新增 `tm(path, fallback?)`：读取数组文案（`datepicker.months`、`datepicker.weeks` 等月份 / 星期名不再绕过 locale 内核）。
  - 新增导出 `formatMessage(template, params)`：`{key}` 插值唯一实现；pagination 的 `formatMessage` 与 rate 的内部插值收敛至此（pagination 导出保留、同签名）。

  ## date：适配器接缝 + 周起始参数
  - 新增 `LhDateAdapter` 接口（parse / format / getDaysInMonth / getFirstDayOfMonth / compare / isSameDay / addDays）与默认实现（包装现有手写算法）；`setDateAdapter(adapter | undefined)` 注入 / 还原。`generateCalendarDays` 的网格生成经适配器路由，注入 dayjs 等实现后自动跟随。
  - `generateCalendarDays` 新增可选 `firstDayOfWeek`（0=周日默认 … 6=周六），一周起始贯通日历网格。

  ## virtual：轴无关 + 增量测量
  - 新增 `computeWindow(scrollOffset, viewportSize, itemSize, total, overscan)`：轴无关定高窗口，水平虚拟滚动（scrollLeft / viewportWidth / itemWidth）与纵向同一份算法；`computeRange` 继续作为纵向入口。
  - 新增 `patchMeasuredSize(items, index, size, defaultSize?)`：动态测量模式下单点更新尺寸并顺移后续偏移，不再全量 `buildVirtualItems` 重建；返回尺寸变化量 delta 供滚动位置校正。
  - `computeVirtualRange` / `getItemOffset`（virtual-list）与 `computeVisibleRange`（table）标注 `@deprecated` 保留，指向共享内核唯一实现；`LH_VIRTUAL_OVERSCAN` 改为共享内核同一绑定。

  ## form：内置规则扩展
  - `LhFormRule` 新增 `type`（string / number / boolean / array / email / url）、`pattern`（string | RegExp，仅对字符串值生效）、`min` / `max`（数值范围或长度范围）、`len`（精确长度）、`trigger`（触发时机标记，core 只承载、UI 层按事件过滤）。
  - 内置规则与 validator 按规则顺序求值；失败文案优先 `rule.message`，缺省用英文兜底（UI 层应提供业务文案）。

- e38b52e: # 审计修复：已知 bug、框架设计漏洞与开源组件库对齐

  本次对 core / shared / theme / constants / utils 做了一轮全面审计并修复。以下为**破坏性变更**与迁移指引，其余为兼容性修复。

  ## 破坏性变更（3 处）
  1. **`validateFormField` 支持异步校验**：返回类型由 `string | undefined` 扩为 `string | undefined | Promise<string | undefined>`；`LhFormRule.validator` 可返回 Promise。
     - 迁移：组件层调用点需加 `await`，或用 `Promise.all` 汇总多条规则的结果后再决定提示文案。同步用法无需改动。

  2. **`isExtensionRejected(fileName, accept)` 重命名为 `isFileRejected(file, accept)`**：新签名接收 `{ name, type }`，因为 MIME 匹配（`image/*`、`image/png`）必须依赖 `file.type`，文件名无法承载该信息。
     - 迁移：`isExtensionRejected(file.name, accept)` → `isFileRejected(file, accept)`（传入完整 File 对象）。

  3. **`LH_LANGUAGE_CONST` 开放全部 6 种语言**：取消 ja-JP / ko-KR / de-DE / fr-FR 的注释，`LhLocaleType` 由 2 元联合自动扩为 6 元。
     - 迁移：纯增宽，share 的 registry 早已注册这 4 种骨架包（英文兜底）。消费方若穷举过该联合需补齐 4 个分支。

  ## 高严重度修复（数据正确性 / 无障碍）
  - **date-picker**：`parseDate` 重写为位置驱动解析 + NaN 判定 + 构造后回读校验，`2023-02-30` 与垃圾串不再静默滚到非法日期；`formatDate` / `formatTime` 改全局正则替换，保证 round-trip 对称；`isInRange` 改用天级 `compareDate`；日历首尾填充的 `isToday` / `isSelected` 改为实际计算而非硬编码 `false`。
  - **upload**：`isFileRejected` 按后缀 / MIME 前缀 / 精确 MIME 三级匹配（大小写不敏感）；`exceedsMaxSize` 对非有限上限视为无限制。
  - **focus-trap**：`trapTabKey` 改用列表索引判定，修复焦点落在容器内 `tabindex="-1"` 元素时的逃逸；`setInertOutside` 引入所有权注册表（双 WeakMap），修复嵌套 overlay 互相误伤 inert、以及容器未 teleport 到 body 时的加锁遗漏；`restoreActiveElement` 归还前检查 inert 祖先链，目标已被 inert 时 blur 当前焦点元素回退 body（`body.focus()` 在部分环境不会移动 activeElement）；可聚焦选择器排除 `type="hidden"`。
  - **sx**：`spacingToPx` 收 `string | number`，字符串原样透传，修复 `"NaNpx"`；间距键类型同步放宽。
  - **form**：非必填空值跳过后续 validator（对齐 Element / Ant 约定）；新增导出 `isEmptyValue`。
  - **环保护**：cascader / tree / table 的所有递归改用祖先链判重，循环数据不再栈溢出（DAG 共享子树不受影响）。
  - **time-picker**：`generateTimeColumn` 对 `step <= 0` 兜底为 1（修复死循环）；`parseTime` 纳入秒的 NaN 判定并校验值域（`99:99:99` → null）。
  - **虚拟滚动**：定高场景 `first` 钳到 `total - 1`，修复数据收缩瞬间 `start > end` 的白屏。

  ## 中 / 低严重度修复
  - **popper**：`gap` / `padding` 非有限值兜底；shift 夹回改用视口真实边界（支持非原点视口）；新增主轴夹回（两侧都放不下时整体拉进视口）；箭头 padding 上界不超过弹出层一半。
  - **cascader**：`itemConfig` 字段映射补齐实现（value / label / children / disabled / leaf，缺失时回退标准键）；`searchNodes` 输出完整祖先链、大小写不敏感、结果上限 50。
  - **tree**：未加载的非叶子子树不再被「空子树恒真」误判为全选；禁用子树不参与级联收集。
  - **table**：`getStickyOffsets` 支持 px 字符串宽度；`sortTableRows` 非有限数排末尾；`clampColumnWidth` 对 NaN 兜底。
  - **pagination / transfer / calendar / select / utils**：`clampPage` 非有限值兜底（NaN 回首页，Infinity 落末页）；`moveTransferKeys` 清理幽灵勾选键（搬运结果与源区都不残留）；`filterTransferItems` label 缺失不抛错；`isCalendarDateDisabled` 归一反序 range；`getNextEnabledIndex` 全禁用时返回 -1；`getScrollbarWidth` SSR 安全。

  ## 结构性改动
  - 新增共享内核 `core/shared/sanitize`（`sanitizeNumber`）与 `core/shared/virtual`（`computeRange` / `getItemOffsetAt`），统一所有数值入口的净化与虚拟滚动算法；`virtual-list` 与 `table` 的两份定高实现改为薄封装委托。
  - `getThemeVars` 返回类型改为 `ThemeVars | undefined`（类型自洽）；`THEME_PRESETS` 数组顺序不变。

  ## 单测

  修正 `date-picker.spec.ts` 中把 bug 钉死的断言（`parseDate('')` 由 `not.toBeNull()` 改为 `toBeNull()`）；`focus-trap.spec.ts` 用桩补齐 inert 加锁 / 解锁路径；新增 `sanitize.spec.ts`、`virtual.spec.ts`、`theme.spec.ts`（SCSS 令牌与 `THEME_PRESETS[0]` 漂移护栏）及主要修复项的回归用例（`getField` 经 itemConfig 消费函数间接覆盖；`isCalendarDateDisabled` 反序区间、`isEmptyValue`、`getScrollbarWidth` 的直测在后续 changeset 补齐）。

- e38b52e: # 审计修复第二轮：健壮化 + shared 内核加固

  第二轮系统排查（递归环 / 数学危害 / 纯度 / 异步契约 / 日期对称性 / 测试与包面盘点）的修复汇总。全部旧导出保持兼容，无签名变更。

  ## 行为变化（下游需知晓，均非签名破坏）
  1. **sx 优先级**：`m` / `p` 简写不再无条件覆盖长手——优先级固定为「单边 > 轴组 > 简写」且与键序无关（`{ mt: 4, m: 2 }` 得 `marginTop: 32px`）。新增 `mergeSx(...sx)` 组合入口。排查确认现役下游未使用简写键，实际影响为零。
  2. **LhLocale**：`bump()` 对监听器逐个 try/catch（一个抛错不再阻断后续订阅者）；`setLocale` 未注册语言回退默认语言包（`getLocale()` 与 `t()` 不再脱节）；`add()` 改为对当前生效包**深合并**（旧实现整包替换会丢失未覆盖键）并对当前语言广播；`use()` 只写用户注册表遮蔽内置包，不再永久覆写 `locales['zh-CN']` 等内置注册项。
  3. **popper**：`shift: false` 现在同时豁免主轴夹回（此前主轴夹回无条件执行，与注释不符）；最后一道视口地板改为含 `padding`（与其它钳制约定一致）；`parsePlacement` 对类型联合之外的垃圾字符串回退 `bottom/center`；rect 字段非有限值净化为 0。
  4. **validateFormField**：同步抛错的 validator 按校验失败处理（取 `error.message`），不再穿透为未捕获异常；异步规则**不再短路**——首个 thenable 之后的所有规则仍会求值，结果并入同一个 Promise（旧实现会跳过异步规则之后的规则）。

  ## 递归环守卫补齐（栈溢出）
  - table：`flattenLeafColumns` / `buildHeaderCells` 的两个 walk 补祖先链判重（`getDepth` / `getLeafCount` 上轮已守卫）。
  - tree：`collectCascadeKeys` / `isSubtreeFullyChecked` 补判重；勾选回溯跳过禁用父级（不再把部分子树未勾选的禁用父写进勾选集）。
  - anchor：`flattenAnchorItems` / `collectAnchorIds` 补判重。

  ## shared 内核加固
  - **sanitize**：新增 `max` 选项；`min` / `max` 边界自身非有限时忽略（坏 prop 不再把 NaN 带回结果）；新增 `clamp` 原始钳制助手，input-number / slider 的 `clampValue` 与 popper 内部钳制收敛到同一实现。
  - **virtual**：`computeRange` 全参非有限净化（NaN scrollTop 曾产出 `slice(NaN)` 白屏窗口）。
  - **focus-trap**：`setInertOutside` 第三参 `locked` 实现为「额外豁免节点」语义（曾是死参数）；容器脱离文档后未解锁残留的 inert 所有权在再次加锁时自动释放。

  ## core 其余修复
  - pagination：`getPageCount` 双参净化（NaN/Infinity total 曾穿透为 NaN 页数）。
  - slider：`snapToStep` 对 `step <= 0` / 非有限回退纯钳制（`step=0` 曾产 NaN 值）。
  - notification：`groupNotificationsByPosition` 对未知 position 兜底进 `top-right`（脏数据曾 TypeError 殃及整队分组）。
  - input-number：计算结果非有限回退 [min, max] 内确定值；`precision` 净化到 [0, 100]（越界曾 RangeError）。
  - calendar：`clampDateToRange` 先归一反序区间（键盘导航不再钳到错误一端）。
  - image：`stepRotate` 归一到 [0, 360)（JS `%` 保留符号，负角度曾越界）。
  - cascader：`getChildren` 对 null / 原始值节点与非数组 children 返回空（去掉最后一个 `as any`）。
  - space：`resolveSpaceGaps` 对缺项 / 非数值元组兜底（不再产出 `"undefinedpx"`）。
  - date-picker：`formatDate` 年份补零到 4 位（year < 1000 恢复可回读）；两位年份归一去重为唯一实现。
  - transfer：`LhTransferItem.label` 类型放宽为 `label?: string`（与运行时契约一致，消除下游强转）。

- e38b52e: # 审计修复第三轮：打包缺口 / 逻辑 bug / 单例解耦 / 令牌一致性

  第三轮系统排查（打包导出 / 运行时正确性 / 全局可变状态 / 样式令牌 / 文档）的修复汇总。旧导出全部保持兼容，单例 API 保留并标 `@deprecated`。

  ## 打包与导出（CI 原本会放行的致命缺口）
  - **`es/core/index.js` / `lib/core/index.js` 从不产出**：`vite.config.ts` 的 `collectEntries()` 只遍历 `src/core` 的子目录，聚合文件 `src/core/index.ts` 是文件被跳过，而 `package.json` 的 `./core` 子路径导出正指向它们。已在入口收集中单独收录该文件。
  - **星号导出同名歧义**：`clampValue`（slider / input-number 同绑定再导出）、`computeWindow` / `LH_VIRTUAL_OVERSCAN`（shared/virtual / virtual-list 同绑定再导出）在 `es/index.d.ts` 被 TS 静默丢弃，造成运行时有、类型上没有的割裂。`src/core/index.ts` 显式重导出恢复对齐。
  - **`verify-dts.mjs` 加固**：新增 `es/` 与 `lib/` 的 `.js` 镜像存在性检查（直接兜住上一类缺口）；禁导入扫描从 `.d.ts` 扩展到 `.js` 并补 `import 'x'` / `require('x')` 两种形式；新增 `package.json` exports 目标文件存在性检查。镜像检查的口径为「运行时入口」（与 `vite.config.ts` 的 `collectEntries` 同规则），纯类型模块（各组件 `types.ts`、`src/types/**`）只被 `import type` 引用、Rollup 将其剔除出运行时图，无 `.js` 是预期行为，不在检查范围内。
  - **发布门加固**：`prepublishOnly` 改为 `build && verify:dts && verify:styles`（原写法重复执行已含步骤且漏掉质量门）；补 `keywords`。

  ## 逻辑 bug
  - **`parseDate` 丢失时间分量**：此前只解析年月日，`parseDate('2023-01-01 10:30:45', 'yyyy-MM-dd HH:mm:ss')` 的时刻被丢弃。现在按 `HH/mm/ss` 位置取值并参与回读校验（`25:00:00` 等越界值仍返回 null），与 `formatDate` 往返对称。串比 format 短（format 含时间 token 但串里缺分量）仍返回 null，不静默补零——这会掩盖 value-format 与实际值不匹配的 bug。
  - **`parseTime` 强制 mm 必填**：`formatTime(10,0,0,'HH')` 产出的 `"10"` 无法被 `parseTime('10','HH')` 解回。缺失分量现在按 0 补齐。
  - **`backtop` SSR 崩溃**：`window.matchMedia` 在无 window 环境（SSR / 部分 uniapp 运行时）直接 TypeError。加了与 `shared/popper` 同风格的 `typeof window` / `matchMedia` 双重守卫。
  - **`getWordCount` 空值崩溃**：react / uni 挂载前 `value` 可能为 undefined，`value.length` 抛错。兜底按空串处理。
  - **tree 未加载非叶子的勾选态反转**：`collectLeafKeys` 对「`isLeaf !== true` 且无 children」返回空数组，导致 `getNodeCheckState` 恒为 `unchecked`——而 `toggleCheckKeys` 会把该节点自身键写入 `checkedKeys`，出现"键在 checkedKeys 里却显示未选"。空子树时改用 `checkedKeys.includes(node.key)` 判定，与 `isSubtreeFullyChecked` 已留的分支语义一致。

  ## 全局单例 / 副作用解耦
  - **`formatMessage` 下沉共享内核**：实现从 `locales/locale.ts` 迁到 `core/shared/format`，rate / pagination 改从 shared 引入。`@lh-ui/share/core/rate` 的消费者不再被迫执行 `new LhLocale()` 的模块级副作用；locales 层再导出同一绑定，旧导入路径完全兼容。
  - **`upload` uid 去全局种子**：模块级 `uidSeed` 自增 + `Date.now()` 在三库各自打包时同毫秒会产出同号 uid。改用 `crypto.randomUUID()`（无该 API 的环境回退时间戳 + 随机数），`createUploadUid(prefix?)` 签名兼容默认前缀 `lh-upload`。
  - **date-picker adapter 显式参数透传**：`generateCalendarDays(year, month, selected, rangeStart, rangeEnd, today, firstDayOfWeek?, adapter?)` 接受可选适配器参数，默认取 `getDateAdapter()`。模块级单例 `setDateAdapter` / `getDateAdapter` 保留并标 `@deprecated`（多日期选择器实例会互相污染），内部默认路径不变。

  ## 样式令牌一致性
  - **4 处令牌名不匹配**（引用了 var.scss 未声明的令牌，实际不生效）：`--lh-line-height-primary` → `--lh-font-line-height-primary`（drawer / popconfirm / popover）；`--lh-spacing-medium` → `--lh-spacing-base`（space）；`--lh-loading-color` → `--lh-loading-text-color` 且 fallback 改为正文色（loading）；`--lh-notification-color` → `--lh-notification-content-color`（notification）。
  - **161 处 ElementPlus 遗留 fallback 色清洗**：24 个组件样式中的 `#409eff` / `#e6a23c` / `#f56c6c` / `#67c23a` / `#909399` / `#606266` / `#303133` / `#ebeef5` / `#c0c4cc` 全部按 `variables.scss` 的 lh-ui 调色板映射替换；顺带把 63 处同色小写形式统一为大写。所有命中均在 `var(--lh-*, #色值)` 的 fallback 位，无调色板外用途被误伤。
  - **266 处无 fallback 的 `var(--lh-*)` 补齐**：默认值取自 `var.scss` 的 `:root` 声明（`#{$lh-x}` 插值回查 `variables.scss` 解析为字面量）。组件局部令牌（同文件声明、同作用域消费，如 card 的 `--lh-card-*`）自动豁免；`apply-pattern` mixin 的三个令牌为用户传入语义，以 `/* no-fallback */` 注释显式豁免。`switch` 的两处硬编码 `#fff` 收敛为组件令牌 `--lh-switch-knob-color`。
  - **新增 `pnpm verify:styles`**：scss 侧此前无任何 lint 兜底（eslint 显式忽略 scss）。新脚本拦截 EP 调色板 9 色、无 fallback 的 `var(--lh-*)`（`/* no-fallback */` 行级豁免）、组件 scss 缺 `@use '../theme/common/index.scss' as *`；已接入 CI 末步与 `prepublishOnly`。顺带补齐 input-number / slider / switch / tag 四个缺 `@use` 的文件。

  ## 文档
  - README / README.en 的 `t()` 描述更正为支持 `{name}` 插值（原文称不插值，与实现及单测不符）；组件数与共享内核数更正为实际的 55 / 8。
  - ja / ko / de / fr 文件头的失效启用指引（`packages/constants/index.ts` 取消注释）改为真实状况：已注册登记，可直接 `setLocale` 切换。
  - AGENTS.md：`verify:dts` 的能力描述同步加固后的扫描范围；登记 adapter 迁移与 formatMessage 下沉；过渡类名双写的表述更正（enter 双写、leave 侧无需 `-leave-from`）；`normalize-styles.mjs` 标注已完成。

- e38b52e: # 审计修复第四轮：栅格越界 / 分页钳制 / 组件解耦

  第三轮验证通过后继续排查发现的问题，均为 P1/P2。导出面全部保持兼容。

  ## 逻辑 bug
  - **grid `span=0` + offset 越界**：`getColStyle({ offset: 6 })` 此前产出 `grid-column: 7 / span 24`，在 24 列栅格中从第 7 线占 24 列会越过右边界、迫使 grid 生成隐式轨道。span = 0 是「不占列、仅用于定位」的哨兵，现在改为 `7 / 25`（延伸到栅格末行）；显式 span 仍用 `span N`。
  - **`getPaginationRange` 不钳制 current**：UI 层透传的 `innerCurrent` 在受控模式下可能短暂越界（总数变小未同步 current），未钳制时当前页会落在显示窗口之外、省略号判定反转。入口先经 `clampPage` 归一到 `[1, pageCount]`。

  ## 低耦合改进
  - **calendar → date-picker 解耦**：`calendar/logic.ts` 此前从同级组件 `../date-picker` 引入 `compareDate` / `isDateDisabled` / `isSameDay` 等通用日期原语。这些原语下沉到新的共享内核 `core/shared/date`（含 `getDaysInMonth` / `getFirstDayOfMonth` / `isSameMonth`，及两位数年份归一），date-picker 按原导出面再导出，下游 `@lh-ui/share/core/date-picker` 的引用不需要改路径。`generateCalendarDays` 的再导出保留——日历网格算法本就是 date-picker 的职责，属语义性依赖。
  - **`getDefaultDelay` 三份重复收敛**：popconfirm / popover / tooltip 各自实现了同一段「undefined 回落」逻辑（且 tooltip 的 hide 默认值与另两者不同）。归一逻辑抽到 `core/shared/delay` 的 `resolveDelay`，各组件只声明自己的默认节奏；三处的 `getDefaultDelay` 导出与签名不变。

  ## 测试
  - 新增 `tests/unit/core/shared/date.spec.ts`（6 例：闰年、两位数年份归一、星期、只比较日期部分、禁用判定优先级）与 `shared/delay.spec.ts`（2 例：默认值回落、0 是有效值）。
  - grid 单测更新越界期望并补显式 span 用例；pagination 补 current 越界钳制用例；calendar 补源码级守卫，防止再退化回从 date-picker 引入通用原语。

- e38b52e: # 审计修复第五轮：运行时 bug + 导出可扩展性 + 验证脚本加固

  第五轮深审发现 4 个运行时 bug 与 1 个「多组件库核心」层面的导出盲区，并补齐验证脚本的兜底缺口。导出面全部向后兼容。

  ## 运行时 bug
  - **virtual-list 非有限入参崩溃**：动态高度路径的 `findVirtualRange` 未像共享内核 `computeRange` 那样净化入参——`overscan` 为 NaN 时 `start` 变 NaN，`items[NaN].offset` 抛 TypeError 直接中断渲染；小数 overscan 产出小数下标同样崩。现在 scrollTop/viewportHeight 的 NaN、overscan 的 NaN/负数/小数全部归一（overscan 是项数，向下取整；scrollTop 的 +Infinity 保留，过度滚动仍正确渲染尾部）。`buildVirtualItems` 的 NaN/非正 defaultSize 回落 `LH_VIRTUAL_ITEM_SIZE`。
  - **tree 禁用后代导致父级恒半选**：三处勾选函数对「禁用」的处理不一致——`collectCascadeKeys` / `isSubtreeFullyChecked` 跳过禁用子树，唯独 `getNodeCheckState` 用的 `collectLeafKeys` 不跳过。禁用后代计入分母但永不被 `toggleCheckKeys` 写入，父级勾选后恒显 indeterminate，破坏「父选中 ⇒ 全部可用后代选中」的不变量。新增内部 `collectCheckableLeafKeys`（跳过禁用子树），`collectLeafKeys` 语义不变、照常导出。
  - **select 高亮 -1 产出失效 aria id**：JSDoc 声明「-1 表示无高亮」，但 `getSelectOptionId` 只兜了 `!listboxId`，`listboxId` 存在时产出 `aria-activedescendant="lb-option--1"` 指向不存在的 DOM。现在非整数与负下标一律返回 undefined。
  - **form 异步校验 reject 未捕获 + 非法正则穿透成用户文案**：`runChecks` 只挂了 onFulfilled，异步 validator reject 时 Promise 直接 reject（同步抛错却按校验失败处理），UI 层 `Promise.all` 汇总时变成未捕获 rejection；`new RegExp(rule.pattern)` 对畸形正则抛 SyntaxError，其信息（如 "Invalid regular expression"）被当成字段错误文案展示给终端用户。现在异步 reject 与同步抛错同语义（取 error.message）；畸形正则单独 try/catch——`console.error` 告警开发者并跳过该 pattern，不阻塞用户提交。

  ## 导出可扩展性
  - **深路径导出盲区**：vite preserveModules 产出 `es/core/<组件>/<文件>.js` 这类扁平深文件，而 Node 的 exports 规范只认单星模式（实测 Node 24 直接忽略两段星号键），既有的单星 `./core/*` 只映射到目录桶 index.js——到不了 `es/core/tooltip/logic.js`。lh-ui-plus 有 10 处 `@lh-ui/<组件>/logic` 深导入，整体迁移时会 MODULE_NOT_FOUND。新增 `scripts/sync-exports.mjs`（`pnpm build` 末步）：扫描 `es/` 下每个**纯扁平**深目录（含 index 之外的直接子文件、且无子目录），为它生成 `./<bucket>/<dir>/*` 单星模式；有 .d.ts 才挂 types、有 .js 才挂 import、lib/ 有同名目录才挂 require。混合形态目录（es/locales、es/theme、es/types 既有扁平文件又有子目录桶）一个单星模式无法同时覆盖两种形状，只提示不生成。新增 58 个模式键；`./core/*`、`./styles/*` 等既有键一律不动。
  - **单组件编译 CSS 不可达**：58 个 `dist/<组件>/style.css` 随包发布但 exports 无任何子路径可用，无 SCSS 管道的消费方只能引全量包。新增 `./dist/*` 导出并在 README（中 / 英）登记用法。

  ## 验证脚本加固
  - **verify:dts 通配符活性检查**：旧实现对含 `*` 的导出目标整体跳过（`if (target.includes('*')) return`），三个最易漂移的映射完全不做校验，深路径盲区因此不可见。现在单星模式断言基目录存在且至少一个文件命中；多星模式直接判为死模式。
  - **verify:dts 模块标记校验**：`lib/package.json`（`{"type":"commonjs"}`）是 `require('@lh-ui/share')` 不报 ERR_REQUIRE_ESM 的唯一支撑，但 Rollup 每次清空 lib/、该文件只在 `build:styles` 重写——部分重跑会产出 Node 拒绝加载的 CJS 包。现在 verify:dts 校验 es/lib 两个标记文件的存在与内容。
  - **tsconfig.build.json `types: []`**：发布声明此前继承 `tsconfig.json` 的 `vite/client` 环境类型（vite 不在 dependencies 里）。src/ 目前零处使用 `import.meta.env`，显式清空防止日后泄漏进 .d.ts。
  - **verify:styles 空目录拦截**：`listScss` 返回 `[]` 时主循环空转、打印「检查 0 个 scss 文件」并 exit 0——styles/ 被清空时 CI 仍绿。现在 0 个文件直接失败。

  ## 测试
  - virtual-list：overscan 传 NaN/负数/小数不崩溃且回落正确；NaN scrollTop/viewportHeight；NaN/非正 defaultSize 回落。
  - tree：禁用子树下 `toggleCheckKeys` 与 `getNodeCheckState` 的交叉一致性（已用变异测试确认：回退修复使该用例失败、其余用例仍通过——既有套件只断言键集、从不验证显示态，正是 bug 漏掉的原因）。
  - select：`highlightedIndex: -1` 且 `listboxId` 有值时无 `aria-activedescendant`（既有用例恰好只测了 listboxId 缺失，绕过了 bug）；非整数下标返回 undefined。
  - form：异步 validator reject 返回错误文案；畸形 pattern 不穿透成用户文案（断言开发者告警被触发）。
  - 新增 `tests/unit/exports.spec.ts`：导出面结构不变量（目录桶与 `./dist/*` 存在、无多星模式、深路径条件三联形态正确、`./types` 纯类型）。产物侧一致性（目标存在 / 模式活跃）由构建后的 verify:dts 兜底，不在 test 步骤重复——es/ 被 gitignore，CI 的 test 在 build 之前跑。
  - 深路径用真实 Node `import()` / `require()` / tsc 实测：`@lh-ui/share/core/tooltip/logic`、`/core/date-picker/adapter`、`/core/icon/svgs`、`/core/shared/date`、`/core/shared/virtual`、`/core/button`、`/locales/lang/zh-CN`、`/utils/css-var` 的 ESM 与 CJS 解析全部通过；类型侧 `import type` 经 `types` 条件解析 `.d.ts` 通过（node16 moduleResolution 消费者实测）。

### Patch Changes

- # 修复 getNextListIndex 不循环模式跳过中间禁用项

  `core/shared/keyboard` 的 `getNextListIndex` 在 `loop: false` 下此前只要碰到任意禁用项就返回 -1，
  导致「中间项禁用、边界项可用」的列表无法导航到边界。现在不循环模式与循环模式行为一致：

  - 中间位置的禁用项照常跳过，继续向边界步进
  - 只有边界项本身被禁用时才返回 -1（无可用目标）

  单测同步补齐：新增边界项禁用的用例，并修正原断言（`getNextListIndex(items, 0, 1, { loop: false })`
  在中间项禁用时应得到边界下标而非 -1）。

## 0.1.0

### Minor Changes

- 首次发布：从 lh-ui-plus 提取的框架无关共享层——core 纯函数（56 组件逻辑 + shared 工具）、theme（SCSS 令牌 + TS 预设）、constants、locales（纯 emitter 版 LhLocale）、types、utils、组件样式源（唯一源，过渡类名双写兼容 Vue2/Vue3/React）。
