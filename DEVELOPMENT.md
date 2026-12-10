# ESJ Helper 开发与验收

2.4.0 的模块化迁移以正式标签 `v2.3.2`（`00e5259`）为基准。使用 Node.js 18 或更高版本，在仓库根目录运行以下命令。

```sh
npm ci
npm run build
npm run build:alpha
npm run build:beta
```

`src/` 是 JavaScript 源码。普通构建生成根目录的 `ESJ-Helper.user.js`，版本来自 `src/userscript-header.txt`。当前公开测试版为 `2.6.0-beta.2`，使用 `npm run build:beta` 生成 `ESJ-Helper.beta.user.js`，功能与验收过的 `2.6.0-alpha.5` 一致。当前 Alpha 候选为 `2.6.0-alpha.5`，产物为 `ESJ-Helper.alpha.user.js`。各产物的元数据和齿轮面板使用同一版本值。构建压缩单文件脚本并保留元数据及 ES2020 目标，同时校验 Safari Userscripts 4.x 的解构参数注入方式。严格模式指令须放在脚本自己的函数体内。

## 代码入口

- `src/main.js` 在 `document-start` 优先检查设置 hash，然后等待 `head` 安装字体隔离和其余样式。导航入口、设置页、齿轮和下载入口按各自的节点独立挂载。详情页随即预加载 OpenCC，点击下载时等站点就绪后才读取完整目录。原生就绪之后恢复站点简繁偏好并启用在线阅读。
- `src/ui/settings-navigation.js` 尽早统一公告字号，维持设置入口在菜单末尾。紧凑布局保留菜单的测量盒，按实际可见按钮和标志的边界判断重叠。`src/ui/settings-page.js` 在直接打开设置 hash 时，一旦有文档根节点就能注入局部屏蔽样式。挂载完成时沿用同一个根节点状态，离开设置、初始化失败或超时会恢复站点内容。
- `src/site/early-styles.js` 用顶栏局部 CSS 屏蔽 Discord 和 QQ。在详情页识别书籍区域，在章节页核对回整合链接与当前书籍，再隐藏已确认页面的评论。`src/preferences.js` 继续以 GM 存储为准。镜像的同步缓存只保留两个屏蔽布尔值和 30 分钟有效期。缓存状态最多等待 GM 确认两秒，等待超时恢复默认显示，GM 返回后再校正。无 GM 存储时直接读取站点本地偏好。
- `src/site/startup.js` 在等待期间检查新增节点及其子树。目标齐全后立即释放观察器。缺失目标在 `DOMContentLoaded` 或脚本晚注入后的五秒停止观察。离页时暂停等待，BFCache 恢复时重新检查。`src/site/language.js` 在简繁按钮出现后只观察按钮组，并向各界面同步语言。
- `src/site/` 管理站点语言、在线阅读、原始目录、选区和章节请求。`src/platform/` 提供带超时的请求、有序并发、脚本管理器跨域图片请求和文件下载。
- `src/conversion/` 管理默认引擎、OpenCC 和简繁检测。诊断、预览和导出共用 OpenCC 加载状态。页面桥接函数会被序列化并在网页中执行，其函数体须自包含。
- `src/export/` 接收选区、书籍信息、转换函数和进度回调。`epub/` 中的插图编号和 ZIP 实例属于单次导出。篇章对象由同组章节共享，NCX 依赖对象身份识别同名但不同的篇章。
- `src/ui/` 管理齿轮、弹窗、文案和异步预览。公共版本检查和缓存位于 `src/updates.js`。

## 安装与手动对照

