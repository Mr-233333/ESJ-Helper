# 数据依赖与阅读对照

## 资源与边界

生产脚本内置 opencc-js 1.4.2 的 ConverterBuilder、fflate 0.8.3、字体 Worker 和 brotli 1.3.3 解码逻辑。[资源清单](../src/platform/data-sources.js)锁定两个上游对象，均以 HTTP 解码后的字节为准。外部数据适用 Apache-2.0，OpenCC 核心适用 MIT，具体归属及条款见 [LICENSE](../LICENSE)。

| 数据 | 字节 | SHA-256 |
| --- | ---: | --- |
| opencc_data-1.4.2-py3-none-any.whl | 553157 | `60aa561acd3f0a122fad71ba141356a877bb3305c72573177c76ecb0b26e26ef` |
| Google Brotli db24a98a 的 c/common/dictionary.bin | 122784 | `20e42eb1b511c21806d4d227d07e5dd06877d8ce7b3a817f378f313653f35c70` |

- OpenCC 首选 PyPI。仅在有跨域 GM 二进制接口时尝试阿里云及清华，要求可取消、匿名、无 Referer、同一最终地址和准确的 ArrayBuffer。GM 非流式接口只能检查进度与返回结果，不能保证分配前截断。Brotli 依次用 jsDelivr、JSDMirror 与 GitHub Raw。fetch 拒绝重定向，流式限长。两个资源均不执行外部代码。
- [共享加载器](../src/platform/data-cache.js)在同页合并请求，优先取本站 IndexedDB。键包含资源、版本、格式与哈希。读出和下载都核对长度及 SHA-256。坏缓存删除后重取，不设固定过期时间。写入失败只保存在本页。Web Locks 最多排队 1.4 秒，无锁或超时允许跨页重复。localStorage 只记有效来源和失败退避，禁用时在本页维护。
- 首屏完成后等待空闲，前台串行准备数据，不建词树或字体 Worker。忙碌、离线和隐藏时让路。失败退避 1、5、15、30、60 分钟加少量抖动。主动调用可越过退避并接管预取，900 ms 后允许第二源并行，单资源共享 12 秒总限时，首个校验成功者胜出。最后一名消费者退出即取消。
- [Wheel 适配](../src/conversion/wheel.js)只读取 12 个 TXT、4 个 JSON，归档与所选总展开上限均为 1.5 MiB，单项 1.25 MiB。实测共 1,181,726 B。当前方向按需解压，过滤规则、分词、字典顺序和转换链与上游对齐。同页复用转换器。简转繁的大词表解析与建树之间让出主线程。章节自动检测与准备工作并行，原文和字体检查仍决定是否应用。全站标题与正文共用任务。失败保留可读正文，导出需用户决定是否改用其他方式。
- Worker 用已知样本实测原生 Brotli。不可用时通过构建别名替换原字典初始化器，向 Worker 转移已验证字典的副本并验证输出。原生与 JS 解码都限制输出。无法安全验证 WOFF2 时记录缺章，保留其他章节及 TTF、WOFF1 的安全回退。同一任务内字典失败遵守退避。「更多设置 → 诊断与调试 → 导入调试脚本」可用已验证的现有资源转换固定短语，并调用独立的字体 Worker 验证内置样本。
- Alpha.4 为 283,523 B，Alpha.5 为 229,821 B（224.4 KiB，减少 18.94%）。Worker 解码器从约 92.6 KB 降为 22,036 B。新核心 3,732 B，Wheel 适配 2,451 B，数据来源、缓存与空闲调度共 6,807 B。这些为 esbuild 模块统计，内嵌 Worker 另有字符串转义开销。

## 简转繁派生缓存

通过原始资源加载器取得已校验 Wheel 后，只有简转繁会查询本地 C2。原始资源缺失且断源时沿用原有失败处理。繁转简不查询 C2，关闭阅读转换时空闲预取只准备原始资源。[内置检查](diagnostics.md)仅使用已有资源。优先检查内存，枚举现有数据库后只读核验已知键，不能确认时不尝试建库。本站字表检查不调用页面函数，不安排刷新。

