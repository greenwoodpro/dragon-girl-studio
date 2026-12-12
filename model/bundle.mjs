import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve, extname } from 'node:path'
import { promisify } from 'node:util'
import { build } from 'esbuild'
import { deflateSync, inflateSync, zipSync, unzipSync } from 'fflate'
import validator from 'gltf-validator'
import tailwindcss from '@tailwindcss/postcss'
import postcss from 'postcss'

const text = path => readFileSync(path, 'utf8')
const digest = data => createHash('sha256').update(data).digest('hex')
const json = obj => Buffer.from(JSON.stringify(obj, null, 2) + '\n')
const documentText = value => Buffer.from('\uFEFF' + value.trim().replaceAll(/\r?\n/g, '\r\n') + '\r\n')
const reading = JSON.parse(text('lib/studio-guide.json'))
const glb = readFileSync('public/dragon.glb')
const spec = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8'))
const presets = spec.scenes[spec.scene].extras.expressionPresets
const channels = [...new Set(spec.meshes.flatMap(m => m.extras?.targetNames ?? []))]
const exec = promisify(execFile)
async function checkMotion(...options) {
  const { stdout } = await exec(process.execPath, ['--import', 'tsx', 'model/check.ts', '--json', ...options], { timeout: 120000 })
  return JSON.parse(stdout)
}

console.info('校验 glTF、动画片段与实时演出…')
const [validation, clips, runtime] = await Promise.all([
  validator.validateBytes(glb, { uri: 'dragon.glb', format: 'glb', writeTimestamp: false }),
  checkMotion(), checkMotion('--live'),
])
assert.equal(validation.issues.numErrors + validation.issues.numWarnings, 0, JSON.stringify(validation.issues.messages.slice(0, 3)))
assert.equal(validation.info.hasDefaultScene, true)
const report = {
  model: 'public/dragon.glb', sha256: digest(glb), bytes: glb.length,
  vertices: validation.info.totalVertexCount, triangles: validation.info.totalTriangleCount,
  joints: spec.skins[0].joints.length, materials: spec.materials.length,
  actions: spec.animations.map(a => a.name), channels, expressions: Object.keys(presets),
  gltfValidator: { version: validator.version(), ...validation.issues }, clips, runtime,
  scope: '抽检所列部件对，排除腰部与尾根的设计连接区。非逐帧穷举，未覆盖任意手动关节组合。',
}
console.info('动作检查通过', { clips: clips.samples, runtime: runtime.samples })

