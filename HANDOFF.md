# 交接文档 · 下个会话从这里开始

> 最后更新：2026-12-12 23:xx
> 本文档面向下一个会话的 agent，读完即可接手，不需要翻前面的对话。

---

## 一、项目是什么

**龙娘 3D 建模工程** —— 依据三视图参考图，在浏览器里还原一个可交互的三维角色。

- **参考图**：`public/gpt-reference.webp`（正/侧/背三视图）
- **角色**：白发龙娘，龙角、精灵耳、白色礼服、龙翼、粗龙尾，冷白配淡紫
- **状态**：**进行中（WIP）**，模型尚未完成
- **工作流**：主要在 **v0.app** 上迭代，导出 zip 后由本会话合并进仓库

## 二、两个必须分清的目录

这是上个会话反复强调的点：**工程文件** 和 **DSH 自身配置** 是两回事，不要混。

### A. 工程文件（用户的建模项目）

```
D:\OneDrive\Desktop\artifact\龙娘建模\
```

- Git 仓库，远程 `https://github.com/greenwoodpro/dragon-girl-studio`
- 当前 HEAD：`3980d94 第四轮迭代：独立鞋履模块、脚部与裙边修复`
- 大小约 85MB（含 .git）

### B. DSH 自身配置（不是工程的一部分）

```
C:\Users\Administor\.dsh\
├── .env                          # GITHUB_PAT 在这里
├── profiles\desktop\             # GUI 用的 profile（全局生效）
│   ├── cordis.patch.yml          # 用户配置
│   └── node_modules\@local\github-connector\   # 我装的 GitHub 连接器
└── profiles\desktop\node_modules\dsh-wb-skin\  # 皮肤插件（气泡白框来源）
```

**改工程不要动这里，改这里不要动工程。**

## 三、GitHub 连接器（已配好）

| 项目 | 状态 |
|---|---|
| 连接器包 | `@local/github-connector`（纯配置 bundle，0 体积） |
| 原理 | 挂 GitHub 官方托管 MCP `https://api.githubcopilot.com/mcp/` |
| 凭据 | `GITHUB_PAT` 写在 `C:\Users\Administor\.dsh\.env` |
| 关键配置 | **`expandTemplates: true` 必须为 true**，否则 `${credential:GITHUB_PAT}` 会被当字面量发出去，报 `IDE token is malformed` |
| 生效 | 需要重启 DSH，工具列表才会出现 `mcp__github__*` |

**当前会话没用 MCP 工具**，全程走 GitHub REST API + git push，效果一样。

### ⚠️ 待办：Token 要换

Token 明文暴露在会话记录里了，**建议作废重发**：

1. https://github.com/settings/tokens → 删掉旧的
2. 新建 classic token，勾 `repo` + `workflow` + `read:org`
3. 只改 `.env` 里 `GITHUB_PAT=` 那一行，配置不用动

## 四、迭代历史

| 轮次 | 提交 | 内容 |
|---|---|---|
| 初版 | `200f715` | 工程入库，中文 README |
| 第三轮 | `30f25f0` | 后掠龙角、二次元侧脸、松散长发、露背腰线、龙尾脊鳞、连续袍袖 |
| 文档 | `6177923` | 记录第四轮待修问题，重写 v0 提示词 |
| 第四轮 | `3980d94` | 新增 `model/slipper.ts` 独立鞋履模块，模型 22.9MB |

## 五、当前待修问题（第四轮之后仍存在）

按优先级，逐条对应参考图：

1. **鞋和脚** —— 穿模。参考图是白色缎面尖头高跟鞋，鞋头小玫瑰金属饰，脚背裸露，脚踝珍珠+紫宝石绑带
2. **裙边不是独立飘带** —— 之前误判为丝带，实际是**长袍衣摆自身的褶皱边缘**，同一块布料的波浪裙边，要合并回裙摆结构
3. **侧脸轮廓** —— 二次元特征不足，需要鼻尖小翘角、下颌线锐利、眼窝深、睫毛长
4. **耳朵** —— 精灵耳与头发穿插
5. **头发** —— 仍偏糊，需要一缕缕分得开、有空气感、发尾自然散开
6. **胸部与侧胸** —— 侧面轮廓与参考图不符，需自然挺立曲线、腋下过渡平滑
7. **龙角** —— 根部连接、弧度、环状纹理、后视间距
8. **其他** —— 脚踝绑带珍珠宝石、裙摆蕾丝边、玫瑰装饰层次

