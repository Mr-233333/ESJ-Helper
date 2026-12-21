# 导出诊断与主动调试

在「更多设置 → 诊断与调试」确认启用。下一次 TXT 或 EPUB 导出结束后，点「导出诊断」保存本次 JSON。即使任务取消或失败也可以保存。返回下载设置会解除本次绑定。设置页的「导出诊断报告」显示最近已结束任务，新任务运行期间仍可查看上一份。文件名只含固定前缀和时间戳。

- 默认关闭，不继承旧会话授权。确认后按偏好存储范围沿用，优先用脚本管理器，否则开关保存在当前来源。开关无法保存时显示「仅本页有效」。
- 最近一份报告仅在脚本管理器私有存储中保存，生成 24 小时后拒读，计时器或下次访问时清理。不可用或写入失败时显示「报告仅本页有效」，请在刷新、离页前保存。关闭诊断即停采并禁用报告导出，后台清理失败可重试。重置设置也会清除记录。已下载的文件不受影响。
- 只记录真实导出。预览、预取、调试不会覆盖报告。反馈入口只打开 GitHub Issues，不带来源、报告或预填信息。
- 诊断不增加网络请求，也不上传。只保留固定分类、能力标志、任务相对序号、计数和时长。不写入书章 ID、标题、正文、密码、身份、Cookie、请求头、地址、完整 UA、原始异常、堆栈、DOM、图像或字型数据。序号和组合统计仍可能间接反映阅读范围，分享前请检查。

