# ESJ Helper 调试脚本规范

适用于 2.7.3-alpha.1、2.7.2、2.7.2-beta.1 和 2.7.2-alpha.10。调试计划是声明式 JSON，按顺序调用 23 个内置接口。与[普通导出诊断](diagnostics.md)分开启用、分开保存。每次导入均需确认。

## 快速开始

1. 在脚本管理器中安装候选。将下面的计划另存为 UTF-8 的 `cache.json`。
2. 进入「更多设置 → 诊断与调试」，确认「启用调试」。选择「导入调试脚本」，展开「调用接口」核对影响范围，确认运行。
3. 结束后在「导出调试报告」旁点「导出」。本例只读当前缓存，缺少资源不代表缓存损坏。

```json
{"type":"esj-helper-debug-plan","schemaVersion":2,"steps":[{"op":"inspect.cache"}]}
```

四个离线检查可在有设置入口的匹配页面执行。检查正文时打开章节页。涉及目录、抽样、导出或站点语言的计划应从对应详情页开始。若首步指定 `site.book`，也可从同站 HTTPS 首页、书架、章节或其他作品开始。需登录的内容请先自行登录。

## 语法

- [JSON Schema](debug-script.schema.json) 采用 Draft 7。文件最大 32768 字节。使用标准 JSON、双引号、布尔值 `true` 和 `false`，不加注释、尾逗号或重复键。所有字段名、枚举值和接口名区分大小写。未知字段、空值、操作参数中的 URL、选择器、脚本、凭据或自定义参数整份拒绝，确认前不运行步骤。
- 根对象必填 `type` 固定为 `esj-helper-debug-plan`，`schemaVersion` 为整数 2，`steps` 为非空数组。可选 `mode` 为 `interactive`（默认）或 `direct`，`onError` 为 `stop`（默认）或 `continue`，`onFinish` 为 `manual`（默认）或 `prompt`。后者在结果可用时询问是否下载，取消仍可手动保存。
- v2 可选 `name`、`description`、`version`、`minHelperVersion`，上限分别为 64、256、32、48 个字符。只接受非空单行纯文本，拒绝控制字符和双向覆盖符。最低版本接受三段数字及可选的 alpha 或 beta 序号，每段最多 9 位，按数字比较。作者信息不作为授权依据，不写入报告。
- 每步必填字符串 `op`。可选 `args` 为参数对象，省略等于空对象。`repeat` 为 1–3 的整数，默认 1，逐次执行同一步。`group` 可用整数 1–96 给步骤分组，只写入报告。`assert` 可省略，字符串要求表内对应标志严格为 true。数值断言用 `{"field":"fonts","eq":0}`，选择表内数值字段或通用的 `durationMs`、`requests`，比较符 `eq`、`gt`、`gte`、`lt`、`lte` 五选一，比较值为 0–1800000 的整数。没有变量、表达式、跳转或隐式循环。
- 兼容 v1。只接受 type、schemaVersion 和 steps 三个字段，steps 为 1–4 个互不重复的只读接口名字符串。逐项继续，手动保存。v1、v2 均导出本版报告。

Schema 验证结构。导入器另行核对字节数、重复字段、主备不相同、展开预算、面板状态和操作顺序。任何一项不合法都拒绝整份文件。确认页按实际参数取各接口最高影响等级去重排序，同级保留首次顺序。切书、语言、刷新和 `keep:true` 的启动为高影响项，展开后加粗。每次导入默认折叠整个列表。目录、打开面板、选章、抽样和普通导出启动其次，其余为本地操作。运行前请自行核对原文件中的目标、联网范围和文件保留选项。

## 接口

