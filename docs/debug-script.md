# ESJ Helper 调试脚本协议

适用于 2.7.2-alpha.8。导入文件是声明式 JSON，只能按顺序调用本文的 23 项内置接口。无需启用[普通导出诊断](diagnostics.md)。普通诊断被动记录用户自己的导出。调试会主动执行已确认的操作，单独保存结果。

## 第一次运行

把下面内容另存为 UTF-8 的 `cache.json`，在「更多设置 → 诊断与调试 → 启用调试」确认后，在「导入调试脚本」中选择它。展开「调用接口」，对照原计划核实用途后确认运行。脚本名称、版本与简介只作纯文本显示，最低版本在导入时校验。点「导出调试报告」旁的「导出」保存 JSON。

```json
{"type":"esj-helper-debug-plan","schemaVersion":2,"steps":[{"op":"inspect.cache"}]}
```

在浏览器里用脚本管理器运行本候选。四个只读接口可在有设置入口的任意匹配页面执行。调试开关默认关闭，确认后保持启用，直至关闭。每份文件须另行确认。需要登录时先自行登录。开头用 `site.book` 指定作品时，可在同站 HTTPS 首页、书架、章节或其他作品进入设置。已在目标详情页则复用。未指定时，涉及目录、导出或站点语言的计划从当前作品详情页开始。确认前检查当前目录与存储能力，远端目录在跳转后再核对。

## 文件与兼容

- [JSON Schema](debug-script.schema.json) 采用 Draft 7。文件最大 32768 字节。使用标准 JSON、双引号、布尔值 `true` 和 `false`，不加注释、尾逗号或重复键。所有字段名、枚举值和接口名区分大小写。未知字段、空值、操作参数中的 URL、选择器、脚本、凭据或自定义参数整份拒绝，确认前不运行步骤。
- 根对象必填 `type` 固定为 `esj-helper-debug-plan`，`schemaVersion` 为整数 2，`steps` 为非空数组。可选 `mode` 为 `interactive`（默认）或 `direct`，`onError` 为 `stop`（默认）或 `continue`，`onFinish` 为 `manual`（默认）或 `prompt`。后者在结果可用时询问是否下载，取消仍可手动保存。
- v2 可选 `name`、`description`、`version`、`minHelperVersion`，上限分别为 64、256、32、48 个字符。只接受非空单行纯文本，拒绝控制字符和双向覆盖符。最低版本接受三段数字及可选的 alpha 或 beta 序号，每段最多 9 位，按数字比较。作者信息不作为授权依据，不写入报告。
- 每步必填字符串 `op`。可选 `args` 为参数对象，省略等于空对象。`repeat` 为 1–3 的整数，默认 1，逐次执行同一步。`group` 可用整数 1–96 给步骤分组，只写入报告。`assert` 可省略，字符串要求表内对应标志严格为 true。数值断言用 `{"field":"fonts","eq":0}`，选择表内数值字段或通用的 `durationMs`、`requests`，比较符 `eq`、`gt`、`gte`、`lt`、`lte` 五选一，比较值为 0–1800000 的整数。没有变量、表达式、跳转或隐式循环。
- Alpha.2 的 v1 仍可用。只接受 type、schemaVersion 和 steps 三个字段，steps 为 1–4 个互不重复的只读接口名字符串。逐项继续，手动保存。v1、v2 均导出本版报告。

```json
{"type":"esj-helper-debug-plan","schemaVersion":1,"steps":["inspect.cache","check.conversion","inspect.chapter","check.font"]}
```

Schema 验证结构。导入器另行核对字节数、重复字段、主备不相同、展开预算、面板状态和操作顺序。任何一项不合法都拒绝整份文件。确认页按实际参数取各接口最高影响等级去重排序，同级保留首次顺序。切书、语言、刷新和 `keep:true` 的启动为高影响项，展开后加粗。每次导入默认折叠整个列表。目录、打开面板、选章、抽样和普通导出启动其次，其余为本地操作。运行前请自行核对原文件中的目标、联网范围和文件保留选项。

## 接口表

未列参数的接口只接受空对象。除特别标明外，参数可选，枚举均为字符串。书号和章号使用 1–12 位十进制数字字符串，首位不能为零。编号只用于在站内定位，不进入报告。