2.7.3-alpha.1 起，启用诊断和恢复默认设置需在当前弹窗亲自确认。手动保存报告也需要真实点击、触摸或键盘操作。仅主动确认的[调试任务](debug-script.md#报告排障)可记录已核实的作品和章节编号、正文目录位置及字体格式和原始字节数。普通诊断沿用任务序号，运行调试不会开启普通诊断。

普通诊断开关读取延迟时，任务最多等待 1.8 秒，超时继续导出但不补录。关闭时立即停采。若撤销或清理失败，显示原因与重试关闭入口。本来源会尝试保留拒绝标记，只有成功重试后才能确认持久清理完成。两个存储都不可写时，请在恢复权限后再次核对。摘要分别标出缺章、缺封面和缺插图。

## 主动调试

[调试脚本规范](debug-script.md)说明如何主动检查缓存、操作面板和分析真实生成的文件。v1 四项检查保持离线只读，v2 按确认的操作可能联网。调试默认关闭，开关独立保存，每次导入另行确认。关闭调试会清除调试报告和恢复记录。首跳后若没有进度，可在这里手动导出最近的调试报告，按[报告排障](debug-script.md#报告排障)核对 `pending` 和 `reason`。再次导出会刷新同一任务的状态，无需重开设置。章首结构仅在计划明确要求时检查，普通诊断不采集。

缓存管理将内存和持久命中统一显示为「已缓存」。Brotli 字典明确未命中且原生解码可用时显示「无需缓存」，其余未命中显示「未缓存」，异常单独显示。`inspect.cache` 仍分别报告缓存状态与原生能力。清除按钮暂不可用。

## 读懂 JSON

`summary.first` 为首个异常或回退的阶段、原因与结果，普通缺字回退单独统计。`timeouts` 与 `retries` 按可辨认的历史重试和超时统计，图片分块数不计为重试。`recovered` 为已恢复事件数，`slowest` 取 `stageMs` 中累计最长的阶段。明细裁剪、未观测阶段可能使计数不完整。

`capabilities` 包括私有存储接口、续跑基础条件、原生 Brotli、Worker、常亮、减少动画、Web Locks 等能力。接口存在不保证权限可用，未取得的结果可省略。调试报告另按实际计划标记续跑是否启用。

先看 `result`、`counts` 和 `lastStage`，再在 `details` 中按 `slot` 或 `resource` 定位。序号从 1 开始，按这次任务的实际导出顺序计，和网络完成顺序无关。受限章只记录序号和分类。

| 字段 | 含义 |
| --- | --- |
| `schema`、`version`、`format` | 格式版本 1、脚本版本、txt 或 epub |
| `capabilities`、`concurrency` | Worker、FontFace、位图、流及 GM 图片接口是否存在，章节和图片的并发设置和实际请求峰值 |
| `range` | 正文章节起止、章数和附加章数。若有附加章，`extraSlots` 最多列 128 个位置，`omitted` 为余数。TXT 附加章在前，分组 EPUB 可按目录顺序穿插 |
| `conversion` | 保存的模式与偏好、提交时的选择、自动判断后目标、实际路径及惯用语开关。路径为 original、site、opencc、pending 或 failed。converted、original、protected 分别为成功转换、保留原文、受保护的章节数 |
| `dependencies`、`fontMode` | opencc、site、brotli 的实际使用状态与尝试数。memory、cached、native、ready、fallback、loading、failed 分别表示内存命中、已缓存、原生支持、已就绪、备用路径、加载中、失败。未调用的项缺省。字体策略为 optimize、keep 或 skip |
| `result`、`handoff` | success、partial、failed、cancelled。notStarted、returned、threw 分别表示未点击、浏览器下载点击已返回、点击抛错。无法据此确认文件已落盘 |
| `counts` | chapters 为处理完的章数，含 failedChapters。images 和 failedImages 分列去重后的成功与失败插图。另计解锁、跳过、字体优化、保留、不可用、普通缺字回退次数及恢复事件数。封面独立见 `cover` |
| `stageMs`、`elapsedMs`、`reads` | 毫秒。按前台任务阶段累计，密码输入等待单列 password。cover 为等待封面阶段，封面可与正文并行。网络读取按小于 1 秒、1 到不足 5 秒、5 到不足 15 秒、至少 15 秒四档计数，图片含封面及分块。并发读耗时不可直接相加 |
| `timings` | 封面读取、解码、编码、取字节、退避和等待分别计时。插图读取、准备、解码、编码、退避及字体处理按实际调用累计。等待可与处理重叠，准备含解码和编码，不能直接相加，未记录段未知 |\n| `activity` | 显示和隐藏切换、密码提示和自动复用次数、屏幕常亮最后观测状态、取得和释放次数及任务内持有毫秒数。请求被拒绝不影响导出 |
| `details`、`dropped` | 最多 500 条明细，优先保留最终失败，裁剪数另计。完整 UTF-8 JSON 上限 524288 字节，终态和汇总独立保留 |

`conversion.detection` 为 originalSimplified、originalTraditional、originalMixed、originalMapped、originalUnknown 或 notRun。`decision` 区分语言匹配 languageMatch、语言不匹配 languageMismatch、无法确定单一语言 undetermined、手动 manual、覆盖 override 和默认 default。自动选择完成前终止时可为 pending。以 target 和 path 判断执行结果。

## 异常分类

每条记录包含阶段、固定原因码和结果。failed 表示该项未完成，recovered 表示恢复，fallback 表示使用回退。明细数不等于缺章数。可用时附尝试次数、HTTP 状态、GM 与 Range 标志。普通章发生重试时，`history` 按顺序保留最多三次结果，如 `["HTTP_503","HTTP_522","OK"]`。受限章不保留该序列。图片和字体仅用任务内别名。共享插图的 `slots` 最多列 48 个引用章，`omitted` 为剩余数量，`synopsis` 表示简介也使用它。

| 原因码 | 判读 |
| --- | --- |
| http403、http429、challenge、restricted、login、locked | 普通禁止访问、限流、明确挑战标志、其他限制、要求登录、密码章未解锁 |
| http、network、timeout、request-error | HTTP 异常、传输失败、超时、响应页提示请求错误 |
| original、missing、identity、parse | 原始资料缺失、正文缺失、章节不匹配、内容处理失败 |
| body、truncated、headers、range、changed、budget | 响应体异常、截断、头部异常、分块校验失败、资源变化、预算用尽 |
| gm、retry、abort、unsupported、format、decode | GM 降级、重试、传输中止、接口不支持、格式不支持、解码或转码失败 |
| fontSkip、binding、fontParse、worker、face、cmap | TXT 或策略跳过、绑定、解析、Worker、FontFace 加载、字符覆盖问题。结合结果区分技术失败和成功保留原字体 |
| glyphFallback | 原始字体允许的普通缺字回退，count 为次数，不计缺章 |
| dependency、click、export、unknown | 依赖或转换器异常、下载点击异常、任务终止、无已知分类 |

本阶段不提供逐请求时间线或设备功耗分析。报告只用于定位候选问题，不能替代阅读器和实机验收。
