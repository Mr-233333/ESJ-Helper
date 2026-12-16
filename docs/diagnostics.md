# 导出诊断

在齿轮的「更多设置」或站点的「ESJ Helper 设置」中，进入「更多 → 诊断与调试」。确认开启后，执行一次 TXT 或 EPUB 导出。任务结束后关闭下载窗口，在同一书页回到「诊断与调试」，点「导出诊断数据」旁的「导出」。文件名只含固定前缀和时间戳。

- 默认关闭。开关保存在当前标签页、当前源的 `sessionStorage` 中，刷新后仍生效。不同镜像或不同子域不共享。存储不可用时提示「仅本页有效」。
- 只记录开启后的下一次及后续正式导出。打开窗口、范围预览、后台预取和「环境自检」不会生成报告。手动自检沿用转换与字体检查，缺少依赖时可能下载。
- 报告只在当前页面内存中保留一份。新任务运行时保留上一份，成功、部分完成、失败或取消时替换。同页切换设置和短暂切后台不清除。关闭诊断、刷新或离开书页会清空，浏览器后退不会找回。切书前先保存。
- 诊断不增加网络请求，也不上传。只保留固定分类、能力标志、任务相对序号、计数和时长。不写入书章 ID、标题、正文、密码、身份、Cookie、请求头、地址、完整 UA、原始异常、堆栈、DOM、图像或字型数据。序号和组合统计仍可能间接反映阅读范围，分享前请检查。
- 缓存资源标为「未检测」。清除缓存、导入调试脚本与反馈问题暂不可用。

## 读懂 JSON

先看 `result`、`counts` 和 `lastStage`，再在 `details` 中按 `slot` 或 `resource` 定位。序号从 1 开始，按这次任务的实际导出顺序计，和网络完成顺序无关。受限章只记录序号和分类。

| 字段 | 含义 |
| --- | --- |
| `schema`、`version`、`format` | 格式版本 1、脚本版本、txt 或 epub |
| `capabilities`、`concurrency` | Worker、FontFace、位图、流及 GM 图片接口是否存在，章节和图片的并发设置 |
| `range` | 正文章节起止、章数和附加章数。若有附加章，`extraSlots` 最多列 128 个位置，`omitted` 为余数。TXT 附加章在前，分组 EPUB 可按目录顺序穿插 |
| `conversion` | 保存的模式与偏好、提交时的选择、自动判断后目标、实际路径及惯用语开关。路径为 original、site、opencc、pending 或 failed。converted、original、protected 分别为成功转换、保留原文、受保护的章节数 |
| `dependencies`、`fontMode` | opencc、site、brotli 的实际使用状态与尝试数。memory、cached、native、ready、fallback、loading、failed 分别表示内存命中、已缓存、原生支持、已就绪、备用路径、加载中、失败。未调用的项缺省。字体策略为 optimize、keep 或 skip |
| `result`、`handoff` | success、partial、failed、cancelled。notStarted、returned、threw 分别表示未点击、浏览器下载点击已返回、点击抛错。无法据此确认文件已落盘 |
| `counts` | chapters 为处理完的章数，含 failedChapters。images 和 failedImages 分列去重后的成功与失败插图。另计解锁、跳过、字体优化、保留、不可用、普通缺字回退次数及恢复事件数。封面独立见 `cover` |
| `stageMs`、`elapsedMs`、`reads` | 毫秒。按前台任务阶段累计，密码输入等待单列 password。cover 为等待封面阶段，封面可与正文并行。网络读取按小于 1 秒、1 到不足 5 秒、5 到不足 15 秒、至少 15 秒四档计数，图片含封面及分块。并发读耗时不可直接相加 |
| `activity` | 显示和隐藏切换、密码提示和自动复用次数、屏幕常亮最后观测状态。请求被拒绝不影响导出 |
| `details`、`dropped` | 最多 500 条明细，优先保留最终失败，裁剪数另计。完整 UTF-8 JSON 上限 524288 字节，终态和汇总独立保留 |

## 异常分类

每条记录包含阶段、固定原因码和结果。failed 表示该项未完成，recovered 表示恢复，fallback 表示使用回退。明细数不等于缺章数。可用时附尝试次数、HTTP 状态、GM 与 Range 标志。图片和字体仅用任务内别名。共享插图的 `slots` 最多列 48 个引用章，`omitted` 为剩余数量，`synopsis` 表示简介也使用它。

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

本阶段不提供逐请求时间线、设备功耗分析、缓存探测或调试执行器。报告只用于定位候选问题，不能替代阅读器和实机验收。