const css = (await postcss([tailwindcss({ optimize: true })]).process(text('app/globals.css'), { from: resolve('app/globals.css') })).css
const compressedModel = deflateSync(glb, { level: 8 })
assert.equal(digest(inflateSync(compressedModel)), report.sha256)
const { outputFiles, metafile } = await build({
  stdin: {
    contents: `import { createRoot } from 'react-dom/client'; import { Studio } from './components/studio';
      import { inflateSync } from 'fflate';
      function embeddedModel() {
        const node = document.getElementById('embedded-model');
        const raw = atob(node.textContent);
        node.remove();
        const packed = new Uint8Array(raw.length);
        for (let i=0; i<raw.length; i++) packed[i]=raw.charCodeAt(i);
        const bytes = inflateSync(packed, { out: new Uint8Array(${glb.length}) });
        return URL.createObjectURL(new Blob([bytes], {type:'model/gltf-binary'}));
      }
      window.dragonAssets['/dragon.glb'] = embeddedModel();
      createRoot(document.getElementById('studio')).render(<Studio offline sizes={{'/dragon.glb': ${glb.length}}} />);`,
    loader: 'tsx', resolveDir: process.cwd(),
  },
  define: { 'process.env.NODE_ENV': '"production"' }, tsconfig: 'tsconfig.json', metafile: true,
  bundle: true, write: false, minify: true, jsx: 'automatic', target: 'es2022', platform: 'browser', legalComments: 'inline',
})
const media = ['knot.svg', 'sky.webp', 'gpt-reference.webp', ...readdirSync('public/icons').filter(n => /^(actions|faces)-\d+\.webp$/.test(n)).sort().map(n => 'icons/' + n)]
const dataUri = (path, mime) => `data:${mime};base64,${readFileSync(path).toString('base64')}`
const assets = Object.fromEntries(media.map(p => ['/' + p, dataUri('public/' + p, extname(p) === '.svg' ? 'image/svg+xml' : 'image/webp')]))
const fontDir = 'node_modules/@fontsource-variable/noto-sans-sc/'
const copy = Object.keys(metafile.inputs).filter(p => /^(components|lib)\//.test(p)).map(text).join('') + 'GPT 龙娘 · 离线交互版'
const chars = [...new Set([...copy].map(c => c.codePointAt(0)))]
const fontCSS=readFileSync(fontDir+'index.css','utf8').match(/@font-face\s*\{[^}]*\}/g).filter(rule=>{
  const ranges=[...rule.matchAll(/U\+([0-9a-f]+)(?:-([0-9a-f]+))?/gi)]
  return ranges.some(([,a,b=a])=>chars.some(c=>c>=parseInt(a,16)&&c<=parseInt(b,16)))
}).join('').replace(/url\(\.\/(files\/[\w.-]+)\)/g,(_,file)=>`url(${dataUri(fontDir+file,'font/woff2')})`)
const packageRoots = new Set([fontDir, 'node_modules/tailwindcss', 'node_modules/tw-animate-css', 'node_modules/shadcn'])
for (const input of Object.keys(metafile.inputs)) {
  const root = input.match(/^.*node_modules\/(?:@[^/]+\/)?[^/]+/)
  if (root) packageRoots.add(root[0])
}
const notices = new Map()
for (const root of packageRoots) {
  const pkg = JSON.parse(text(root + '/package.json'))
  const licenses = readdirSync(root).filter(name => /^(license|licence|notice)(\.(txt|md))?$/i.test(name))
  const body = licenses.map(file => text(root + '/' + file).trim()).join('\n\n')
  notices.set(`${pkg.name} ${pkg.version}`, body || pkg.license || 'See package distribution')
}
const licenses = [...notices.keys()].sort().map(key => `${key}\n${notices.get(key)}`).join('\n\n———\n\n')
const escapeScript = s => s.replaceAll(/<\/script/gi, '<\\/script')
const html = Buffer.from(`<!doctype html>
<html lang="zh-CN" class="bg-background">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>GPT 龙娘 · 离线交互版</title><link rel="icon" href="${assets['/knot.svg']}">
<style>${fontCSS}${css}:root{--type-geist:'Noto Sans SC Variable'}</style>
</head>
<body class="font-sans antialiased">
<div id="studio"></div><noscript>请使用启用 JavaScript 和 WebGL 2 的浏览器打开。</noscript>
<script id="embedded-model" type="application/octet-stream">${Buffer.from(compressedModel).toString('base64')}</script>
<script>
window.dragonAssets=${JSON.stringify(assets)};
${escapeScript(outputFiles[0].text)}
</script>
<script type="text/plain" id="third-party-notices">${escapeScript(licenses)}</script>
</body></html>`)