| 接口 | 适用页面、参数及行为 | 可选 assert |
| --- | --- | --- |
| `inspect.cache` | 只读当前来源四类资源及原生 Brotli 状态，未缓存属正常状态 | — |
| `check.conversion` | 用现有 OpenCC 词库实测「軟體與滑鼠」转成「软件与鼠标」 | — |
| `inspect.chapter` | 分类已载入的章节。详情页没有章节正文时不适用 | — |
| `check.font` | 字体 Worker 解码内置样本。仅在需要时读已有 Brotli 字典 | — |
| `inspect.catalog` | 详情页，核对原始目录，返回正文章数和附加章数 | 数值 `chapters`、`extras` |
| `panel.open` | 点击真实下载入口，等待面板可用，清除此前选章 | — |
| `select.chapter` | 详情页，必选一种定位方式。`id` 指定章号，可加不同的 `fallback` 章号，仅主章不在目录时尝试。`position` 为正文目录 1–10000 的整数序位。`match` 只支持 `comicArt`，取首个同时含漫画和艺术的标题，接受简繁字形。`count` 为 1–3，默认 1，从目标起连续选章，越界或目录不可信时不截短。面板已开时同步起止控件 | — |
| `sample.language` | `scope` 默认 `catalog` 对全目录分散抽样，`selected` 只判定已选章。复用实际检测缓存 | `reuse` 有缓存且没有新取样请求，`mapped` 全部判为混淆 |
| `export.configure` | 每次从默认值设置本次计划的导出选项。`script` 为 original（默认）、simplified、traditional。`engine` 为 site（默认）、opencc。`idioms` 为布尔值，默认 false，仅 OpenCC 转换时有效。`font` 为 optimize（默认）、keep、skip，仅 EPUB 生效。`chapterConcurrency` 取 2、4、6，`imageConcurrency` 取 1、3、4。`animation` 取 system 或 reduced，仅影响本次交互面板，不能强制开启系统已减少的动画 | — |
| `export.start` | 已选范围。必填 `format` 为 txt 或 epub。`mode` 可单次覆盖根模式。`keep` 布尔值默认 false，true 时在成功分析后尝试另存含作品内容的测试文件 | — |
| `export.wait` | `stage` 为 preparing、chapterProgress、images、packing 或 complete（默认）。指定中间阶段只核对是否到达，仍须等待完成或取消 | — |
| `export.cancel` | 取消当前导出并判定预期取消。已完成才取消会失败。与停止整份调试不同 | — |
| `wait.delay` | 必填 `ms` 为整数 1–2000，短暂等待 | — |
| `panel.wait` | 必填 `state` 为 ready、busy 或 result。`ms` 默认使用 panelMs。不会代替任务收尾 | — |
| `panel.observe` | 读取已打开面板的就绪、结果、忙碌、进度、取消、提示和动画状态 | `ready`、`result` |
| `panel.return` | 结果页点击返回下载设置，验证可继续操作 | — |
| `panel.close` | 关闭本次调试打开的闲置面板或结果页，保留当前选择供直接对照 | — |
| `artifact.inspect` | 查看最近生成文件的标题差异、字体条目及绑定标志。`title` 核对成品章标题与按选项从原始标题推得的期望，`bound` 检查 EPUB 字体文件和正文引用，`normal` 检查普通章，数值 `fonts` 统计字体文件 | `title`、`bound`、`normal` |
| `artifact.structure` | 显式请求获取最近一次完成的 EPUB 首章三阶段结构。必须排在相应 `export.wait` 完成之后 | — |
| `artifact.compare` | 比较同页相邻两次可分析的导出。正文按生成的正文文本比较，字体按非空字体条目字节比较。只输出相等标志 | `sameBody`、`sameTitle`、`sameFonts` |
| `site.book` | 关闭面板后前往同一来源的详情页，必填 `id` 为书号，需要私有续跑能力 | — |
| `site.language` | 关闭面板后通过原站按钮切换，必填 `value` 为 original、simplified、traditional 或 restore（恢复起始语言）。若按钮已触发重载，紧随的 `site.reload` 复用此次重载 | — |
| `site.reload` | 关闭面板后实际刷新当前详情页并续跑，需要私有续跑能力 | — |

## 顺序和权限

