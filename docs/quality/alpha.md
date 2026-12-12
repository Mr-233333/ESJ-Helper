# Alpha 验收

Alpha 适用于开发候选。当前有 **80 项核心检查**，即构建 14 项、网络 6 项、离线回归 37 项、在线浏览 10 项、在线下载 8 项和导出质量 5 项。N01 是非阻断项，其余 79 项必测。编号以 [cases.mjs](../../scripts/acceptance/cases.mjs) 为准，状态和退出码见[质量体系](README.md#状态与判定)。

## 运行入口

按 [CI 本地环境](../ci.md#本地环境)安装依赖。在仓库根目录使用下列命令，按需选择检查范围。无参数时运行全部检查，含线上请求。CI 触发参数和预算见 [CI 指南](../ci.md)。

```sh
node scripts/acceptance/alpha.mjs
node scripts/acceptance/alpha.mjs --build-only
node scripts/acceptance/alpha.mjs --network-only
node scripts/acceptance/alpha.mjs --offline-only
node scripts/acceptance/alpha.mjs --browsing-only
node scripts/acceptance/alpha.mjs --download-only
node scripts/acceptance/alpha.mjs --online-only
```

`--online-only` 合并浏览、下载与在线质量。CI 在线 Job 使用 `--site-online`，在这些检查前增加站点连通性，外部服务由另一个 Job 使用 `--services-only` 检查。

## 构建与候选

[构建验收](../../scripts/acceptance/build.mjs)在两个独立临时目录中安装锁定依赖，各自生成正式、Alpha 和 Beta 三个产物。检查源码语法、关键授权和元数据、界面版本、单文件依赖、ES2020 与 Safari Userscripts 注入方式。正式构建允许写正式脚本和版本徽章，Alpha 和 Beta 模式各限对应脚本。两轮构建逐字节一致，A41 同时比较仓库当前 Alpha 文件与干净构建的 SHA-256。

A42 调用 Beta 和 Stable 验收实际使用的[候选构建入口](../../scripts/acceptance/candidate.mjs)。隔离目录与干净构建从同一 Git 工作区规则收集输入，候选重新生成脚本及正式版徽章。A42 对照首轮干净构建校验 SHA-256，复用其已安装依赖，无需额外安装或联网。正式候选固定版本与源码声明不同时，使用同一干净目录和已安装依赖生成对应的对照产物。Beta 与 Stable 通过现有汇总继承这项必测检查。

离线浏览回归与在线冒烟默认加载仓库中的候选脚本。在线报告记录实际注入的版本和 SHA-256，CI 汇总与构建报告比对。在 [Beta 工作流](beta.md)选择实际 Beta 候选时，复用相同检查并与对应 Beta 构建哈希比对。

## 离线回归

下载监测从完成标题、大小、章节与转换行、封面行和缺章警告读取结果，三个验收层级复用同一入口。特殊样本不联网。可用 `node --test tests/offline/special.test.mjs` 单独定位，先按上文安装 Chromium 和 EPUBCheck。合成表单只验证声明式 POST 适配，不证明网站采用该协议。进入 Beta 前用有权访问的会话确认站点正常提交后同章复查、密码和混淆叠加，以及 Via、iPad Safari Userscripts、Apple Books 和 Lithium 渲染与换行。只记录脱敏状态，不保留密码、响应、凭据或专有字库。

混淆字体与密码章节的专项验收统一使用 O06、O17、O33–O37 的合成夹具，覆盖 TTF、WOFF、数字字体名 WOFF2、简繁转换保护及锁定页状态。Alpha、Beta、Stable 的联网检查沿用普通公开章节；需要登录或受限的章节留待正常授权会话中的实机验证。离线结果只证明合成样本表现，实际字体渲染与解锁另行实测。

[unit.test.mjs](../../tests/offline/unit.test.mjs)直接测试无需 DOM 的模块。[browser.test.mjs](../../tests/offline/browser.test.mjs)在离线 Chromium 中测试真实界面、生产模块和候选脚本。自编书页和章节在 [fixtures](../../tests/offline/fixtures/)，预期 TXT 文本、EPUB 导航及元数据在 [golden](../../tests/offline/golden/)。路由拦截未知 URL 并使相关用例失败。OpenCC 使用锁定的本地资源，仍经过业务代码的 SRI 校验和页面桥接。

| 编号 | 主要覆盖 |
| --- | --- |
| O01–O05 | 正文读取超时、章请求重试、跨域图片请求取消、计时与后台恢复、旧偏好迁移 |
| O06–O09 | 简繁与混排识别、日文、静态 TTF／WOFF／数字名 WOFF2 混淆三态、字表缓存、OpenCC 双向及惯用语、目录顺序和同名篇章 |
| O10–O14 | TXT BOM、全文和图片占位，EPUB 封面与插图去重、简介、选段起点、多级目录、章首章末清理与跨行内样式转换 |
| O15–O20 | EPUB 标签、来源、简介和 XML 清理，全站覆盖后的原文导出，混淆和风险章节的阅读／导出保护及迟到的字体样式，CDN 容错、缺章占位、选区和计时 |
| O21–O24 | 设置保存、取消及确认重置、重复注入、设置页挂载失败后的恢复、可选元数据缺失 |
| O25 | 中文 Ruby 注音双向转换、纯假名和混写日文保护、原文模式及 Ruby／RT／RP 结构 |
| O26 | 对简介与正文中缺少有效 RT 的 Ruby 降级，保留文字、样式、换行和有效注音，再用 EPUBCheck 确认合规 |
| O27 | 解包逐项比对 SHA-256，校验 ZIP32 头、偏移、CRC32、mimetype、压缩策略、Worker 故障回退和取消 |
| O28 | 在实际 Alpha 候选验证 Worker、打包进度、计时、偏好保存与重置，比对两种模式的资源，并校验 STORE EPUB |
| O29 | 记录合成纯文字与混合资源的体积、打包耗时、最长定时器间隔及浏览器进程树 RSS |
| O30 | 原文准备和章节重试等待期间取消 TXT，保留输入且后续可正常导出 |
| O31 | 中止跨域图片及打包 Worker，丢弃旧任务回调，验证浏览器文件交付边界 |
| O32 | 下载窗口焦点、关闭与取消，单胶囊进度、趣味提示双向位移、连续速度、流光及星星避让，后台暂停、减少动态效果与资源清理 |
| O33 | 章节密码锁定、登录、访问限制、错误响应与空正文分类，TXT／EPUB 缺章占位及后续章节正常导出 |
| O34 | 用可渲染的合成 TTF、WOFF、两种 WOFF2 检查 Worker 生命周期、去指令前后轮廓、复合引用、长短 loca、字宽、cmap、去重、同名冲突、CSS、OPF 与 EPUBCheck |
| O35 | 合成同章 POST 表单的空值、显示、回车、重复提交、错误密码、不同密码单次复用、队列等待、授权与字体重叠、320px 五行详情 |
| O36 | 无表单时取消、全部跳过、重新导出、独立复查，挑战、短提示与仍锁定均不能成功 |
| O37 | 旧偏好、保留、跳过、恢复默认、受限字体、取消 Worker 和平台降级、简繁切换、两行 TXT 结果 |

O29 使用同一 Chromium 会话的合成数据对照异步 STORE 与智能压缩。定时器间隔包含操作系统调度波动，RSS 含进程间共享内存的重复计数。O29 的字体仅用于打包测量。实际可加载的自制字形、授权和映射由 [special.test.mjs](../../tests/offline/special.test.mjs) 验证。移动平台的响应性、内存和脚本管理器兼容性仍须在实机测试。

新增回归先用最小样本复现，选用合适的测试文件及唯一编号，登记到 [cases.mjs](../../scripts/acceptance/cases.mjs)。新增 HTML 后在 [测试路由](../../tests/offline/browser-fixtures.mjs)登记。比较文件时固定有业务意义的结构，避免以生成时间等动态字段作为预期。修改已有关联断言或预期样本前先核实实际行为。修复后用 `--offline-only` 检查用例清单和实际执行结果。

对报告、请求和站点前置条件的回归，在 [harness.test.mjs](../../tests/acceptance/harness.test.mjs)用合成响应复现。可在临时样本中注入缺章、缺失 BOM、损坏 XHTML、跳过用例或错误候选哈希，再确认检查确实失败。

## 样本与下载

自动验收的 ESJ Zone 样本来自 `https://www.esjzone.one`，使用无登录的浏览器会话。访客书页为《雨狐小姐的日常》（`1788983302`），固定公开的第五、六话分别为 `580517`、`580652`，以链接身份定位并核对实际选区。另一个镜像保留在离线与脚本元数据覆盖中。联网操作遵守[请求与重试限制](../ci.md#在线请求预算)。

| 编号 | 验收内容 |
| --- | --- |
| N01、N03、N06、N07 | 判断首页是真实论坛分类页或书籍首页，检查公开书页与第五话有实质内容且来自同一站点。N01 单独保留。 |
| N04、N05 | 检查 OpenCC CDN 返回可用脚本，Sleazy Fork 返回符合预期的正式版元数据。 |
| B01–B10 | 提前注入、书页与目录、下载入口唯一、弹窗和范围预览、齿轮版本、设置保存及退出、章节正文可见、无助手来源的运行异常或意外文件下载。 |
| D01–D08 | 对固定两章各导出一次原文 TXT 和 OpenCC 简体加惯用语 EPUB。检查候选、选区、进度与计时、实际下载、文件名、章节数量和顺序。 |

联合运行复用 Chromium 会话、书页和导航响应，第六话在导出前额外预检。D、Q 用初始偏好完成，弹窗关闭后再运行 B，避免设置操作影响下载用例。若只有书页和第五话可读，已有浏览检查仍可执行，依赖第六话的下载及文件质量记录受阻。真实文件只在临时目录存在，在清理前由 `inspectFiles` 回调直接检查，回调结束后不再使用该路径。

## 文件质量

| 编号 | 验收内容 |
| --- | --- |
| Q01 | 使用 EPUBCheck 校验由离线回归导出的样本。 |
| Q02 | 对照原文 TXT 的 UTF-8 BOM、书名、作者、完整正文、章序、段落、换行和图片占位。 |
| Q03 | 核对 EPUB 的 OPF 元数据、书脊、Nav、NCX、包内引用、书内目录及真实封面。 |
| Q04 | 用锁定的 OpenCC 词典对照正文转换、XHTML 布局、插图及去重，保留代码、标记的日韩语与混淆正文等受保护内容。 |
| Q05 | 使用 EPUBCheck 校验真正在线导出的 EPUB。 |

对照直接使用预检的书页与章节数据，不加抓正文或重新导出。TXT 依据自身换行与占位投影比较。EPUB 忽略序列化造成的边缘或连续布局空格差异，同时核对段落、换行、内联格式和分隔线。封面验证区分站点无封面与下载失败。图床受阻记录 `BLOCKED`，取得可用图片后嵌入或图像比对不符记录 `FAIL`。

EPUBCheck 的 Fatal、Error、Warning 均须为零。工具版本、安装和排查见 [CI 指南](../ci.md)。脚本管理器注入、移动端文件保存及 Apple 图书等阅读器的行为以实际核对的设备和环境为准。

现行样本和用例的既有运行可从 Alpha.5 的 [GitHub Actions](https://github.com/Mr-233333/ESJ-Helper/actions/runs/48503350699) 与 [CircleCI 调度汇总](https://github.com/Mr-233333/ESJ-Helper/actions/runs/48503595453) 追溯。两次报告均记录该候选的 68 项通过。