## 六、代码位置索引

| 问题 | 文件 | 关键位置 |
|---|---|---|
| 鞋和脚 | `model/slipper.ts`（新）、`model/body.ts` | `leg()` 第 107-121 行 |
| 裙边/飘带 | `model/skirt-panels.ts`、`lib/skirt.ts` | 裙摆分片与物理 |
| 侧脸 | `model/portrait.ts` | `profile()` 第 13 行 |
| 头发 | `model/hair.ts` | `layer()` 第 33-46 行 |
| 龙角/翼/尾 | `model/dragon.ts` | `wing()`、`chain('Tail',...)` |
| 步态支撑 | `model/gait.ts` | `shoeHeight()` 第 24 行 |
| 服装 | `model/couture.ts` | 服装构造 |

## 七、v0.app 工作流（重要）

提示词在仓库根目录 **`V0-PROMPT.md`**，直接复制代码块到 v0.app 发送。

### 铁律

1. **不用 artifact** —— 会打断主预览连贯性
2. **右侧预览出结果**，预览界面要有「工程文件下载」能打包 zip
3. **每次严格 27 分钟内**，25 分钟就开始收尾，超时会被强制截断丢进度
4. **转身靠角色自身动作旋转**，不要转相机
5. **一次只修 1-2 项**，贪多每项都不到位

### 更新流程

v0 导出 zip → 解压覆盖 `D:\OneDrive\Desktop\artifact\龙娘建模\` → 校验 SHA256 → 提交推送

**注意**：v0 导出的 zip 会覆盖 `.gitignore`，每次都要检查是否丢了 `/dragon-source.zip` 忽略规则。

## 八、仓库约定

### 压缩包

- **根目录 `dragon-source.zip`** —— v0 导出的输入包，**不入库**，用 `/dragon-source.zip` 忽略
- **`public/dragon-source.zip`** —— `pnpm release` 生成的站点下载产物，**要保留**，v0 加了 `!public/dragon-source.zip` 例外

两者别搞混，`.gitignore` 里现在两条规则都有。

### 校验

每次覆盖后核对 SHA256：

```powershell
# dragon.glb 和 dragon-studio.html 都要与 SHA256SUMS.txt 一致
```

## 九、本地环境

| 项目 | 值 |
|---|---|
| Node.js | 24（`C:\Program Files\nodejs\node.exe`） |
| pnpm | 12.3.4（项目指定） |
| Git | 2.53.0 |
| Python | 3.12（`D:\Python312\python.exe`，可用于 YAML 校验） |

### 常用命令

```bash
pnpm install --frozen-lockfile   # 装依赖
pnpm dev                          # 开发预览
pnpm build                        # 生产构建
pnpm model                        # 重新导出模型
pnpm check:model                  # 复查动作
pnpm release                      # 重建+校验+打包
```

## 十、UI 问题记录（DSH 自身，非工程问题）

用户问过「为什么我发的消息会包在白色轮廓里」。

**结论：这是皮肤插件的设计，不是 bug。**

- 来源：`dsh-wb-skin` 的 `[data-message-bubble]` 规则
- 该规则给**用户消息气泡**加背景：`color-mix(in srgb, var(--dsw-specific-bubble) var(--dsh-any-bubble-pct,100%), transparent)`
- 透明度变量 `--dsh-any-bubble-pct` 由 `dsh-background-by-model` 插件设置
- **用户气泡和助手回复本来就都有气泡**，只是助手回复的卡片样式更明显，所以看起来像「只有回复才有框」

如果要调整，改 `dsh-wb-skin/client.js` 里那条规则，或调整 background 插件的 bubble 透明度设置。**不要动工程仓库。**

---

## 十一、下个会话第一步

```powershell
cd "D:\OneDrive\Desktop\artifact\龙娘建模"
git log --oneline -3
git status
```

确认干净后，按用户指示继续：

- 要**继续建模** → 看 `V0-PROMPT.md`，让用户在 v0.app 上跑
- 要**直接改代码** → 按第六节的索引定位，改完 `pnpm model` 重新导出
- 要**推仓库** → 记得根目录 zip 不入库

## 十二、给用户的提醒

- ✅ 工程和配置已分离，交接文档就是本文件
- ⚠️ **GitHub Token 建议更换**（暴露在会话记录里了）
- ⚠️ 当前会话的 MCP 连接器需**重启 DSH** 才生效