const sections = list => list.map(({ title, text }) => `【${title}】\n${text}`).join('\n\n')
const guide = documentText(`GPT 龙娘  /  交互式三维角色\n
快速开始：解压后双击 public/dragon-studio.html，或用桌面浏览器打开它。
只想离线互动时，请单独保留这一个 HTML。无需安装开发环境或联网加载素材。
只想导入角色时，请使用 public/dragon.glb。原始参考图在 public/gpt-reference.webp。

${sections(reading.guide)}

—— 工程索引 ——

STUDIO-NOTES.txt      制作手记《${reading.journal.title}》
MODEL-REPORT.json     本次 GLB 规范、动作与接触抽样的实际结果
EXPRESSIONS.json      预设名与形变权重；未列出的通道回到 0
SHA256SUMS.txt        包内文件的 SHA-256 摘要（不包含清单本身）
THIRD-PARTY.txt       离线依赖与字体的许可说明
app/、components/     Next.js 入口、控制台、下载与阅读组件
lib/                  镜头、材质、交互、骨骼约束、表情和动画混合
model/                TypeScript 建模、骨骼动画、检查与打包脚本
public/               模型、离线成品、原始三视图、云景与按钮素材

—— 模型与检查 ——

格式：glTF 2.0 二进制，米制，Y 轴向上。顶点颜色与材质保存在文件内，不依赖外部贴图。
结构：${report.vertices} 个顶点，${report.triangles} 个三角面，${report.joints} 个骨骼节点，${report.materials} 种材质。
动作：${report.actions.join(' / ')}。坐具跟随 Sit 片段出现。
表情：${channels.length} 个命名通道，${report.expressions.length} 套组合。配方也保存在场景 extras.expressionPresets 中；通用查看器未必提供预设按钮。

Khronos glTF Validator：${report.gltfValidator.numErrors} 个错误、${report.gltfValidator.numWarnings} 个警告。
动作检查：${clips.samples} 个烘焙及收翼卷尾样本，${runtime.samples} 个实时与过渡样本；每次核查 ${clips.checkedPairs.length} 组部件对。另查两手各五指与掌缘的连通性、坐姿手指间隙、走跑踝关节轨迹、开背与后腰截面。Knees 取大腿至小腿网格，Feet 为脚踝到鞋口的外露皮肤，Slipper、Outsole 分别为鞋帮与细跟、鞋底与跟垫。两脚的皮肤与鞋沿对齐 ${clips.shoeRimVertices} 个边界点，站姿前掌及后跟最大离地偏差 ${clips.stanceContactErrorMm} 毫米。另查双鞋之间、鞋脚与裙布、发束与 Ear 耳廓的穿插。裙侧的褶边现属于 Satin 主裙，Ruffles 仅用于臂环花边。Sleeves 是左右两片缠绕臂布，每片从上臂螺旋缠绕至肘侧垂摆，验证连接和绑定范围，并检查臂布与外裙 Skirt、衬里 Lining 的相交。实时衣发物理与分层拆解在预览及离线版中运行。另查 8 组前发、双臂扣饰、双腿链、耳坠及上衣随动的动画轨道、峰值和限幅；旋转峰值见 peakRotationDegrees，位移峰值见 peakTranslationMm。GLB 保留烘焙结果，不包含实时求解器。
${report.scope}

—— 给二次开发者 ——

建议将解压后的工程作为独立 GitHub 仓库管理。工程根目录是 package.json 所在目录；本版使用 Node.js 24 和 ${JSON.parse(text('package.json')).packageManager}。
依赖安装：pnpm install --frozen-lockfile；开发预览：pnpm dev；生产构建：pnpm build。
脚本：pnpm assets 重新处理图像；pnpm model 重新导出模型；pnpm check:model 和 pnpm check:live 分别复查动作与实时切换；pnpm release 重建、校验并打包。
压缩包不递归包含自身，也不包含 node_modules、.next、Git 历史或私密配置。要在解压出的站点再次提供 ZIP 下载，请先用 pnpm release 生成 public/dragon-source.zip，再做生产构建。

口型接口：场景就绪后传入 window.dragonLipSync({jawOpen:0.5, round:0.2, smile:0.1})；各项取 0 至 1，传 null 释放控制。此接口不录音，也不自动识别语音。
参考图与标志的权利归相应权利人所有，工程包不授予额外的商用或品牌许可。`)
const journal = documentText(`GPT 龙娘  /  制作手记\n\n${reading.journal.title}\n\n${sections(reading.journal.sections)}\n\n对照图：public/gpt-reference.webp`)
const sources = ['app','components','lib','model'].flatMap(base => readdirSync(base, { recursive: true })
  .filter(file => /\.(tsx?|mjs|css)$/.test(file)).map(file => `${base}/${file.replaceAll('\\', '/')}`))
const included = [
  '.gitignore', 'README.md', 'V0-PROMPT.md', 'package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'tsconfig.json',
  'next.config.mjs', 'postcss.config.mjs', 'components.json', 'lib/studio-guide.json', ...sources,
  ...media.map(file => 'public/' + file), 'public/sky.png', 'public/actions.png', 'public/faces.png',
]
const entries = {
  'START-HERE.txt': guide,
  'STUDIO-NOTES.txt': journal,
  'MODEL-REPORT.json': json(report),
  'EXPRESSIONS.json': json(presets),
  'THIRD-PARTY.txt': documentText(licenses),
  'public/dragon.glb': glb,
  'public/dragon-studio.html': html,
  ...Object.fromEntries(included.sort().map(path => [path, readFileSync(path)])),
}
entries['SHA256SUMS.txt'] = Buffer.from(Object.keys(entries).sort().map(path => `${digest(entries[path])}  ${path}\n`).join(''))
const archive = zipSync(entries, { level: 6 })
const restored = unzipSync(archive)
for (const [path, bytes] of Object.entries(entries)) assert.ok(bytes.equals(restored[path]), `Archive mismatch: ${path}`)
assert.equal(digest(readFileSync('public/dragon.glb')), report.sha256, 'The model changed while bundling')
for (const path of ['MODEL-REPORT.json', 'EXPRESSIONS.json', 'START-HERE.txt', 'STUDIO-NOTES.txt', 'THIRD-PARTY.txt', 'SHA256SUMS.txt']) {
  writeFileSync(path, entries[path])
}
writeFileSync('public/dragon-studio.html', html)
writeFileSync('public/dragon-source.zip', archive)
console.info({ html: html.length, zip: archive.length, files: Object.keys(entries).length, sha256: digest(archive) })