交互模式先打开面板，选范围，配置转换，启动后等待或取消。转换选项驱动面板控件，字体策略作为临时任务参数传给导出器。运行中只能观察面板、等待或取消。多章导出时标题和 EPUB 正文对照只看范围首章，TXT 正文对照包含首章标题后的其余文件内容，字体文件统计覆盖整包。再次交互导出前必须返回设置。直接模式在面板关闭时复用 TXT 或 EPUB 业务函数，未指定并发时单路执行，不证明面板通过。直接 EPUB 不附简介，语言和目录按直接模式设置。两种模式默认都在内存分析文件，不接管其他下载。跨书、切换语言和刷新后重新选章，不能跨这些边界比较内存文件。最近一次临时转换配置随私有任务保留。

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
- 步骤字段 `retry` 默认为 0，可设 0–2。仅四项只读检查、`inspect.catalog`、`panel.observe` 和三个 `artifact.*` 观察接口允许。仅操作异常时额外尝试，不重试断言、导出、保存、语言切换或已有网络重试的下载。
- 前四项只读，不抓章、不补依赖、不修缓存。其余接口可能读取原始目录、抽样、正文、封面、插图及转换或字体依赖，沿用脚本正常缓存和授权。原站语言按钮可能改变网站保存的语言。配置只影响本轮，不改长期导出偏好。仅 `keep:true` 会尝试保存小说文件，系统可能阻止自动下载。报告从不自动上传。
- 确认运行后清除设置锚点，保留当前路径、查询及历史状态。首步需切书时先锁定原页，目标页通过校验才显示进度。同书直接显示。本轮面板和调试控件沿用确认时的简繁语言，网站语言测试独立执行。点「结束调试」立即进入「等待确认」，冻结总计时并停止派发。可继续或确认结束，在途请求仍有超时保护。结束后回到诊断与调试。
- 跨页需要同一标签页的会话存储及脚本管理器私有读写。原计划、进度和待验证操作只保存在私有存储。网页会话只保存关联随机值。按同源、标签、版本、精确目标、步骤、语言和一次性记录核验，跳转有效期为跳转预算加 30 秒，最多到总期限。站点语言刷新允许迟到，核验后仅可重做安全只读检查。意外刷新保存部分报告，能安全继续时须再次确认。无私有存储请用同页计划。
- 仅在 `site.book` 确需切书时，原页在管理器私有存储中保存已确认任务，释放持有锁并停止派发。同源 `location.replace` 的目标片段只带一次性随机值，目标文档在注入时读取并清除，保留路径、查询和历史状态。打开同书仍返回 alreadyThere。刷新、语言切换及意外恢复不使用片段。
- 切书时优先核对会话标记。仅当读取明确返回缺失，才尝试片段。原页另将浏览器 Navigation API 提供的 `currentEntry.key` 保存在私有任务中。同源替换会沿用同一历史条目键，复制链接另开标签页通常会产生新键。兼容路径要求到达时的键与原键一致，并且片段完全匹配。锁只负责互斥。会话读取失败、标记冲突、已知条目键不符、缺少兼容路径的独立证明或无 Web Locks 均停止。目标页在锁内重读原票据，验证后仅消费一次。
- 如果原页未离开，到原导航期限时仅在私有票据仍与交接前完全相同时收尾。目标已接手则不写原页结果，不再操作语言或发起下一步。网站若另建浏览上下文，可能无法自动续跑。
- 首跳和后续导航前先保存可导出的部分报告，完成零步时也可在「诊断与调试」手动导出。续跑等待实际目录和面板挂载，受面板预算限制。标签、来源和目标匹配但锁忙时，在全局锁外退避，最多补试 7 次。等待受原导航预算、票据有效期和任务总期限共同限制，不使用额外的 30 秒保留期延长重试。获锁后重读并校验同一份未消费的票据。关联丢失不会自动接管、清除其他任务或打开设置。先保存报告，确认其他标签页没有在运行，待原任务结束或超时后重新导入。
- 独立标记保留原语言与脚本最后设置值。结束时核验恢复，意外退出后待原任务失效再进站尝试补偿。用户另选语言时保留其选择。已发起还原的记录只核验一次，不重复点击。
- `stop` 遇异常或跳过后停止，`continue` 在超时后取消当前任务，跳过缺少输入的步骤并继续独立操作。无法隔离任务、页面或语言状态不明、全局超限及用户结束均停止后续调度。

```json
{"type":"esj-helper-debug-plan","schemaVersion":2,"name":"目录检查","version":"1.0","minHelperVersion":"2.7.2-alpha.8",
 "description":"重复观察目录读取耗时","onError":"continue","budget":{"totalMs":60000,"checkMs":8000},
 "steps":[{"op":"inspect.catalog","repeat":2,"group":1,"retry":1,"assert":{"field":"chapters","gte":1}}]}
```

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

