/* 一次性对照脚本（share 仓内长期保留）：自研 qrcode 编码器 vs
 * qrcode-generator@1.4.4（kazuhikoarase，MIT，从 npm registry 下载至
 * ../node_modules/.cache/lh-ui-qrcode-reference/qrcode-generator/）。
 * 字节模式逐模块比较：同一 version/level，掩码从参考矩阵格式信息反解。
 *
 * 用途：core/qrcode 后续改动后的回归对照（非门禁，需人工准备依赖）。
 * 依赖位置：把 qrcode-generator 包的 qrcode.js 与 qrcode_UTF8.js 放到
 * ../node_modules/.cache/lh-ui-qrcode-reference/qrcode-generator/ 下（仓内
 * gitignore 的 cache 目录）。
 */
/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('node:fs')
const path = require('node:path')

const refDir = path.resolve(__dirname, '../node_modules/.cache/lh-ui-qrcode-reference/qrcode-generator')
const files = ['qrcode.js', 'qrcode_UTF8.js']
if (!files.every((f) => fs.existsSync(path.join(refDir, f)))) {
  console.log('skip: 参考库未就绪（依赖见文件头注释）')
  process.exit(0)
}
globalThis.eval(fs.readFileSync(path.join(refDir, 'qrcode.js'), 'utf8'))
globalThis.eval(fs.readFileSync(path.join(refDir, 'qrcode_UTF8.js'), 'utf8'))
const qrcode = globalThis.qrcode
const mine = require('../lib/core/qrcode/logic.js')

function extractMask(ref) {
  const bits = []
  for (let i = 0; i < 6; i++) bits.push(ref.isDark(i, 8) ? 1 : 0)
  bits.push(ref.isDark(7, 8) ? 1 : 0)
  bits.push(ref.isDark(8, 8) ? 1 : 0)
  bits.push(ref.isDark(8, 7) ? 1 : 0)
  for (let i = 9; i < 15; i++) bits.push(ref.isDark(8, 15 - i - 1) ? 1 : 0)
  let raw = 0
  for (let i = 0; i < 15; i++) raw |= bits[i] << i
  raw ^= 0x5412
  return (raw >>> 10) & 7
}

const texts = [
  'https://lhgb.top',
  'HELLO WORLD',
  'lh-ui 家族组件库：双血脉、八仓齐发',
  '0',
  'A'.repeat(100),
  '中文二维码测试，水墨国风组件库。'.repeat(5),
  'https://www.nayuki.io/page/creating-a-qr-code-step-by-step?test=1&foo=bar',
  '龙'.repeat(200),
  'x'.repeat(1000),
  '双血脉八仓齐发'.repeat(80),
]

let fail = 0
for (const level of ['L', 'M', 'Q', 'H']) {
  for (const text of texts) {
    let auto
    try {
      auto = mine.encodeQrcode(text, { level, margin: 0 })
    } catch (e) {
      console.log(`SKIP ${level} "${text.slice(0, 16)}…" ${e.message.slice(0, 20)}`)
      continue
    }
    const ref = qrcode(auto.version, level)
    ref.addData(text, 'Byte')
    ref.make()
    if (ref.getModuleCount() !== auto.size) {
      console.log(`SIZE MISMATCH v${auto.version} ${level}`)
      fail++
      continue
    }
    const mask = extractMask(ref)
    const my = mine.encodeQrcode(text, { version: auto.version, level, mask, margin: 0 })
    let diff = 0
    for (let y = 0; y < my.size; y++) {
      for (let x = 0; x < my.size; x++) {
        if (ref.isDark(y, x) !== my.modules[y][x]) diff++
      }
    }
    if (diff) fail++
    console.log(
      `${diff === 0 ? 'OK ' : 'DIFF'} v${auto.version} ${level} mask${mask} size=${my.size}` +
        (diff ? ` diff=${diff}` : ''),
    )
  }
}
console.log(fail === 0 ? '\nALL MATCH' : `\n${fail} MISMATCH`)
process.exit(fail === 0 ? 0 : 1)
