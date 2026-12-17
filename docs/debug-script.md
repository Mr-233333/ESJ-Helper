# ESJ Helper 调试脚本协议

适用于 2.7.2-alpha.3。导入文件是声明式 JSON，只能按顺序调用本文的 20 项内置接口。无需启用[普通导出诊断](diagnostics.md)。普通诊断被动记录用户自己的导出。调试会主动执行已确认的操作，单独保存结果。

## 第一次运行

把下面内容另存为 UTF-8 的 `cache.json`，在「更多设置 → 诊断与调试 → 导入调试脚本」中选择它。核对警告中的用途与接口名，确认运行。点「导出调试报告」旁的「导出」保存 JSON。

```json
{"type":"esj-helper-debug-plan","schemaVersion":2,"steps":[{"op":"inspect.cache"}]}
```

在浏览器里用脚本管理器运行本候选。四个只读接口可在有设置入口的任意匹配页面执行。其余操作请从有权访问的 ESJ Zone HTTPS 作品详情页开始，等待目录就绪。需要登录时先自行登录。跨页时使用不含查询参数的标准详情页，同一标签内只运行一份计划。

## 文件与兼容

- [JSON Schema](debug-script.schema.json) 采用 Draft 7。文件最大 32768 字节。使用标准 JSON、双引号、布尔值 `true` 和 `false`，不加注释、尾逗号或重复键。所有字段名、枚举值和接口名区分大小写。未知字段、空值、URL、选择器、脚本、凭据或自定义参数整份拒绝，确认前不运行步骤。
- 根对象必填 `type` 固定为 `esj-helper-debug-plan`，`schemaVersion` 为整数 2，`steps` 为非空数组。可选 `mode` 为 `interactive`（默认）或 `direct`，`onError` 为 `stop`（默认）或 `continue`，`onFinish` 为 `manual`（默认）或 `prompt`。后者在结果可用时询问是否下载，取消仍可手动保存。
- 每步必填字符串 `op`。可选 `args` 为参数对象，省略等于空对象。`repeat` 为 1–3 的整数，默认 1，逐次执行同一步。`assert` 只能是该接口表内的一项字符串，默认不附加断言。指定后仅当相应标志严格为 true 才通过。没有变量、表达式、跳转或隐式循环。
- Alpha.2 的 v1 仍可用。只接受 type、schemaVersion 和 steps 三个字段，steps 为 1–4 个互不重复的只读接口名字符串。逐项继续，手动保存。v1、v2 均导出本版报告。

```json
{"type":"esj-helper-debug-plan","schemaVersion":1,"steps":["inspect.cache","check.conversion","inspect.chapter","check.font"]}
```

Schema 验证结构。导入器另行核对字节数、重复字段、主备不相同、展开预算、面板状态和操作顺序。任何一项不合法都拒绝整份文件。确认只按首次调用顺序列出接口，省略参数与重复项。运行前请自行核对原文件中的目标、联网范围和文件保留选项。

## 接口表

未列参数的接口只接受空对象。除特别标明外，参数可选，枚举均为字符串。书号和章号使用 1–12 位十进制数字字符串，首位不能为零。编号只用于在站内定位，不进入报告。