在测试环境中安装候选脚本。2.5.0 起使用 GitHub 仓库地址作为命名空间。安装前核对候选脚本的名称和命名空间，管理器可能把旧标识和新标识识别为两份脚本。每次只启用一个版本。Safari Userscripts 4.x 按文件名保存脚本偏好，换版本时覆盖同名文件可以延续偏好。切回基准时重新安装标签中的脚本。[安装当前 Beta](https://github.com/Mr-233333/ESJ-Helper/releases/download/v2.6.0-beta.2/ESJ-Helper.beta.user.js) · [安装 Alpha.5 对照版](https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/v2.6.0-beta.2/ESJ-Helper.alpha.user.js) · [安装基准 2.3.2](https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/v2.3.2/ESJ-Helper.user.js)

用慢速网络打开书籍详情页，核对齿轮和下载入口出现后可以正常使用。选择站点简体或繁体后打开另一页，再用浏览器返回，确认语言、齿轮提示和设置页路由保持正常，页面只保有一套助手控件。实际脚本管理器的注入时机、授权接口和文件保存需在 Android Via、iPadOS Safari Userscripts 和桌面 Tampermonkey 分别验收。

开启「屏蔽评论区」及「屏蔽社群图标」并普通刷新，再用慢速网络打开详情页和章节页，检查第一次渲染及返回页面时的可见状态。普通论坛帖子应保留评论，顶栏应保留搜索和账号。关掉开关或恢复默认设置后，元素应立即恢复。首次进入另一镜像时，等待共享偏好读取，再刷新一次检查该镜像的缓存。用慢速页面测试提前点击下载，待窗口出现后核对最后一章已在选区内。

Alpha.2 在有本地偏好的测试页模拟目录响应延迟 1.7 秒，每种页面对照运行三轮。从目标节点出现到采样到隐藏的中位数，Chromium 从约 1.71 秒降到约 1–2 毫秒，桌面 WebKit 从 1.81–1.95 秒降到 23–47 毫秒。首次进入没有缓存的镜像仍需等待 GM 返回。Alpha.3 为缺少 `:has()` 的浏览器补充了工具栏局部观察，以便收起仅包裹一个邀请链接的外层容器。

Alpha.3 使用站点 CSS 和 1.2 秒的解析延迟对照。两种桌面浏览器中，Alpha.2 在解析期间仍显示 20px 公告和底层网页，Alpha.3 此时已显示 15px 公告、末位的设置入口和设置页。直接访问、刷新、退出与前进后退均有浏览器覆盖。故障注入验证了挂载异常会恢复原始内容，缺少页面容器时等待最多四秒。异常慢的页面超过此期限时可能短暂露出底层内容。

在含两种社群入口、搜索、账号和「建立新小说」的顶栏样例中，1296px 时显示社群会切到紧凑布局，屏蔽后恢复横向菜单。工具栏固定外框在测试中仍保留原尺寸。调整偏好、GM 校正、旋转和模拟缺少 `:has()` 均通过 Chromium 与桌面 WebKit 验证。Android Via、iPadOS Safari Userscripts、桌面 Tampermonkey 待人工验收。

在桌面 Tampermonkey、Android Via 和 iPadOS Safari Userscripts 上，用同一本书、同一选区分别检查基准与候选版本。记录设备、管理器版本、镜像、预期与实际结果。

| 场景 | 核对结果 |
| --- | --- |
| 两个镜像的普通页、详情页 | 普通页有原生齿轮，详情页书籍操作栏有下载按钮。用 `esjzone.one` 无 `www` 的详情页额外验证下载按钮和章节请求。核对齿轮版本、诊断、检查更新和红点。在「默认」「仅正文」「全站覆盖」间切换，核对简繁按钮下的接管提示只在后两种范围显示，语言随界面切换。章节页的提示应在简繁按钮与「字体大小」之间。用新会话在齿轮中依次选「简」「繁」「原」，每次进入同一镜像的另一页，核对选中项和实际文字。 |
| 设置页 | 核对「站方公告」的字号和行高与其他菜单项一致。登录后有「建立新小说」时，设置入口仍是侧栏最后一项。从侧栏、齿轮面板、下载弹窗的「更多设置」及页脚版本号打开 ESJ Helper 设置。通过齿轮入口打开后返回，核对齿轮面板已收起。核对顶栏、搜索、简繁标题及浏览器前进后退。从侧栏页面打开设置后，再点该页面的菜单项，核对侧栏收起并原地恢复内容。点另一个菜单项时核对网站的原生跳转。 |
| iPad 和窄窗口顶栏 | 横竖屏切换，分别核对只有 Discord 和同时出现 QQ、Discord、「建立新小说」的布局。空间不足时通过原生侧栏进入设置，顶栏按钮可以正常点击。拉宽后恢复横向菜单。 |
| 导出偏好 | 切换默认、覆盖和自动检测，重新打开设置页和下载窗口核对保存结果。自动检测只在选区原文明显与站点简繁界面不同时应用偏好，核对切换范围、立即提交以及手动改写转换选项。检查更新可手动执行。 |
| 网络性能 | 核对章节并发可选 2、4、6，图片并发可选 1、3、4，默认分别为 4 和 3。检查旧偏好映射到最近档位，等距时优先默认档。调整设置后重新打开下载窗口，检查 TXT 和 EPUB 的章节请求（含语言抽样）及 EPUB 的封面和插图请求各自遵循上限。检查章节顺序、重复插图去重、单张图片失败及恢复默认设置。 |
| 在线阅读 | 在小说详情页与章节页分别开关「屏蔽评论区」，核对评论、回复和分页同步显隐。开关「屏蔽社群图标」时核对顶栏布局。核对「默认」收起选项并恢复原生文字，「仅正文」可选择自动检测或覆盖，检测依据是选择的阅读语言。「全站覆盖」可直接选择语言和惯用语，并转换浏览器标签页标题。从设置返回原页面时检查标签页标题是否跟随所选范围恢复。分别检查首页及章节页的导航、标题、评论与正文，核对全站转换保留链接、插图、输入内容和脚本设置。用旧 Alpha 偏好验证已开启的正文转换可延续。关闭 CDN 后验证页面仍可阅读。 |
| 共享偏好 | 先在存有旧偏好的镜像打开设置页或下载窗口，再切镜像检查偏好已继承。已有共享值时另一个镜像的旧值不会覆盖它。点页面左下角的「恢复默认设置」，核对弹窗提示作用范围。取消后偏好保持原值，确认后在其他镜像重新打开设置页核对默认值。脚本管理器未提供存储接口时使用当前站点存储。 |
| 弹窗和选区 | 核对窄屏、焦点、触控、关闭、范围校验、忙碌期间重复提交和导出后恢复。切换范围或重新打开，旧预览不会覆盖当前输入。下载期间尝试刷新，取消浏览器的离页确认后继续下载。确认导出结束或失败后可以直接刷新。 |
| 下载耗时 | 对 TXT 和 EPUB 提交有效任务，检查右下角从 `0s` 起每秒更新。无效提交保持原有计时状态。下载时切到后台再返回，核对实际经过时间。成功或失败后核对最终值保持显示，再次导出从零开始，关闭弹窗后清除。 |
| 章节与转换 | 核对登录态、原始标题、首中末抽样、单章和整本附录。分别选择原文、站内、OpenCC 双向和惯用语开关，检查书名草稿、章名、正文及作者。 |
| CDN 不可用及恢复 | 阻断 OpenCC 后刷新详情页，原文和默认引擎仍可导出；选 OpenCC 时提示失败。恢复连接后在同一页面重试。 |
| TXT | 检查 UTF-8 BOM、文件名、所选章节顺序、换行、图片占位和单章抓取失败提示。 |
| EPUB | 用阅读器打开，分别从阅读器目录和书内目录跳到首章、中间篇章和末章。核对封面、多级目录跳转、选段起点、同名篇章、跨粗体或斜体的词组、插图与缺图占位。检查跨域图片和超大图缩放。 |
| EPUB 章首空行 | 对含开头空段或连续换行的章节导出，分别以缩进文字、插图、分隔线和带样式的内容为开篇核对。检查章内间距、章末清理以及书内简介页的排版。 |
| EPUB 作品标签 | 核对「嵌入作品标签」默认开启、关闭后保存、恢复默认后重新开启。对有标签和无标签的小说测试，开启全站覆盖后分别用原文、默认引擎、OpenCC 及惯用语导出，解包检查 `OEBPS/package.opf` 的 `dc:subject` 内容、顺序和清洗后的去重结果。在 Apple 图书实测导入和阅读。 |
| EPUB 来源与简介 | 在两个镜像分别从含查询参数和锚点的详情页导出，核对 `dc:source` 保留当前域名及作品路径。四种导出转换选项下核对 `dc:description` 使用原始简介，保留段落、分隔线和合法 Unicode。关闭「嵌入简介页」后仍有 `dc:description`。检查纯文本转义、非法控制字符过滤以及无简介时省略字段。 |

### 在线游客验收

每次发布前，用未登录 ESJ Zone 的浏览器安装候选脚本，打开 [《雨狐小姐的日常》](https://esjzone.one/detail/1788983302.html)。确认齿轮里的版本与候选版本一致，详情页出现下载按钮。

1. 填写第 5–7 项。核对选区从「第三話：轉生女兒身？」到「第五話：情債2」。如果网站调整目录编号，按章名重新定位这三章。
2. 先选「不转换」，再选「简体中文」及 OpenCC。两种设置各导出 TXT 和 EPUB，核对三章正文齐全、顺序一致，且没有章节下载失败的占位。TXT 保持 UTF-8 BOM。
3. 打开两份 EPUB，从阅读器侧栏跳到书内目录页。原文版的入口和页标题都是「目錄」，第四、第五话列在「《情債》」下。OpenCC 简体版使用「目录」，篇名和正文也为简体。核对两份 EPUB 都能跳到所选范围的首章和末章，并分别运行下方的 EPUBCheck。
4. 关闭「嵌入目录页」后重复两种 EPUB 导出。核对阅读顺序和侧栏少了书内目录页，篇章与章节仍可跳转。对两份文件分别运行 EPUBCheck。
5. 核对「嵌入简介页」默认开启，简介位于封面后、目录或正文前。比较原文和 OpenCC 简体简介的段落、换行、字号与颜色。关闭简介页后，包内和侧栏都应移除简介，目录页开关独立生效。对两种设置分别运行 EPUBCheck。

云端 Chromium 使用这本书复测真实页面和章节下载。云端测试可用仅允许访问样本封面地址的跨域请求适配器，核对实际封面是否写入 EPUB。Tampermonkey、Via、Safari Userscripts 的实际注入与保存，以及跨域封面、插图和苹果图书的阅读表现，继续在相应的设备和阅读器上检查。需要登录的章节另用登录会话验收。

比较并发档位时，用《雨狐小姐的日常》的完整目录在线导出 EPUB，从点击导出到文件保存计时。每轮禁用浏览器缓存，记录网络限速、并发档位、总耗时及缺章缺图数。

### EPUBCheck

每次发布前，对本轮用候选脚本实际导出的 EPUB 运行 EPUBCheck。使用 [EPUBCheck 官方发行版](https://github.com/w3c/epubcheck/releases)，解压后执行以下命令，并记录 EPUBCheck 版本和检查结果。

```sh
java -jar /path/to/epubcheck/epubcheck.jar "/path/to/export.epub"
```

以零错误、零警告为通过标准。发现问题后，用修正后的候选脚本重新导出并复查。阅读器中的翻页、目录和跳转另按手动流程验收。

迁移期间已在本地 Chromium 样例上下载 TXT、EPUB 并核对文件内容，同时对照了原版和 beta 的 OpenCC 加载失败、重试及页面桥接路径。更新检查使用模拟的远端版本数据。三种脚本管理器的实际安装、移动端文件保存和已登录站点仍由上述手动流程验收。

## README 徽章

`scripts/update-badges.mjs` 从 `src/userscript-header.txt` 的正式 `@version` 和 [Sleazy Fork JSON API](https://api.sleazyfork.org/scripts/606727.json) 的 `total_installs` 读取数据。运行 `npm ci` 安装锁定的 PNG 编解码依赖。Actions 使用 Node.js 24.11.1。

```sh
npm run badges:update
npm run badges:update -- --output-dir /tmp/esj-badge-preview
npm run badges:version
```

`scripts/badges/` 保存来自 `main` 提交 `c949189` 的 VERSION 和 INSTALLS 原图。数字图集按同一提交的 `assets/badges/license.png` 校准，使用 DejaVu Sans Bold 2.37、33 px 和原有字距。图集以灰度 PNG 固定数字的抗锯齿覆盖率，所以日常生成无需安装字体或调用系统字体渲染器。生成器会先重绘 LICENSE 的 `4.0` 验证像素，再核对结果的尺寸、透明度和数字区以外的 RGBA 像素。当前模板的 INSTALLS 数字区最多容纳两位。数字超出原有区域时，命令报错并保留原徽章。

`dev` 上的 Actions 只在临时目录生成样例并输出 SHA-256。`main` 上会按日、手动触发或在徽章相关文件发生变化时重新读取数据，只提交像素确有变化的徽章 PNG。安装量接口暂时不可用时会重试一次，最终失败会在 Actions 中显示。版本徽章仍可更新。

正式发布时，先更新 `src/userscript-header.txt`，再运行 `npm run build`。此命令同时生成 `ESJ-Helper.user.js` 和 `assets/badges/version.png`，版本徽章生成无需访问 Sleazy Fork。把脚本、版本徽章、两份 README 的版本说明与缓存参数、更新日志一并纳入发布提交。完成上述验收后再打正式标签和发布。Beta 发布在 `dev` 更新测试版版本号，使用 `npm run build:beta` 重建脚本，并在 `Beta acceptance` 选择 `beta` 验收。确认发布附件与报告中的候选产物 SHA-256 一致后创建 GitHub Pre-release。脚本内的「检查更新」继续查询 Sleazy Fork 正式版，Beta 通过 GitHub 安装链接分发。

## Alpha 自动验收

GitHub Actions 的「Alpha acceptance」在 `dev` 推送时使用 GitHub Actions 执行全部检查。手动触发可选 `github`（默认）或 `circleci`。构建、外部服务探测和离线回归始终在 GitHub，目标站探测和在线验收只在选定平台执行。在 GitHub 上，各 Job 使用独立的 Ubuntu 24.04 Runner 并行执行，使用 `.node-version` 锁定的 Node.js 24.11.1。构建 Job 使用该版本自带的 npm 11.6.2。同一分支的新提交会取消过时任务。在相应 Job 的菜单选择「Re-run job」即可单独重跑该 Job，统一汇总随之重新生成。选择「Re-run all jobs」可重验原提交的全部检查。

```sh
gh api --method POST repos/Mr-233333/ESJ-Helper/actions/workflows/alpha-acceptance.yml/dispatches -f ref=dev
```

在 Linux 或 WSL 使用上述 Node.js 和 npm，在仓库根目录运行以下命令。报告默认写入系统临时目录，也可以用 `ESJ_ACCEPTANCE_REPORT` 指定路径。全量命令需要先安装下文的离线测试依赖。

```sh
node scripts/acceptance/alpha.mjs
node scripts/acceptance/alpha.mjs --build-only
node scripts/acceptance/alpha.mjs --network-only
node scripts/acceptance/alpha.mjs --offline-only
node scripts/acceptance/alpha.mjs --online-only
node scripts/acceptance/alpha.mjs --browsing-only
node scripts/acceptance/alpha.mjs --download-only
```

- **构建和静态检查**在两个独立临时目录中执行锁文件安装，调用项目已有的正式、Alpha、Beta 构建。检查语法、元数据及关键授权、脚本内版本、单文件模块依赖、ES2020 目标和 Safari Userscripts 4.x 的注入函数包裹。每种模式从缺少该产物的状态构建，并校验文件写入范围。正式构建允许生成正式脚本和版本徽章，Alpha 与 Beta 各自只允许生成自己的脚本。两轮产物必须逐字节一致，当前允许变化的构建字段为空。A41 另将仓库跟踪的当前 Alpha 候选脚本与新构建的 Alpha 比较 SHA-256；正式版和 Beta 历史产物只参与既有的构建模式检查。
- **连通性**N01 是非阻断的游客首页探测。游客打开 `https://www.esjzone.one/` 时，HTTP 200 可返回「論壇 - ESJ Zone」。有论坛分类结构及入口才通过，带作品链接的正常小说首页也通过。N03 检查《雨狐小姐的日常》详情，N06 检查第五话实质正文，N07 要求两个页面同时在 `www.esjzone.one` 可用。N04 OpenCC CDN 和 N05 Sleazy Fork 元数据始终由 GitHub 外部服务 Job 验收。无凭据 GET 以 15 秒为限，只有超时和 HTTP 408、504 等待 5 秒重试一次。
- **通过标准**当前固定清单共 68 项，构建 13、网络 6、离线回归 26、浏览 10、下载 8、质量 5。67 项必测，N01 为非阻断。离线样本和构建元数据检查继续覆盖 `.cc`，在线默认路径不探测该镜像。全部必测通过时退出 0。构建、报告、平台调度或功能断言错误记为 `FAIL`，退出 1。外部服务不可用记为 `BLOCKED`，退出 2。依赖用例未执行记为 `SKIP`，必测项跳过仍会阻断验收。
- **报告与故障排查**先看 Unified acceptance result，按 A/N/O/B/D/Q 分组核对结果、数量、耗时和失败原因。汇总检查四份报告的版本、分支、提交、用例唯一性、必测标志及 Runner 结论。A41 校验仓库里当前候选脚本与干净构建的 SHA-256，汇总再校对在线使用的脚本。缺少报告或用例、重复用例及哈希不符均会阻断。检查 `alpha-online-report` 中每次预检的 HTTP 状态、最终地址、镜像、原因及 Chromium 版本。执行过的用例耗时会分组汇总，在线报告另列预检、浏览、下载、质量各阶段的实际耗时，Job 和统一报告记录总用时，独立重跑保留各报告的尝试编号。CI 仅保存脱敏 JSON，不保存截图、正文、Cookie、原始 EPUBCheck 文件或电子书。

### 故障注入记录

第一阶段在临时工作区验证了语法错误、缺失授权、脚本内版本不一致、越界写文件和不可复现构建分别触发 A01、A02、A21–A33 对应产物校验、A21/A31 和 A40 失败。本次补测如下，故障注入在临时目录执行。

| 故障 | 实际结果 |
| --- | --- |
| 仅给当前 Alpha 候选脚本追加一行注释 | A40 通过，A41 检出 SHA-256 不一致，退出码 1 |
| 两个首页分别返回论坛分类和 HTTP 403，公开章节首次超时后恢复 | 两个首页保留 `BLOCKED`，N06 在第二次请求通过，退出码 0 |
| 公开章节连续超时 | N06 共请求两次，保持 `BLOCKED`，退出码 2 |
| 公开章节返回正文不可用占位或跳到登录页 | N06 各请求一次并标记 `BLOCKED`，退出码 2 |
| 汇总收到真实格式的受阻报告，或收不到网络 Job 报告 | 前者保留 `BLOCKED` 并退出 2，后者由 N98 标记 `FAIL` 并退出 1 |

### 离线样本与回归测试

离线测试依赖在 `tests/offline/package-lock.json` 单独锁定。安装依赖及 Chromium headless shell 时需要联网，同时需要系统的 `unzip` 命令和 Chromium 运行库。Linux 缺少浏览器运行库时，可在下方浏览器安装命令加 `--with-deps`。CI 缓存 npm 依赖和由锁文件确定的 Chromium 版本，执行用例时只读取本地资源。

```sh
npm ci --prefix tests/offline --ignore-scripts --no-audit --no-fund
npm exec --prefix tests/offline -- playwright install --only-shell chromium
node scripts/acceptance/alpha.mjs --offline-only
```

`unit.test.mjs` 用 Node.js 原生测试运行器直接测试无需 HTML DOM 的模块。`browser.test.mjs` 用 Playwright 在离线 Chromium 上测试真实 DOM、生产模块和仓库中的当前 Alpha 候选脚本。所有路由使用 `fixtures/` 中的自编书页和章节，以及测试辅助模块内置的小图，浏览器拦截未知 URL 并使该用例失败。OpenCC 使用锁定的本地 1.4.2 UMD 文件，仍经过业务代码的 SRI 校验及页面桥接。`golden/` 固定 TXT 文本和 EPUB 导航、元数据等语义结构，保留 TXT 当前处理的 U+200B。测试读取实际导出的文件，逐项比对篇章和跳转，避免由生成时间等动态字段造成差异。

| 编号 | 覆盖范围 |
| --- | --- |
| O01–O05 | 响应头后的正文超时、单章重试、跨域图片超时取消、计时格式与后台恢复、旧偏好向共享存储迁移 |
| O06–O09 | 简繁及混合原文检测、日文和混淆正文识别、默认引擎与持久字表缓存、OpenCC 双向及惯用语、章节顺序和同名篇章 |
| O10–O14 | TXT BOM 和完整文本、图片占位、EPUB 封面及重复插图、简介和目录、选段跳转、多级导航、章首章末清理、跨粗体与斜体转换 |
| O15–O20 | 标签去重、XML 非法字符过滤、镜像来源和简介、全站覆盖下的原文导出、混淆正文保护、CDN 失败与恢复、缺章占位、选区校验和导出计时 |
| O21–O24 | 设置保存、取消及确认重置、同页重复注入、设置页安装超时后的恢复、可选元数据缺失时的 EPUB 导出 |
| O25 | 中文 Ruby 注音双向转换、保留纯假名与混写日文读音、原文模式及 Ruby/RT/RP 排版 |
| O26 | 简介与正文中缺少有效 RT 的 Ruby 降级，保留文字、样式、换行与有效注音，并通过 EPUBCheck |

新增回归先在适合的测试文件添加一个唯一编号和明确预期，再登记到 `scripts/acceptance/cases.mjs`。HTML 放入 `fixtures/` 并在对应路由登记。比较输出时给 `golden/` 增加小型预期样本，修改已有预期前应核实业务变化。用统一命令复验，所有用例均须通过，跳过或缺少用例结果会阻断验收。

本次在临时检出中去掉 TXT BOM、禁用章首章末清理、解除 EPUB 混淆文本保护和移除重复挂载保护，分别由 O10、O13、O17 和 O22 检出。故障运行退出码为 1。正常候选的 24 项用例在禁止测试进程及子进程创建 IPv4、IPv6 套接字的 Linux 环境中全部通过。故障改动均留在临时检出。

Alpha.4 的 O25 用实际候选脚本导出 EPUB，逐一核对站内默认、OpenCC、OpenCC 加惯用语的简繁双向输出，以及原文输出。样本在同一段落混排中文注音、纯假名注音、含汉字或半角片假名的日文注音，以及显式日文语言标记。用同一用例先验收 Alpha.3，六种转换组合均复现中文注音漏转，原文模式符合预期。修复收窄了注音排除范围，保留 Ruby、RT、RP 和注音里的格式。

O26 使用同一套固定样本导出简介与章节。Alpha.4 在两个 XHTML 文件中复现 `RSC-005`。Alpha.5 将没有有效直接 RT 的整个 Ruby 降级为普通行内内容，保留 RP 中的文字、样式和内部换行。转换仍先使用原始注音及语言结构，含有效 RT 的 Ruby 保持原样。O26 使用固定版本 EPUBCheck 独立校验，并核对降级前后文字、样式及有效注音。

### 真实网站浏览冒烟测试

完成离线测试一节的 Chromium 安装后，在仓库根目录运行 `node scripts/acceptance/alpha.mjs --browsing-only`。浏览器和离线测试公用同一套锁文件及 GitHub Actions 缓存。浏览器为无凭据新会话，有公网出口时直接访问目标网站，有系统代理时沿用代理和 TLS 证书校验。脚本中的 GM 偏好接口用浏览器会话内的站点存储模拟。测试按 `document-start` 注入仓库内实际 Alpha 脚本，统一汇总会把浏览器所测脚本 SHA-256 与构建检查所得 SHA-256 比较。

| 编号 | 检查内容 |
| --- | --- |
| B01–B02 | 固定真实书页与目录、候选脚本早于正文解析启动及样式挂载 |
| B03–B04 | 下载按钮唯一且可点击、下载弹窗打开及关闭 |
| B05–B06 | 书名、作者、目录首尾与默认范围、改选范围后更新预览 |
| B07–B08 | 齿轮与候选版本、进入设置、修改并保留偏好、退出并恢复网页 |
| B09–B10 | 固定公开第五话可见正文和助手挂载、观察期间没有助手来源的未捕获异常或意外文件下载 |

两个 CI 平台的 Online acceptance 使用 `--site-online`，包含目标站的 N01、N03、N06、N07 和既有 22 项在线验收。正常一次通过时只启动一个 Chromium 实例和一个站点会话，以同一份详情页及第五话导航响应完成浏览、下载预检和原文对照。第六话只做一次预检。两次导出本身仍通过真实界面执行。先以原始偏好做 D、Q，关闭下载弹窗后运行 B，最后由 B08 修改并恢复测试偏好。复用站点 HTTP 缓存及已打开的页面，运行中检查偏好和弹窗是否隔离。

默认站点统一为 `https://www.esjzone.one`。ESJ Zone HTTP 探测单次上限 60 秒，浏览器从导航到所需 DOM 就绪也共用 60 秒。详情页等待 `DOMContentLoaded`。HTTP 408、504、连接超时或重置、HTTP 200 但必要 DOM 超时等明确临时故障，允许一次、间隔 5 秒的同站重试。访问限制直接记录 `BLOCKED`。如果仅详情页和第五话可用，浏览可独立验收，下载及在线质量受阻。Alpha 在线浏览器总预算 300 秒，单次导出可等待 60 秒，两次导出共用 130 秒预算并受浏览器总预算约束。GitHub Actions 与 CircleCI 在线命令各有 450 秒上限，涵盖浏览器启动前的 HTTP 探测。

本地 `--browsing-only` 只执行浏览断言，`--download-only` 只执行下载及实际文件质量检查。可用 `ESJ_BROWSER_DIAGNOSTICS` 开启本地截图与排查 JSON。两边 CI 只上传 JSON。

在临时检出中关闭脚本注入后，B02、B03、B09 检出缺失。移除弹窗打开调用后，B04 检出交互失败，依赖弹窗的 B05 和 B06 跳过。还注入了一次脚本来源的未捕获异常，B10 正确标为 `FAIL`。脚本故障均停留在已访问成功的主镜像。删除 O24 后，O99 检出缺失并阻断验收。故障改动未提交。另在临时模拟主站不可用的条件下复测，真实备用镜像通过 N07 与 B01–B10。首次 GitHub Actions 全量验收通过，在线 10 项用时 8.80 秒。随后单独重跑时，主站详情页超时，备用站返回 Cloudflare 403，汇总保留其他三项通过并记录 `BLOCKED`。[首次全量验收](https://github.com/Mr-233333/ESJ-Helper/actions/runs/47734384903/attempts/1) · [独立重跑](https://github.com/Mr-233333/ESJ-Helper/actions/runs/47734384903/attempts/2)

多镜像兼容性、各脚本管理器实机行为和 Apple 图书分页留待后续验收。

### 真实网站下载冒烟测试

安装本节前文的 Playwright 与 Chromium 后，在仓库根目录运行 `node scripts/acceptance/alpha.mjs --download-only`。CI 中这部分由 Online acceptance 执行，与构建、连通性和离线检查并行。测试使用当前 Alpha 候选脚本和浏览器模拟的 GM 偏好接口，统一报告核对实际候选的版本及 SHA-256。

固定下载《雨狐小姐的日常》的第五、六话（`580517.html`、`580652.html`）。以真实书页里的链接身份和顺序定位，然后用下载弹窗的范围预览确认。两章均先在同一浏览器会话内确认公开可读。当前目标站无法提供固定章节时，记录 `BLOCKED`。脚本、界面及产物异常记录为 `FAIL`。

| 编号 | 检查内容 |
| --- | --- |
| D01–D02 | 候选脚本及齿轮版本、固定章节的身份和实际选区 |
| D03–D04 | 通过界面各导出一次。TXT 保留原文，EPUB 用 OpenCC 简体及惯用语 |
| D05–D06 | 两次导出均观察到进度、计时复位和完成，排除缺章及脚本来源的未捕获异常 |
| D07–D08 | Chromium 实际下载到文件，检查文件名、UTF-8 BOM、EPUB 容器和书脊、所选章节数量及次序 |

全程以同一浏览器会话和下载窗口完成，只使用两种组合。报告仅记录镜像、请求结果、转换组合、选区、字节数、耗时及验收结果。真实 TXT 和 EPUB 只保存在临时目录，最后自动删除。Online acceptance 只上传 JSON。质量验收通过 `inspectFiles` 回调在清理之前使用同一对文件。回调接收临时文件路径、选区和候选身份，可读取现有导出，文件路径在回调完成后失效。

本地真实主站完成 8/8 项，耗时 26.01 秒。原文 TXT 为 36,710 字节，OpenCC EPUB 为 53,556 字节，两份均包含第五、六话。该记录来自当时使用的镜像策略。

故障注入使用临时检出和自编离线样本。关闭实际浏览器下载交付时 D03 失败，保留两个章节的声明但移除第二章正文时 D08 失败，移除 UTF-8 BOM 时 D07 失败。另验证了回调可以读取两个文件，回调结束后临时目录已清除。

首次 Actions 在线下载检查在 17.68 秒内记录 `BLOCKED`。主站返回 HTTP 200，但浏览器在时限内未看到预期书页。备用站返回 Cloudflare 403。构建、连通性和 24 项离线回归仍通过。单独重跑两个受阻的在线 Job 后，汇总继续记录 `BLOCKED` 并复用其他三个 Job 的通过结果。下载附件只包含 `alpha-download.json`。[首次全量运行](https://github.com/Mr-233333/ESJ-Helper/actions/runs/47825750131/attempts/1) · [在线 Job 重跑](https://github.com/Mr-233333/ESJ-Helper/actions/runs/47825750131/attempts/2)

后续 Actions 在 `esjzone.one` 实测下载 8/8 项通过，用时 7.82 秒。TXT 为 36,710 字节，EPUB 为 53,556 字节，均包含所选的两章。该轮在线浏览因主站书页请求超时、备用站返回 Cloudflare 403 而受阻，首次汇总为 `BLOCKED`。单独重跑在线浏览后，10 项用时 12.01 秒并全部通过，汇总复用下载报告，核对候选脚本的 SHA-256，最终五个 Job 均通过。[在线下载结果](https://github.com/Mr-233333/ESJ-Helper/actions/runs/47826558485/attempts/1) · [五项统一结果](https://github.com/Mr-233333/ESJ-Helper/actions/runs/47826558485/attempts/2)

### 导出文件质量与 EPUB 合规

文件验收使用 `Offline regression` 和 `Online acceptance`。O11 将既有的合成 EPUB 交给 Q01，在线导出则由 `inspectFiles` 在清理前检查已有的 TXT 与 EPUB。书页与章节的对照从原有导航响应及章节预检取得，仅保存在内存中，质量检查不重新抓取章节或再次导出。

| 编号 | 检查内容 |
| --- | --- |
| Q01 | 既有离线 EPUB 使用官方 EPUBCheck 检验 |
| Q02 | TXT 的 BOM、UTF-8、书名、作者、章节顺序以及全文、段落、换行和插图占位与原文一致 |
| Q03 | 在线书籍 OPF 元数据、Manifest、Spine、Nav、NCX、书内目录、包内资源引用及真实封面来源、解码和嵌入 |
| Q04 | 逐章检查 XHTML 的完整 OpenCC 简体及惯用语转换结果、正文结构、重复资源及插图 |
| Q05 | 实际在线下载的 EPUB 使用官方 EPUBCheck 检验 |

源段落会按照 TXT 本身的换行和图片占位格式投影。EPUB 正文对照采用锁定的 OpenCC 词典，保留已有设计跳过的代码、注音、日韩语与混淆字形章节。XHTML 比对忽略边缘或连续布局空格的序列化差异，并单独检查非空段落、换行、内联格式及分隔线。封面声明和引用须与导出的封面状态一致。报告可区分站点未提供封面和封面下载失败。

Linux x64 本地运行使用项目锁定的 Node.js 和浏览器。先安装合规工具，再运行已有入口。`ESJ_QUALITY_TOOLS` 可指定工具位置，默认使用 `/tmp/esj-quality-tools`。

```sh
node scripts/acceptance/install-quality-tools.mjs
node scripts/acceptance/alpha.mjs --offline-only
node scripts/acceptance/alpha.mjs --download-only
```

固定使用 W3C EPUBCheck 5.4.0 和 Temurin 21.0.13.1+2。CI 与本地安装脚本均验证两个官方压缩包的 SHA-256。CI 只缓存压缩包，每次重新核对 SHA-256 并解包。校验器同时核对退出码和结构化报告，Fatal、Error、Warning 均为 0 才通过。工具缺失、超时、无有效报告或结果自相矛盾归为工具失败。出版物的错误或警告归为出版物失败。统计包含校验器版本、文件 SHA-256、时长、退出码及严重级别数目。仅发布经过筛选的错误代码和内部路径、行列号，原始检测消息、正文和小说文件都不会上传。

本地合成 EPUB 的 Q01 通过，Fatal、Error、Warning 均为 0，首次验证耗时 6.70 秒。

故障注入只改动离线样本的临时副本。移除原有正文时 Q04 的完整性对照失败。移除已被引用的插图时 EPUBCheck 报 `RSC-001`，为 1 项 Error。破坏 XHTML 标签时报告 `RSC-016`，为 1 项 Fatal。缺少 Java 时记录工具失败。

合成 TXT／EPUB 的补充验证中，Q02–Q05 均通过，EPUBCheck 耗时 5.17 秒。这组验证使用真实脚本导出的合成样本。GitHub Actions 的 Q01 同样为 0 Fatal、0 Error、0 Warning，用时 4.76 秒。首轮和受阻 Job 重跑均未拿到线上文件，在线 Q02–Q05 保留 `BLOCKED`，离线与构建已通过。[首次 Actions](https://github.com/Mr-233333/ESJ-Helper/actions/runs/47829946901/attempts/1) · [受阻 Job 重跑](https://github.com/Mr-233333/ESJ-Helper/actions/runs/47829946901/attempts/2)

### 第六阶段实测

候选为 `2.6.0-alpha.3`，仓库候选、干净构建和在线 Chromium 实际注入的 SHA-256 均为 `360bfa94dc1192564533717f893d2c9466a1d1d92aa8ed137de0302e31a36ef0`。

| 触发方式 | Actions 总耗时 | 在线 Job | 在线测试命令 | 结果 |
| --- | ---: | ---: | ---: | --- |
| [dev 推送](https://github.com/Mr-233333/ESJ-Helper/actions/runs/48240307911) | 1 分 53 秒 | 90 秒 | 23.88 秒 | 65 项必测通过，两个非阻断首页返回论坛索引，保留 `BLOCKED` |
| [手动触发](https://github.com/Mr-233333/ESJ-Helper/actions/runs/48240586434) | 1 分 29 秒 | 69 秒 | 31.55 秒 | 两次真实导出的 B/D/Q 以及汇总均通过 |

推送这轮在 `esjzone.one` 一次预检完成书页及两章访问。TXT 为 36,710 字节，EPUB 为 53,556 字节。Q02–Q05 首次在 CI 真站全通过，Q01 和 Q05 使用 EPUBCheck 5.4.0 与 Temurin 21.0.13.1+2，均为零 Fatal、Error、Warning，分别耗时 3.31、3.28 秒。手动触发的 Q05 同样通过，用时 5.02 秒。本地 Chromium 实测也完成 B01–B10、D01–D08 和 Q02–Q05。

拆分时每次验收需要两台在线 Runner、两套浏览器环境安装，以及两次书页和第五话预检。整合后在线 Job 分别为 1 次，npm、Chromium 与工具归档均命中缓存。作为时长参考，第五阶段的浏览和下载 Job 在[受阻基线](https://github.com/Mr-233333/ESJ-Helper/actions/runs/47830783243)合计占用 Runner 118 秒。第四阶段[成功运行与单项重跑](https://github.com/Mr-233333/ESJ-Helper/actions/runs/47826558485/attempts/2)合计 86 秒，未包含在线 Q。第六阶段两次在线 Runner 为 90、69 秒，均完成了 Q；样本的联网条件和覆盖范围不同，耗时差异无法单独归因于整合。

临时故障注入确认，关闭候选注入后 B02、B03、B09 判为 `FAIL`，并留在原镜像。两个镜像返回 Challenge 时各访问一次，在线 22 项为 `BLOCKED`，退出码为 2。模拟超时后在 5.01 秒发起唯一一次重试，混用镜像的响应随后被拒绝。基于实际 CI 报告的临时副本移除在线报告、移除 O24、重复 Q05、修改 Q05 的必测属性及替换候选哈希，均退出 1。故障改动和在线文件均未提交。

### Alpha 最终收尾

无登录游客访问固定书页、第五话和首页均返回 HTTP 200。首页为合法论坛目录，N01 记录 `guest-forum`。两平台此前的 EPUB 结构合规结果只证明了无封面的包可用。本地复现时，原生 `fetch` 受 CORS 拒绝，旧 Playwright 环境缺少两种 GM 请求 API。直接请求实际样书封面返回 455,460 字节 WebP，HTTP 200。

在线验收为固定公开书页补充 GM 回调和 Promise 请求，仅允许从预检获得的受信封面地址发起匿名 GET，限制目标主机、重定向、大小和超时。报告仅含去掉查询参数的 URL、HTTP 状态、MIME、大小和哈希。Q03 验证 EPUB 中实际的 JPEG、OPF 声明、封面页引用与网络原图像素。图片服务受阻记为 `BLOCKED`，取得可解码原图但未嵌入或比对失败记为 `FAIL`。本地样本封面 JPEG 为 661,384 字节，尺寸为 1024×1536，Q05 为零 Fatal、Error、Warning。

### CircleCI 手动运行

GitHub Alpha 的手动入口接受 `online_platform=github` 或 `online_platform=circleci`。例如使用 `gh workflow run alpha-acceptance.yml --ref dev -f online_platform=circleci`。CircleCI 原生 `ESJ-Action` 也保留 `dev` 的 `online_acceptance=true` 手动入口。两个平台使用相同的 Node.js、Chromium、Java、EPUBCheck 和 `--site-online`。

仅 GitHub 的 CircleCI 手动调度步骤读取仓库 Secret `CIRCLECI_TOKEN` 与项目、Pipeline Definition 两个 Variables。它通过官方 v2 API 发起一次 Pipeline，最多等待 15 分钟，按约 8 秒间隔查询。首次触发后 Workflow 尚未登记的 404 会继续查询同一运行，最多容许五次登记轮询；调度按作业 UUID 核对项目、Pipeline 与 Workflow 归属，汇总验证实际 checkout SHA、候选版本和 SHA-256，以及完整的必测清单。签名下载重定向不传递认证头。原始报告和调度记录见 `alpha-circleci-report`，统一结果见 `alpha-acceptance-report`。GitHub 路径不需要该凭据。现有 Token 到期日为 2027-01-09，届时应通过仓库 Secrets 续期。

## Beta 在线导出验收

第一阶段在本地运行同一套 Chromium、GM 请求桥接、格式解析、报告规范和 EPUBCheck 5.4.0，仅访问 `https://www.esjzone.one`。默认安装当前仓库的 Alpha 构建作为基准。选择 `--candidate=beta` 时，改用仓库中实际保存的 Beta 构建，并校验其声明版本。

```sh
node scripts/acceptance/beta-online.mjs
node scripts/acceptance/beta-online.mjs --candidate=beta
```

| 游客预检 | 书籍／章节 ID | 导出检查 |
| --- | --- | --- |
| BG01 | 雨狐小姐的日常 · 1788983302／581193 | BE01 TXT 原文。BE02 EPUB 原文 |
| BG02 | 从零开始创造魔法 · 1795967436／627682 | BE03 TXT 默认引擎转繁。BE04 EPUB OpenCC 加惯用语转繁 |
| BG03 | 〈Infinite Connect〉MMO裡的溫暖屍體 · 1589853571／84462 | BE05 EPUB OpenCC 转简。BE06 EPUB 原文 |

每个样本先用游客访问书页和指定正文，再通过该书自身的下载弹窗选中对应章节。两次导出共用浏览器会话、书页与预检取得的原文。Beta 检查覆盖 TXT 的 UTF-8 BOM、完整文本、作者和书名、段落、换行和图片占位。EPUB 检查 OPF、章序、导航、引用、封面、真实插图、正文、行内换行以及 Ruby/RT/RP 结构与读音。根据实际源页面比较作品标签。图床验证仅使用固定书页和正文声明的图片地址，并比较从浏览器或匿名 GM 请求实际获得的图片。当前 Infinite Connect 的正文样本含 Ruby/RT/RP 和中文注音，实测中未发现含假名的 RT。日文假名和混合读音仍通过 Alpha O25 验证。

预检和导出均保留 `PASS`、`FAIL`、`BLOCKED` 或 `SKIP`。Beta 在线运行总预算 600 秒，单次导出的等待上限同为 60 秒。对应格式会记录现有 Q02 或 Q03–Q05 子结果。Q04 比对原文时仍检查全部正文、换行及有效注音，仅从预期排版结构中剔除需要降级的 Ruby 标记。报告路径可由 `ESJ_ACCEPTANCE_REPORT` 指定，电子书保存在临时目录并于测试结束后清理。报告只记录用例、耗时、状态、公共 URL、计数和哈希。

Alpha.4 基准的三组游客预检和六次文件下载均完成。BE01–BE04 通过，BE05 和 BE06 均保留 `FAIL`，原因是 EPUBCheck 5.4.0 在 Infinite Connect 的简介及正文报告 `RSC-005`。其中正文报告存在不完整的 `ruby`，原网页中确有不带 RT 的 Ruby。两份文件的正文、注音结构和封面比较通过。该 EPUB 格式问题须在业务修复后再验收。

## 发布说明验收

- 正式版以上一正式版为对照。Beta 以上一同系列的公开 Beta 为对照，同系列首个 Beta 以上一正式版为对照。按对应标签之间的实际变更核对每条说明。
- 正式版和 GitHub Pre-release 的正文只列用户可感知的功能变化、修复和兼容性改进。每条用相关的 emoji 开头，例如 📥 导出、🔤 简繁转换、🛠️ 修复。
- 构建基准、Alpha 或 Beta 晋升过程、验收状态和构建校验结果记入开发与验收记录。发布前预览正文，确认只包含带 emoji 的实际变更条目。

### Beta 第二、三阶段

`Beta acceptance` 是独立的手动工作流，选择 `dev`，再选择 `github` 或 `circleci` 作为唯一在线平台。候选默认使用仓库中已验证的 Alpha 构建。`beta` 选项从同一提交在临时目录重建 Beta 单文件，适用于验收待发布产物。临时重建不写入仓库或上传脚本。汇总会比对两次干净构建的 SHA-256、实际注入的文件、候选版本、提交和运行平台。CircleCI 路径另外核对 Pipeline、Workflow 和 Job 身份。

工作流共 82 项核心检查，包括 Alpha 的全部 68 项、BO01–BO05、三个游客预检及 BE01–BE06。构建、公共依赖连通性和离线验收在 GitHub Actions 运行，所选平台依次运行 Alpha 联网验收与 Beta 三本书的六组单章导出。沿用现有单项超时和一次重试。Beta 联网命令外层预算为 1080 秒，CircleCI 调度最长 23 分钟。无自动切换平台。报告保留 FAIL、BLOCKED 和依赖 SKIP，缺失报告、候选不一致和必测未通过均阻断验收。

| 编号 | 合成样本 |
| --- | --- |
| BO01 / BO04 | Chromium / 桌面 WebKit 导出 192 章及 64 张独立 SVG，逐章核对顺序和内容，逐张核对资源内容、引用和请求去重 |
| BO02 / BO05 | 两个引擎分别通过真实设置界面切换并发档位，连续导出两个 EPUB 和一个 TXT，核对章节范围、任务隔离、简繁混排、密集换行、长段落、Ruby 和混淆字体 |
| BO03 | Chromium 合成路由模拟章请求超时后重试、缺少正文及图片 HTTP 503，再次导出验证全部恢复 |

在安装锁定的依赖、Chromium、WebKit 和 EPUBCheck 后，用 `node scripts/acceptance/beta.mjs offline` 跑离线组合。单跑压力测试用 `node --test tests/offline/beta.test.mjs`。所有站点与 CDN 响应都由 Playwright 路由提供，浏览器上下文处于离线模式。压力测试统计导出耗时、字节数、章节与图片的请求数及峰值并发。大样本每 120 毫秒采样一次 Linux Node 与浏览器进程树 RSS，记录导出前基线和峰值，并检测超过 768 MiB 的增长。RSS 包含共享内存的重复计数，适合在同环境比较，不能当作单一进程的独占内存。WebKit 使用 Playwright 桌面 Linux 版本。

联网组合入口为 `node scripts/acceptance/beta.mjs online`。本地如需验收临时 Beta，先安装根目录锁定依赖，通过 `node scripts/acceptance/candidate.mjs` 生成候选目录，在运行上述命令时设置 `ESJ_ACCEPTANCE_CANDIDATE=beta` 和 `ESJ_ACCEPTANCE_CANDIDATE_DIR`。应清理临时候选目录。Beta 工作流只保存本次结构化报告，不上传文本、电子书或截图。