- `budget` 列出有效预算、`usedMs` 与 `usedRequests`。`unexecuted` 为未执行步数。`interruption` 标记调度中断的步骤和原因。意外重载的部分报告为 `interrupted`。`languageRestore` 取 restored、unchanged、userChanged 或 failed，未涉及或未知可省略。
- `groups` 按组号列出结果、各状态计数和步骤累计毫秒数。`repeats` 以展开后的首步序号为键，列出 count、minMs、maxMs、averageMs、pass、observed 及 passRate。通过率只计明确通过，分母不含因停止未运行的步数。观察与通过分开统计。
- `summary` 使用[普通诊断](diagnostics.md)的摘要字段，慢阶段按导出阶段累计，首个异常可指向调试步骤。超时行给出 stage、reason 与 durationMs。额外尝试记录 retries、firstError 和 recovered。`capabilities` 不含 UA 或设备标识。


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

手动导出会重新核对本次任务并同步当前面板。若最近记录已换成其他任务，则保留原报告。`elapsedMs` 是快照时的耗时，不能用它推算等待时长。目标页核对超时后 `reason` 为 timeout，保留阶段并在 `summary.timeouts` 计入这次超时。地址不符且标签关联也丢失时另标 `pending.unlinked: true`。这些观察仅描述本页可确认的状态。报告不含任务关联值、原计划、票据、书章编号或 URL。

`schemaVersion` 为报告版本 2，`version` 为候选版本，`result` 为终态，`counts` 按状态计数，`elapsedMs` 为总耗时，`requests` 为受控请求数，`dropped` 为裁剪数，`restored` 在切过语言时记录恢复尝试。`lastStep` 为最后到达的接口，`completed` 为已记录步骤数，`reason` 可标出整份中断原因。`results` 按展开顺序列出 `index`、`step`、`status`、`atMs`、`durationMs`、可选 `group`、`reason` 和 `data`。时间以毫秒为单位，相对于本轮开始。管理器私有存储可用时保留最近一份报告，否则仅本页有效。可手动保存或在结束提示中下载。关闭调试清除报告与待恢复任务。

| 状态或原因 | 判断与处理 |
| --- | --- |
| pass、observed、na、skipped、error | 通过、仅观察、不适用、未执行、异常。仅观察不代表验证成功。9 项通过和 1 项不适用仍算通过。全不适用为 na，只有观察和不适用为 observed。未执行为 partial，异常为 failed |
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
| asserted、assertion、mismatch、worker、failed、action | 断言通过、断言失败、短句或成品或进度不符、Worker 异常、只读检查失败、操作异常或等待超时 |

抽样看 `cached`、`requested`、`valid`、`mappedCount` 和 `language`。导出完成或取消看 `mode`、`format`、`result`、`bytes`、`progress`、`regressed`、`ui`、`activity`、`binding`、`counts`、`dependencies`、`concurrency`、`cover`、`timings`、`stageMs`、`reads` 及 `details`。进度按阶段汇总首次时间、更新次数和最后值。UI 为真实控件的瞬时状态，动画数不证明整段观感。`title` 表示成品标题符合期望，`originalDiffers`、`pageDiffers` 和 `pageChanged` 分别比较成品与原始、成品与页面、页面与原始标题。缺少页面标题时省略相关标志。字体绑定只核对成品引用，不能证明阅读器渲染正确。

请求异常、恢复和阶段字段与[普通诊断](diagnostics.md)共用分类。未观测的时间保持未知。保留终态和失败优先，每份最多 500 条步骤及明细，完整 UTF-8 JSON 不超过 512 KiB。报告不含原计划、真实书章编号、正文、标题、资源地址、凭据或原始报错。统计仍可能反映阅读行为，分享前请检查。

本版已接入表内全部接口。任意代码、外部指令、自动解锁、上传和通用选择器均不支持。未提供跨设备续跑、任意断点恢复或真实阅读器验证。

## 章首排查示例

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

`stop` 为 attributes 时，`blockedAttributes` 列出停止处元素的属性类别，只含 class、style、id、other。其他属性合并为 other，不记录自定义名称或值。类别仅描述停止处，不代表其中每一项都不安全。旧计划无需修改。

`stop` 记录开头清理遇到文字 text、属性 attributes、横线 hr、其他元素 element、其他节点 other 或遍历结束 end。`origin` 按各项数量差异归类，source 表示只在来源出现，retained 表示保留，cleaned 表示清理阶段新增，packed 表示打包阶段新增，none 表示没有，unknown 表示截断无法判断。数量相等不证明节点身份或视觉一致。`sameBody` 只比较正文文本。

`inspect.cache` 的 `cache.cc` 为 OpenCC 词库、`c2` 为派生简转繁词表、`br` 为 Brotli 字典、`site` 为本站字表，`native` 是原生 Brotli 能力布尔值。缓存状态见上表。