| 接口 | 适用页面、参数及行为 | 可选 assert |
| --- | --- | --- |
| `inspect.cache` | 只读当前来源四类资源及原生 Brotli 状态，未缓存属正常状态 | — |
| `check.conversion` | 用现有 OpenCC 词库实测「軟體與滑鼠」转成「软件与鼠标」 | — |
| `inspect.chapter` | 分类已载入的章节。详情页没有章节正文时不适用 | — |
| `check.font` | 字体 Worker 解码内置样本。仅在需要时读已有 Brotli 字典 | — |
| `inspect.catalog` | 详情页，核对原始目录，返回正文章数和附加章数 | — |
| `panel.open` | 点击真实下载入口，等待面板可用，清除此前选章 | — |
| `select.chapter` | 详情页，必选一种定位方式。`id` 指定章号，可加不同的 `fallback` 章号，仅主章不在目录时尝试。`position` 为正文目录 1–10000 的整数序位。`match` 只支持 `comicArt`，取首个同时含漫画和艺术的标题，接受简繁字形。面板已开时同步起止控件 | — |
| `sample.language` | `scope` 默认 `catalog` 对全目录分散抽样，`selected` 只判定已选章。复用实际检测缓存 | `reuse` 有缓存且没有新取样请求，`mapped` 全部判为混淆 |
| `export.configure` | 每次从默认值设置本次计划的导出选项。`script` 为 original（默认）、simplified、traditional。`engine` 为 site（默认）、opencc。`idioms` 为布尔值，默认 false，仅 OpenCC 转换时有效。`font` 为 optimize（默认）、keep、skip，仅 EPUB 生效 | — |
| `export.start` | 已选单章。必填 `format` 为 txt 或 epub。`mode` 可单次覆盖根模式。`keep` 布尔值默认 false，true 时在成功分析后尝试另存含作品内容的测试文件 | — |
| `export.wait` | `stage` 为 preparing、chapterProgress、images、packing 或 complete（默认）。指定中间阶段只核对是否到达，仍须等待完成或取消 | — |
| `export.cancel` | 取消当前导出并判定预期取消。已完成才取消会失败。与停止整份调试不同 | — |
| `panel.observe` | 读取已打开面板的就绪、结果、忙碌、进度、取消、提示和动画状态 | `ready`、`result` |
| `panel.return` | 结果页点击返回下载设置，验证可继续操作 | — |
| `panel.close` | 关闭本次调试打开的闲置面板或结果页，保留单章选择供直接对照 | — |
| `artifact.inspect` | 查看最近生成文件的标题差异、字体条目及绑定标志。`title` 核对成品章标题与按选项从原始标题推得的期望，`bound` 检查 EPUB 字体文件和正文引用，`normal` 检查普通章 | `title`、`bound`、`normal` |
| `artifact.compare` | 比较同页相邻两次可分析的导出。正文按生成的正文文本比较，字体按非空字体条目字节比较。只输出相等标志 | `sameBody`、`sameTitle`、`sameFonts` |
| `site.book` | 关闭面板后前往同一来源的详情页，必填 `id` 为书号，需要私有续跑能力 | — |
| `site.language` | 关闭面板后通过原站按钮切换，必填 `value` 为 original、simplified、traditional 或 restore（恢复起始语言）。需要持久化验证时再调用刷新 | — |
| `site.reload` | 关闭面板后实际刷新当前详情页并续跑，需要私有续跑能力 | — |

## 顺序和权限

交互模式先打开面板，选一章，配置转换，启动后等待或取消。转换选项驱动面板控件，字体策略作为临时任务参数传给导出器。运行中只能观察面板、等待或取消。再次交互导出前必须返回设置。直接模式在面板关闭时复用 TXT 或 EPUB 业务函数，单路执行，不证明面板通过。直接 EPUB 不附简介，语言和目录按直接模式设置。两种模式默认都在内存分析文件，不接管其他下载。跨书、切换语言和刷新后重新选章，不能跨这些边界比较内存文件。刷新和跨书后重新配置转换参数。

- 每份最多 96 个展开步骤，12 次启动、6 次抽样、5 次语言操作，跨书和刷新合计最多 4 次。每次只导出指定单章，不自动扩大到全书。目录不存在、选章不唯一匹配所需路径或会连带附加章时请核对目录。不可读或密码章不自动解锁，不绕过访问限制，不因请求失败换章。
- 整份限时 240 秒，最多 96 次受控读取或导航，含重试、图片分块和依赖加载。浏览器加载页面附属资源及站点自身行为不在计数内。只读检查每项限时 5 秒。面板等待约 8 秒，中间阶段等待约 60 秒，站点语言等待约 3 秒。系统挂起或同步处理时到恢复执行再检查超时。
- 前四项只读，不抓章、不补依赖、不修缓存。其余接口可能读取原始目录、抽样、正文、封面、插图及转换或字体依赖，沿用脚本正常缓存和授权。原站语言按钮可能改变网站保存的语言。配置只影响本轮，不改长期导出偏好。仅 `keep:true` 会尝试保存小说文件，系统可能阻止自动下载。报告从不自动上传。
- 运行时点设置中的「取消」或面板「停止调试」。离开设置或意外导航会中止。退出清理当前任务，尝试恢复本轮切换的站点语言，若检测到用户另行选择则不覆盖。浏览器强退、网络跳转失败或网站不接受切换时，人工核对并恢复语言。
- 跨页依赖脚本管理器私有读写和当前标签会话存储。仅在计划规定的跳转前写入短期私有任务，包含原计划、游标和脱敏进度，页面会话只保存关联随机值。下一页一次性读取并清空私有任务，核对同源、精确路径、版本、45 秒时限、步骤和预算。异常目标或过期拒绝续跑。中途强关可能遗留失效记录，下一次任务可覆盖。无私有存储时用同页计划。
- `stop` 遇异常或未执行停止，`continue` 尝试后续独立步骤。页面切换或面板打开失败、取消、超时及预算耗尽时停止，避免误用目标。计划重跑需重新导入确认。

## 可直接改用的例子

核对第一章实际文件的标题，并验证返回设置。若详情页没有可读第一章，先核对目录。