- 复用 `esj-public-data` v1 的 `data`，保留原始键。派生键为 `esj:derived:opencc:s2tw:c2-v1:<引擎版本>:<Wheel SHA-256>`。每个站点源只有一份当前记录，s2tw 与 s2twp 共用。无需新增网络源、权限或退避记录。
- [固定清单](../src/conversion/s2-cache.js)依次拼接七个 TXT 和两个 JSON 的原字节，合计 1,089,022 B，SHA-256 为 `6f5ba2e68f870f04d791b55c5270c456f8a2665c9a0dd982249f4093bac88015`。先校验类型、精确长度及固定摘要，再按边界切片并严格解码。命中仍需解析和建树。
- [公共存储](../src/platform/public-store.js)的原始资源事务预算维持 600 ms。C2 前台打开、读取和事务完成共用 60 ms，校验与解析另计，不等待写锁。超时或无法访问存储时，本页继续使用 Wheel，未命中和损坏也直接回退。超时不会删除记录。
- 当前转换器成功后复用已解包字节，空闲时补齐缺项、校验并原子写入。隐藏、导出、离页或消费者退出时让路。支持 Web Locks 时只尝试立即占用写锁，竞争失败即跳过。只有写入时才按专用前缀检查旧格式和旧版本键。配额失败或事务中止不影响转换，不把未提交的结果记作持久化成功。
- 更新依赖或格式时按 [CI 环境](ci.md#本地环境)准备数据，再运行 `node --test --test-name-pattern='O43 ' tests/offline/data.test.mjs`。O43 从锁定 Wheel 重新计算两个模式实际消费的路径并集、各文件长度与拼接摘要，同时比较 npm 文件和 UMD 转换结果。O50–O52 使用临时配置和受控时序，正式候选身份及各项结果以该提交的 Alpha CI 汇总为准。

## 离线复现

可选对照使用实际两版脚本，将资源地址指向本机，冷读之后等待后台写入提交再测新文档和换章。JSON 中 `verifiedC2` 标出派生包校验路径，`c2Hash` 记录摘要耗时。附加 `--smoke` 只跑一轮惯用语模式，不跑重启和长矩阵。该入口不在常规 CI 耗时判定中。

```sh
git show 21a4a5350edb7001733cfbec204090765b4ee567:ESJ-Helper.alpha.user.js > /tmp/alpha5.user.js
node tests/offline/reading-benchmark.mjs /tmp/alpha5.user.js ESJ-Helper.alpha.user.js
```

### 固定版本对照

按 [CI 本地环境](ci.md#本地环境)准备依赖，再从仓库根目录执行。脚本只使用本机回环服务。保留 Alpha.4 的固定 SRI 校验，分别把两版资源地址指向本地服务，无外网请求或额外延迟。旧版仅作本地基准。

```sh
git show d6c88315087aa28948c90e7dcb2bb877113a0e00:ESJ-Helper.alpha.user.js > /tmp/alpha4.user.js
git show 21a4a5350edb7001733cfbec204090765b4ee567:ESJ-Helper.alpha.user.js > /tmp/alpha5.user.js
node tests/offline/reading-benchmark.mjs /tmp/alpha4.user.js /tmp/alpha5.user.js
```

[历史测量与样本条件](https://github.com/Mr-233333/ESJ-Helper/commits/dev/docs/reading-data.md)按提交追溯。分别比较冷读、新文档和换章。转换前的动画帧回调计数不能证明屏幕闪烁，功能回归也不能证明速度提升。

## 待实机复测

在 Android Via、iPadOS Safari + Userscripts、桌面 Chrome/Edge + Tampermonkey 分别访问 www.esjzone.one、www.esjzone.cc。核对首次加载、换章、重启、断开数据源后的命中与未命中、GM 镜像能力、离线检查及浏览器清理站点缓存后的恢复。比较仅正文自动与覆盖、全站标题和正文、TXT/EPUB 及真实 WOFF2。用正常授权会话检查密码输入、复用、失败、取消，核对完成页间距与设置页收起、保留及重置。浏览器离线夹具不证明真实脚本管理器的网络权限与隔离环境已通过。
