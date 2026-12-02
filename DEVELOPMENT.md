# ESJ Helper 开发与验收

2.4.0 的模块化迁移以正式标签 `v2.3.2`（`00e5259`）为基准。使用 Node.js 18 或更高版本，在仓库根目录运行以下命令。

```sh
npm ci
npm run build
npm run build:alpha
```

`src/` 是 JavaScript 源码。普通构建生成根目录的 `ESJ-Helper.user.js`，版本来自 `src/userscript-header.txt`。`dev` 的测试构建使用 Alpha，当前验收版本为 `2.4.3-alpha.6`，生成 `ESJ-Helper.alpha.user.js`。公开 Pre-release 使用 Beta，通过 `npm run build:beta` 生成 `ESJ-Helper.beta.user.js`。各自的元数据和齿轮面板使用同一版本值。修改源码后重新构建普通与 Alpha 产物。构建只写本地文件，同时校验独立脚本语法和 Safari Userscripts 4.x 的解构参数注入方式。严格模式指令须放在脚本自己的函数体内。

## 代码入口

- `src/main.js` 先挂载齿轮和设置页，再在具有书籍操作栏的详情页挂载下载弹窗并预加载 OpenCC。
- `src/site/` 管理站点语言、原始目录、选区、章节请求和有序并发。`src/platform/` 提供带超时的请求、脚本管理器跨域图片请求和文件下载。
- `src/conversion/` 管理默认引擎、OpenCC 和简繁检测。诊断、预览和导出共用 OpenCC 加载状态。页面桥接函数会被序列化并在网页中执行，其函数体须自包含。
- `src/export/` 接收选区、书籍信息、转换函数和进度回调。`epub/` 中的插图编号和 ZIP 实例属于单次导出。篇章对象由同组章节共享，NCX 依赖对象身份识别同名但不同的篇章。
- `src/ui/` 管理齿轮、弹窗、文案和异步预览。公共版本检查和缓存位于 `src/updates.js`。

## 安装与手动对照

在测试环境中打开 Alpha 安装链接。2.5.0 起使用 GitHub 仓库地址作为命名空间。安装前核对候选脚本的名称和命名空间，管理器可能把旧标识和新标识识别为两份脚本。每次只启用一个版本。Safari Userscripts 4.x 按文件名保存脚本偏好，换版本时覆盖同名文件可以延续偏好。切回基准时重新安装标签中的脚本。[安装当前 dev Alpha](https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/dev/ESJ-Helper.alpha.user.js) · [安装基准 2.3.2](https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/v2.3.2/ESJ-Helper.user.js)

在桌面 Tampermonkey、Android Via 和 iPadOS Safari Userscripts 上，用同一本书、同一选区分别检查基准与候选版本。记录设备、管理器版本、镜像、预期与实际结果。