```json
{"type":"esj-helper-debug-plan","schemaVersion":2,"onFinish":"prompt","steps":[
  {"op":"panel.open"},
  {"op":"select.chapter","args":{"position":1}},
  {"op":"export.configure","args":{"script":"simplified","engine":"opencc","idioms":true}},
  {"op":"export.start","args":{"format":"txt"}},
  {"op":"export.wait"},
  {"op":"artifact.inspect","assert":"title"},
  {"op":"panel.observe","assert":"result"},
  {"op":"panel.return"},
  {"op":"panel.close"}
]}
```

排查重复抽样与混淆章转换。仅在第一章确为混淆章时采用下列断言。普通章可能因转换产生预期差异。

```json
{"type":"esj-helper-debug-plan","schemaVersion":2,"mode":"direct","onError":"continue","steps":[
  {"op":"sample.language","repeat":2},
  {"op":"select.chapter","args":{"position":1}},
  {"op":"export.start","args":{"format":"epub"}},
  {"op":"export.wait"},
  {"op":"artifact.inspect","assert":"bound"},
  {"op":"export.configure","args":{"script":"simplified","engine":"opencc","idioms":true}},
  {"op":"export.start","args":{"format":"epub"}},
  {"op":"export.wait"},
  {"op":"artifact.compare","assert":"sameBody"}
]}
```

## 报告和排障

`schemaVersion` 为报告版本 2，`version` 为候选版本，`result` 为终态，`counts` 按状态计数，`elapsedMs` 为总耗时，`requests` 为受控请求数，`dropped` 为裁剪数，`restored` 在切过语言时记录恢复尝试。`results` 按展开顺序列出 `index`、`step`、`status`、`atMs`、`durationMs`、可选 `reason` 和 `data`。时间以毫秒为单位，相对于本轮开始。报告只在本页保留，手动保存或在结束提示中下载。关闭页面前请保存。

| 状态或原因 | 判断与处理 |
| --- | --- |
| pass、observed、na、skipped、error | 通过、仅观察、不适用、未执行、异常。仅观察不代表验证成功。9 项通过和 1 项不适用仍算通过。全不适用为 na，只有观察和不适用为 observed。未执行为 partial，异常为 failed |
| cancelled、budget、timeout、stopped | 整份中止、达到请求上限、超时或后续未运行。缩小测试范围后重新确认 |
| inspected、matched、native、dictionary | 缓存已检查、短句符合预期、原生或字典解码通过 |
| hit、memory、missing、expired、corrupt、denied、unknown | 已缓存、内存可用、缺失、过期、损坏、权限受限或无法确认。缺依赖时先正常使用相应功能准备数据，再复测 |
| noChapter、normal、mapped、uncertain、locked、login、restricted | 没有正文、普通、混淆、疑似混淆、密码、登录或受限状态。只检查本页 |
| page、missingTarget、access、navigation | 页面不符、找不到指定章、授权或访问受限、无法安全续跑。先检查当前页面、目录、登录态和私有存储能力 |
| panel、noTask、stage、tooLate、expectedCancel | 面板状态不符、未启动、未到阶段、取消太迟、按计划取消成功。短任务建议在 preparing 阶段取消 |
| export、incomplete、artifact、noArtifact | 导出异常、资源未齐、文件解析失败或超过 64 MiB 分析上限、缺成品。查看最近一次完成步骤 |
| asserted、assertion、mismatch、worker、failed、action | 断言通过、断言失败、短句或成品或进度不符、Worker 异常、只读检查失败、操作异常或等待超时 |

抽样看 `cached`、`requested`、`valid`、`mappedCount` 和 `language`。导出完成或取消看 `mode`、`format`、`result`、`bytes`、`progress`、`regressed`、`ui`、`activity`、`binding`、`counts`、`dependencies`、`concurrency`、`cover`、`timings`、`stageMs`、`reads` 及 `details`。进度按阶段汇总首次时间、更新次数和最后值。UI 为真实控件的瞬时状态，动画数不证明整段观感。`title` 表示成品标题符合期望，`originalDiffers`、`pageDiffers` 和 `pageChanged` 分别比较成品与原始、成品与页面、页面与原始标题。缺少页面标题时省略相关标志。字体绑定只核对成品引用，不能证明阅读器渲染正确。

请求异常、恢复和阶段字段与[普通诊断](diagnostics.md)共用分类。未观测的时间保持未知。保留终态和失败优先，每份最多 500 条步骤及明细，完整 UTF-8 JSON 不超过 512 KiB。报告不含原计划、真实书章编号、正文、标题、资源地址、凭据或原始报错。统计仍可能反映阅读行为，分享前请检查。

本版已接入表内全部接口。任意代码、外部指令、自动解锁、上传和通用选择器均不支持。未提供跨设备续跑、任意断点恢复或真实阅读器验证。