每步产生状态和耗时，表中列出额外输出。无参数写作「—」。未标必填的参数可省略。时限列给出 `args.ms` 的默认来源，数值见[预算与权限](#预算与权限)。书号、章号均为首位非零的 1–12 位十进制字符串。2.7.3-alpha.1 起，报告 v2 可记录经目录核实的实际选区，旧报告缺少这些字段仍可读。

所有接口都允许对 `durationMs`、`requests` 作数值断言。表中「断言」仅列额外字段，带 # 的字段用数值比较，其余为布尔标志。仅「重试」为「可」的接口接受步骤字段 `retry`，取 0–2，默认 0。其他接口连 `retry: 0` 也不能写。

| 接口 | 前置条件与参数 | 时限 | 输出 | 断言 | 重试 |
| --- | --- | --- | --- | --- | --- |
| `inspect.cache` | 任意匹配页，— | checkMs | `cache` 四类资源状态和原生 Brotli 能力 | — | 可 |
| `check.conversion` | 已缓存 OpenCC，— | checkMs | 「軟體與滑鼠」转为「软件与鼠标」的核对结果 | — | 可 |
| `inspect.chapter` | 当前页有章节正文，— | checkMs | 章节分类，无正文为 na | — | 可 |
| `check.font` | Worker 可用，— | checkMs | 内置样本解码结果，按需读取已有字典 | — | 可 |
| `inspect.catalog` | 详情页，— | checkMs | 原始目录正文章数和附加章数 | #chapters、#extras | 可 |
| `panel.open` | 详情页面板关闭，— | panelMs | 清空选区，返回面板状态 | — | 否 |
| `select.chapter` | 详情页且不在结果页，定位必填，`count` 默认 1 | checkMs | 选章数、是否使用备用章、实际 `bookId` 与 `selected` | — | 否 |
| `sample.language` | `scope` 默认 catalog，selected 须先选章 | checkMs | 语言、有效样本、混淆数、缓存与请求数 | reuse、mapped | 否 |
| `export.configure` | 不在结果页，参数见下文 | — | 本轮配置生效状态 | — | 否 |
| `export.start` | 已选章，面板状态与模式相符。必填 `format` 为 txt 或 epub，`mode` 默认继承根模式，`keep` 默认 false | exportMs | 启动模式、格式、选区快照 | — | 否 |
| `export.wait` | 有导出任务，`stage` 默认 complete，另可选 preparing、chapterProgress、images、packing | exportMs | 选区快照、阶段或结束统计 | — | 否 |
| `export.cancel` | 有导出任务，— | — | 选区快照、取消结果与统计，已完成时为 tooLate | — | 否 |
| `wait.delay` | 任意页面，必填 `ms` 整数 1–2000 | 指定时长 | 等待状态 | — | 否 |
| `panel.wait` | 面板已开，必填 `state` 为 ready、busy 或 result | panelMs | 达到目标时的面板状态 | — | 否 |
| `panel.observe` | 面板已开，— | — | 就绪、结果、忙碌、进度、取消、提示和动画状态 | ready、result | 可 |
| `panel.return` | 面板结果页，— | — | 返回下载设置后的就绪状态 | — | 否 |
| `panel.close` | 面板已开且无运行任务，— | — | 关闭状态，保留选区 | — | 否 |
| `artifact.inspect` | 最近一次导出已完成且可分析，— | — | 标题核对、字体引用、普通章标志和字体数 | title、bound、normal、#fonts | 可 |
| `artifact.structure` | 最近一次 EPUB 已完成，— | — | 首章来源、清理后和 XHTML 结构 | — | 可 |
| `artifact.compare` | 同页最近两份成品均可分析，— | — | 正文文本、标题及非空字体条目字节比较 | sameBody、sameTitle、sameFonts | 可 |
| `site.book` | 面板关闭，同源，必填书号 `id` | navigationMs | alreadyThere 或 verified 和关联方式 | — | 否 |
| `site.language` | 详情页面板关闭，原站语言按钮可用，必填 `value` 为 original、simplified、traditional 或 restore（起始语言） | languageMs | 切换或核验状态 | — | 否 |
| `site.reload` | 详情页面板关闭，— | navigationMs | verified，紧随已刷新语言操作时为 alreadyReloaded | — | 否 |

### 选章和导出

- `select.chapter` 三选一。`id` 指定章号，可附不同的 `fallback`，仅主章不在目录时尝试。`position` 是正文目录的整数序位 1–10000。`match` 只接受 comicArt，取首个同时含「漫画」和「艺术」的标题，接受简繁字形。`count` 为 1–3，连续选择，越界不截短。面板已开时同步起止控件。
- `sample.language` 对目录分散抽样，或只看已选范围。`reuse` 表示命中缓存且没有新抽样请求，`mapped` 表示判为全混淆。
- `export.configure` 每次从默认值开始。`script` 默认 original，可选 simplified、traditional。`engine` 默认 site，可选 opencc。`idioms` 默认 false，仅 OpenCC 转换时有效。`font` 默认 optimize，可选 keep、skip，仅 EPUB 生效。`animation` 默认 system，可选 reduced，仅影响交互面板，不能强制开启动画。
- `chapterConcurrency` 可选 2、4、6，`imageConcurrency` 可选 1、3、4。省略时交互模式沿用用户偏好，直接模式各用一路。

交互模式先打开面板，选范围，配置转换，启动后等待或取消。转换选项驱动面板控件，字体策略作为临时任务参数传给导出器。运行中只能观察面板、等待或取消。多章导出时标题和 EPUB 正文对照只看范围首章，TXT 正文对照包含首章标题后的其余文件内容，字体文件统计覆盖整包。再次交互导出前必须返回设置。直接模式在面板关闭时复用 TXT 或 EPUB 业务函数，未指定并发时单路执行，不证明面板通过。直接 EPUB 不附简介，语言和目录按直接模式设置。两种模式默认都在内存分析文件，不接管其他下载。跨书、切换语言和刷新后重新选章，不能跨这些边界比较内存文件。最近一次临时转换配置随私有任务保留。

## 预算与权限

- 每份最多 96 个展开步骤，12 次启动、6 次抽样、5 次语言操作，跨书和刷新合计最多 4 次。每次最多连续 3 章，累计最多 24 章，取消也占预算。目录不存在、选章不唯一匹配所需路径或会连带附加章时请核对目录。不可读或密码章不自动解锁，不绕过访问限制，不因请求失败换章。
- v2 根对象 `budget` 可选，逐字段使用下表默认值。只接受正整数。时长单位为毫秒。超出硬上限或带未知键会拒绝整份计划。

| 字段 | 默认 | 上限 | 适用范围 |
| --- | ---: | ---: | --- |
| totalMs | 600000 | 1800000 | 整份计划，含跨页耗时 |
| navigationMs | 30000 | 90000 | site.book、site.reload |
| panelMs | 15000 | 60000 | panel.open、panel.wait |
| languageMs | 10000 | 30000 | site.language |
| exportMs | 120000 | 300000 | export.start 从启动计至导出结束，export.wait 可另限等待 |
| checkMs | 10000 | 30000 | 四项只读检查、目录、选章、抽样 |
| maxRequests | 192 | 512 | 受控读取和导航，包括重试、图片分块及依赖加载 |

- 表内有计时的操作可用 `args.ms` 覆盖该次时长，受对应硬上限和剩余总时间限制。`wait.delay` 仍限 1–2000 毫秒。网页自身请求不计入脚本预算。浏览器挂起或同步任务可能延迟超时处理。
- 仅操作异常时额外尝试，不重试断言、导出、保存、语言切换或已有网络重试的下载。
- 前四项只读，不抓章、不补依赖、不修缓存。其余接口可能读取原始目录、抽样、正文、封面、插图及转换或字体依赖，沿用脚本正常缓存和授权。原站语言按钮可能改变网站保存的语言。配置只影响本轮，不改长期导出偏好。报告从不自动上传。
- `keep:true` 仅在成功分析后尝试另存包含作品内容的测试文件，系统可能阻止自动下载。调试不执行用户代码、不接受外部指令或自定义选择器。

### 切书与恢复

- 首步切书时，目标页核验通过后才显示进度。同书直接继续。跨页须使用同一标签页、会话存储和脚本管理器私有存储。切书会替换当前历史条目并刷新，返回设置留在目标书。一次性片段会自动移除，不要复制链接另开页面。
- 仅匹配的切书任务接受刷新或直接导航。站点语言变更和普通刷新仍要求刷新记录。若关联丢失、锁忙或目标不符，先在「诊断与调试」导出部分报告。即使尚未完成第一步也可保存。确认旧任务已结束或超时后再导入。
- 语言切换引发的迟到刷新，只有在期限内核实页面、语言和上下文后，才可自动重做当前 `inspect.catalog` 或目录范围的 `sample.language`。保留此前结果并扣除已用请求与时间，不重复导出、保存或切换语言。此机制独立于 `retry`。意外刷新仅在安全时询问是否继续。
- 运行界面沿用确认时的简繁语言。点「结束调试」进入「等待确认」，冻结总计时并停止派发，在途请求仍有超时保护。可继续或确认结束。结束或失败时尝试恢复原语言，用户另选的语言会保留。若恢复未完成，下次访问时可再次核对。
- `stop` 遇异常或跳过后停止，`continue` 在超时后取消当前任务，跳过缺少输入的步骤并继续独立操作。无法隔离任务、页面或语言状态不明、全局超限及用户结束均停止后续调度。

## 报告排障

`schemaVersion` 为报告版本 2，`version` 为候选版本，`result` 为终态，`counts` 按状态计数，`elapsedMs` 为总耗时，`requests` 为受控请求数，`dropped` 为裁剪数，`restored` 在切过语言时记录恢复尝试。`lastStep` 为最后到达的接口，`completed` 为已记录步骤数，`reason` 可标出整份中断原因。`results` 按展开顺序列出 `index`、`step`、`status`、`atMs`、`durationMs`、可选 `group`、`reason` 和 `data`。时间以毫秒为单位，相对于本轮开始。管理器私有存储可用时保留最近一份报告，否则仅本页有效。可手动保存或在结束提示中下载。关闭调试清除报告与待恢复任务。

- `budget` 列出有效预算、`usedMs` 与 `usedRequests`。`unexecuted` 为未执行步数。`interruption` 标记调度中断的步骤和原因。意外重载的部分报告为 `interrupted`。`languageRestore` 取 restored、unchanged、userChanged 或 failed，未涉及或未知可省略。
- `groups` 按组号列出结果、各状态计数和步骤累计毫秒数。`repeats` 以展开后的首步序号为键，列出 count、minMs、maxMs、averageMs、pass、observed 及 passRate。通过率只计明确通过，分母不含因停止未运行的步数。观察与通过分开统计。
- `summary` 使用[普通诊断](diagnostics.md)的摘要字段，慢阶段按导出阶段累计，首个异常可指向调试步骤。超时行给出 stage、reason 与 durationMs。额外尝试记录 retries、firstError 和 recovered。`capabilities` 不含 UA 或设备标识。
- `delayedReload: true` 表示已接续语言变更后的迟到刷新。查看 `summary.timeouts` 和步骤 `timeouts` 核对超时次数。读取目录和抽样受步骤及剩余总预算约束，取消和普通读取错误不计为超时。

### 跨页进度

跨页部分报告的 `pending.index` 是从 1 开始的待执行步号，`step` 是接口名。`pending.stage` 指向最后观察到的阶段。

| 阶段 | 含义 |
| --- | --- |
| navigation | 跳转前的快照，未观察到本次目标页初始化 |
| handoff | 切书原页结束等待，原票据仍未被消费 |
| initializing | 当前页面进入续跑检查，尚未确认可接续 |
| lock | 当前页面尝试获取任务锁时遇到占用 |
| verification | 获锁后复核票据和页面 |
| resumed | 已确认跳转，记录下一步 |

已验证切书步骤的 `association` 为 session（原会话）或 fragment（会话缺失，已独立核对历史条目）。同书没有此字段。部分报告中如已确定关联方式，见 `pending.association`。原页等候超时使用 `sourceTimeout`。若同一任务的到达页另有拒绝原因，可在该页导出查看 `pending.arrival`。

手动导出会重新核对本次任务并同步当前面板。若最近记录已换成其他任务，则保留原报告。`elapsedMs` 是快照时的耗时，不能用它推算等待时长。目标页核对超时后 `reason` 为 timeout，保留阶段并在 `summary.timeouts` 计入这次超时。地址不符且标签关联也丢失时另标 `pending.unlinked: true`。这些观察仅描述本页可确认的状态。部分报告保留已执行的选章与导出快照。换书后以各次快照为准，待验证的导航目标不会写入报告。报告不含任务关联值、原计划、票据或 URL。

### 状态与原因

| 状态或原因 | 判断与处理 |
| --- | --- |
| pass、observed、na、skipped、error | 通过、仅观察、不适用、未执行、异常。仅观察不代表验证成功。全不适用为 na，只有观察和不适用为 observed。未执行为 partial，异常为 failed |
| cancelled、budget、timeout、stopped | 整份中止、达到请求上限、超时或后续未运行。缩小测试范围后重新确认 |
| inspected、matched、native、dictionary | 缓存已检查、短句符合预期、原生或字典解码通过 |
| hit、memory、missing、expired、corrupt、denied、unknown | 已缓存、内存可用、缺失、过期、损坏、权限受限或无法确认。缺依赖时先正常使用相应功能准备数据，再复测 |
| noChapter、normal、mapped、uncertain、locked、login、restricted | 没有正文、普通、混淆、疑似混淆、密码、登录或受限状态。只检查本页 |
| verified、alreadyThere、alreadyReloaded | 已校验跳转、已在目标、语言按钮已经刷新 |
| storage、catalog、interrupted、languageError | 检查私有与会话存储、等待目录就绪、保存中断报告、手动核对网站语言 |
| unobserved、unknown | 未观察到目标页初始化、证据不足以判断。均不能证明目标页未加载 |
| sourceTimeout | 原页在预算内未观察到票据被接手，不能据此断定标签关联丢失 |
| markerConflict、fragmentMismatch | 现有会话标记冲突、专用片段不匹配或无法安全清除 |
| ownerMismatch、ownerUnknown | 历史条目键未通过核验、缺少独立归属证明或无法互斥 |
| lockBusy、unlinked | 任务锁被占用、无法确认标签归属。不会据此接管任务 |
| originMismatch、pathMismatch | 当前网站来源不符、路径或查询不符 |
| inProgress | 已确认跳转，尚未取得最终结果 |
| page、missingTarget、access、navigation | 页面不符、找不到指定章、授权或访问受限、无法安全续跑。先检查当前页面、目录、登录态和私有存储能力 |
| panel、noTask、stage、tooLate、expectedCancel | 面板状态不符、未启动、未到阶段、取消太迟、按计划取消成功。短任务建议在 preparing 阶段取消 |
| export、incomplete、artifact、noArtifact | 导出异常、资源未齐、文件解析失败或超过 64 MiB 分析上限、缺成品。查看最近一次完成步骤 |
| asserted、assertion、mismatch、worker、failed、action | 断言通过、断言失败、短句或成品或进度不符、Worker 异常、只读检查失败、普通操作异常 |

`inspect.cache` 的 `cache.cc` 为 OpenCC 词库、`c2` 为派生简转繁词表、`br` 为 Brotli 字典、`site` 为本站字表，`native` 是原生 Brotli 能力布尔值。缓存状态见上表。

抽样看 `cached`、`requested`、`valid`、`mappedCount` 和 `language`。导出完成或取消看 `mode`、`format`、`result`、`bytes`、`progress`、`regressed`、`ui`、`activity`、`binding`、`counts`、`dependencies`、`concurrency`、`cover`、`timings`、`stageMs`、`reads` 及 `details`。进度按阶段汇总首次时间、更新次数和最后值。UI 为真实控件的瞬时状态，动画数不证明整段观感。`title` 表示成品标题符合期望，`originalDiffers`、`pageDiffers` 和 `pageChanged` 分别比较成品与原始、成品与页面、页面与原始标题。缺少页面标题时省略相关标志。字体绑定只核对成品引用，不能证明阅读器渲染正确。

请求异常、恢复和阶段字段与[普通诊断](diagnostics.md)共用分类。未观测的时间保持未知。保留终态和失败优先，每份最多 500 条步骤及明细，完整 UTF-8 JSON 不超过 512 KiB。每次确认运行前都会提示阅读记录风险。部分报告、手动保存和计划请求下载的文件均可能包含作品和章节编号，分享前请检查。报告不含原计划、正文、标题、资源地址、凭据或原始报错。

1. 在对应步骤的 `data` 中查找 `bookId` 和 `selected`。前台和直接导出启动时均固定本次选区。列表按实际命中顺序保留至多三项，每项的 `chapterId` 为章号，`position` 为正文目录的一基序号，不计附录。未命中、未执行或内置字型样本不提供目标编号。
2. 对照 `details` 的 `stage`、`code`、`outcome`。例如 `slot: 2` 对应同一快照的 `selected[1]`。共享插图可关联多个槽位。取消或超时时也检查 `interruption.data`。没有可靠槽位时只定位到任务，不能由失败总数猜测具体章节。
3. 字体资源别名 `resource` 仅在本次导出内有效。已识别时附 `fontFormat` 和处理前的 `fontBytes`。区分成功、恢复、降级和失败。Worker 降级后成功保留原字体的章节不计缺章。裁剪时先保留失败明细及其选区，`dropped` 表示省略数量。

## 示例

### 兼容 v1 的四项离线检查

```json
{"type":"esj-helper-debug-plan","schemaVersion":1,"steps":["inspect.cache","check.conversion","inspect.chapter","check.font"]}
```

### 目录读取与重试

```json
{"type":"esj-helper-debug-plan","schemaVersion":2,"name":"目录检查","version":"1.0","minHelperVersion":"2.7.2-alpha.9",
 "description":"重复观察目录读取耗时","onError":"continue","budget":{"totalMs":60000,"checkMs":8000},
 "steps":[{"op":"inspect.catalog","repeat":2,"group":1,"retry":1,"assert":{"field":"chapters","gte":1}}]}
```

### 交互导出 TXT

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

### 直接导出 EPUB 并对照正文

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

### 章首排查

在当前作品核对首章。观察接口不改变导出流程。只需定位空段时使用以下短计划。

```json
{"type":"esj-helper-debug-plan","schemaVersion":2,"mode":"direct","steps":[
  {"op":"select.chapter","args":{"position":1}},
  {"op":"export.start","args":{"format":"epub"}},
  {"op":"export.wait"},
  {"op":"artifact.structure","group":1}
]}
```

`source`、`clean`、`xhtml` 分别取原始正文、首尾清理后与解包后同一章的开头。最多查看 16 个元素或文本节点，每个文本最多检查前 256 个字符。`nodes` 为节点数，`end` 为 text、media、limit 或 end。`empty`、`br`、`spaces`、`attributes`、`hr`、`separator`、`border`、`spacing` 统计空段、换行、特殊空白文本、有属性的元素、横线、分隔元素及声明边框或间距的节点。只读行内声明，不能推断外部样式或实际阅读器布局。

EPUB 仅在章首额外检查整段子树。纯空白和换行组成的段落可带 class、普通对齐或排版样式。正文、图片、锚点、语义标记、边框或无法确认的属性会阻止整段删除。保留原有分隔线及其后的空段，不清理正文中间的空行。

`stop` 为 attributes 时，`blockedAttributes` 列出停止处元素的属性类别，只含 class、style、id、other。其他属性合并为 other，不记录自定义名称或值。类别仅描述停止处，不代表其中每一项都不安全。

`stop` 记录开头清理遇到文字 text、属性 attributes、横线 hr、其他元素 element、其他节点 other 或遍历结束 end。`origin` 按各项数量差异归类，source 表示只在来源出现，retained 表示保留，cleaned 表示清理阶段新增，packed 表示打包阶段新增，none 表示没有，unknown 表示截断无法判断。数量相等不证明节点身份或视觉一致。`sameBody` 只比较正文文本。