| 场景 | 核对结果 |
| --- | --- |
| 两个镜像的普通页、详情页 | 普通页有原生齿轮，详情页书籍操作栏有下载按钮。用 `esjzone.one` 无 `www` 的详情页额外验证下载按钮和章节请求。核对齿轮版本、诊断、检查更新和红点。用新会话在齿轮中依次选「简」「繁」「原」，每次进入同一镜像的另一页，核对选中项和实际文字。 |
| 设置页 | 核对「站方公告」的字号和行高与其他菜单项一致。登录后有「建立新小说」时，设置入口仍是侧栏最后一项。从侧栏、下载弹窗的「更多设置」及页脚版本号打开 ESJ Helper 设置。核对顶栏、搜索、简繁标题及浏览器前进后退。从侧栏页面打开设置后，再点该页面的菜单项，核对侧栏收起并原地恢复内容。点另一个菜单项时核对网站的原生跳转。 |
| iPad 和窄窗口顶栏 | 横竖屏切换，分别核对只有 Discord 和同时出现 QQ、Discord、「建立新小说」的布局。空间不足时通过原生侧栏进入设置，顶栏按钮可以正常点击。拉宽后恢复横向菜单。 |
| 导出偏好 | 切换默认、覆盖和自动检测，重新打开设置页和下载窗口核对保存结果。自动检测只在选区原文明显与站点简繁界面不同时应用偏好，核对切换范围、立即提交以及手动改写转换选项。检查在线阅读和网络性能控件为禁用状态，检查更新可手动执行。 |
| 共享偏好 | 先在存有旧偏好的镜像打开设置页或下载窗口，再切镜像检查偏好已继承。已有共享值时另一个镜像的旧值不会覆盖它。点页面左下角的「恢复默认设置」，核对弹窗提示作用范围。取消后偏好保持原值，确认后在其他镜像重新打开设置页核对默认值。脚本管理器未提供存储接口时使用当前站点存储。 |
| 弹窗和选区 | 核对窄屏、焦点、触控、关闭、范围校验、忙碌期间重复提交和导出后恢复。切换范围或重新打开，旧预览不会覆盖当前输入。 |
| 章节与转换 | 核对登录态、原始标题、首中末抽样、单章和整本附录。分别选择原文、站内、OpenCC 双向和惯用语开关，检查书名草稿、章名、正文及作者。 |
| CDN 不可用及恢复 | 阻断 OpenCC 后刷新详情页，原文和默认引擎仍可导出；选 OpenCC 时提示失败。恢复连接后在同一页面重试。 |
| TXT | 检查 UTF-8 BOM、文件名、所选章节顺序、换行、图片占位和单章抓取失败提示。 |
| EPUB | 用阅读器打开，分别从阅读器目录和书内目录跳到首章、中间篇章和末章。核对封面、多级目录跳转、选段起点、同名篇章、跨粗体或斜体的词组、插图与缺图占位。检查跨域图片和超大图缩放。 |

### 在线游客验收

每次发布前，用未登录 ESJ Zone 的浏览器安装候选脚本，打开 [《雨狐小姐的日常》](https://esjzone.one/detail/1788983302.html)。确认齿轮里的版本与候选版本一致，详情页出现下载按钮。

1. 填写第 5–7 项。核对选区从「第三話：轉生女兒身？」到「第五話：情債2」。如果网站调整目录编号，按章名重新定位这三章。
2. 先选「不转换」，再选「简体中文」及 OpenCC。两种设置各导出 TXT 和 EPUB，核对三章正文齐全、顺序一致，且没有章节下载失败的占位。TXT 保持 UTF-8 BOM。
3. 打开两份 EPUB，从阅读器侧栏跳到书内目录页。原文版的入口和页标题都是「目錄」，第四、第五话列在「《情債》」下。OpenCC 简体版使用「目录」，篇名和正文也为简体。核对两份 EPUB 都能跳到所选范围的首章和末章，并分别运行下方的 EPUBCheck。
4. 关闭「嵌入目录页」后重复两种 EPUB 导出。核对阅读顺序和侧栏少了书内目录页，篇章与章节仍可跳转。对两份文件分别运行 EPUBCheck。
5. 核对「嵌入简介页」默认开启，简介位于封面后、目录或正文前。比较原文和 OpenCC 简体简介的段落、换行、字号与颜色。关闭简介页后，包内和侧栏都应移除简介，目录页开关独立生效。对两种设置分别运行 EPUBCheck。

云端 Chromium 使用这本书复测真实页面和章节下载。云端测试可用仅允许访问样本封面地址的跨域请求适配器，核对实际封面是否写入 EPUB。Tampermonkey、Via、Safari Userscripts 的实际注入与保存，以及跨域封面、插图和苹果图书的阅读表现，继续在相应的设备和阅读器上检查。需要登录的章节另用登录会话验收。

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

正式发布时，先更新 `src/userscript-header.txt`，再运行 `npm run build`。此命令同时生成 `ESJ-Helper.user.js` 和 `assets/badges/version.png`，版本徽章生成无需访问 Sleazy Fork。把脚本、版本徽章、两份 README 的版本说明与缓存参数、更新日志一并纳入发布提交。完成上述验收后再打正式标签和发布。Beta 构建使用 `npm run build:beta`。
