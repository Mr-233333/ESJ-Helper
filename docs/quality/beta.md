# Beta 验收

Beta 有 **101 项核心检查**。构建与离线共 74 项，另有 BO01–05 和游客 B01–10、D01–08、Q02–05。正式候选另需 AUTH01–06。全轮取 6 个不同章节，导出 1 TXT、4 EPUB。

## 单列的登录验收

AUTH01–03 一次检查账户、目录和首章，复用同轮合法响应。AUTH04 验看得见的盲眼圣女 1796840387 的 633826、633997，核对重复数字目录、三级分组、正文 h2 与本地跳转。AUTH05 验恶党 1747656708 的 527872 原文与压缩字体。AUTH06 验回归者 1711139277 的 268402 及三张插图。三份原文 EPUB 都在无网络容器内导出和校验。仅核对局部目录，全书外链策略由离线回归承担。隔离重放不能证明实机登录会话。

BO05 另在 WebKit 执行与 O32 相同的下载设置动画子场景。Linux 引擎仅供自动验收。

## 候选产物

Beta CI 只手动触发，`candidate=alpha` 是默认基准。发布验收选择 `candidate=beta`，各 Job 直接使用提交中的 Beta 文件，与两轮独立构建及 A42 核对。汇总核对可复现构建所得的 SHA-256、实际注入文件、版本、提交、候选类型及所选平台。运行入口及参数见 [CI 指南](../ci.md#运行方式)，发布前另核对随发行上传的产物，见[发布流程](../release.md)。

在已按 [CI 指南](../ci.md#本地环境)准备环境的仓库根目录运行：

```sh
node scripts/acceptance/beta.mjs offline
node scripts/acceptance/beta.mjs online
```

`offline` 先跑 Alpha 离线回归，再跑 Beta 离线扩展。`online` 复用一次游客会话及通过身份验证的响应。单跑在线样本可用 `node scripts/acceptance/beta-online.mjs`，单跑压力测试可用 `node --test tests/offline/beta.test.mjs`。这些命令默认使用 Alpha 候选。

本地使用临时 Beta 产物时，在根目录先运行 `npm ci`，再用以下命令选择候选。目录由构建命令创建，测试完清理。把最后一个入口改为 `beta.mjs online` 可用同一份产物跑在线组合。

```sh
candidate_dir="$(node scripts/acceptance/candidate.mjs)"
ESJ_ACCEPTANCE_CANDIDATE=beta ESJ_ACCEPTANCE_CANDIDATE_DIR="$candidate_dir" \
  node scripts/acceptance/beta.mjs offline
```

只想在线验证仓库当前保存的 Beta 文件，可用 `node scripts/acceptance/beta-online.mjs --candidate=beta`，前提是其版本与当前构建声明一致。正式的候选身份核对使用完整工作流。

## 离线压力与浏览器

| 编号 | 场景 |
| --- | --- |
| BO01／BO04 | Chromium／Linux WebKit 各导出 192 章合成 EPUB，核对顺序、正文、64 张独立 SVG 的资源内容、引用及请求去重。 |
| BO02／BO05 | 两个引擎都通过真实设置界面切换并发档位，连续导出两个 EPUB 和一个 TXT。核对章节范围、状态隔离、混淆字体、混排、密集换行、长段落和 Ruby 注音。 |
| BO03 | Chromium 模拟章节超时后重试、缺失正文及图片返回 HTTP 503，核对下一次导出恢复。 |

[压力测试](../../tests/offline/beta.test.mjs)使用离线浏览器上下文和合成站点响应。并发按导出期间的章节与图片请求分别计数，排除之前的语言抽样。验证章节档位 2、4、6 与图片档位 1、3、4。大样本每 120 毫秒采样 Linux 上 Node.js 与浏览器进程树 RSS，并对峰值相对基线增长超过 768 MiB 的情况报错。采样包含共享内存的重复计数，比较时使用相同环境、浏览器和样本。BO 用例输出的 EPUB 都须通过 EPUBCheck。

Playwright 的 Linux Chromium/WebKit 覆盖浏览器引擎。Safari Userscripts、移动端授权和文件保存以真机结果为准，见 [维护者确认与覆盖范围](stable.md#维护者确认与发布后核对)。

## 多样本在线导出

## 样本与下载

自动验收的 ESJ Zone 样本来自 `https://www.esjzone.one`，使用无登录的浏览器会话。访客书页为《雨狐小姐的日常》（`1788983302`），固定公开的第五、六话分别为 `580517`、`580652`，以链接身份定位并核对实际选区。另一个镜像保留在离线与脚本元数据覆盖中。联网操作遵守[请求与重试限制](../ci.md#在线请求预算)。

| 编号 | 验收内容 |
| --- | --- |
| B01–B10 | 提前注入、书页与目录、下载入口唯一、弹窗和范围预览、齿轮版本、设置保存及退出、章节正文可见、无助手来源的运行异常或意外文件下载。 |
| D01–D08 | 对固定两章各导出一次原文 TXT 和 OpenCC 简体加惯用语 EPUB。检查候选、选区、进度与计时、实际下载、文件名、章节数量和顺序。 |

联合运行复用 Chromium 会话、书页和导航响应，第六话在导出前额外预检。D、Q 用初始偏好完成，弹窗关闭后再运行 B，避免设置操作影响下载用例。若只有书页和第五话可读，已有浏览检查仍可执行，依赖第六话的下载及文件质量记录受阻。真实文件只在临时目录存在，在清理前由 `inspectFiles` 回调直接检查，回调结束后不再使用该路径。

## 文件质量

| 编号 | 验收内容 |
| --- | --- |
| Q02 | 对照原文 TXT 的 UTF-8 BOM、书名、作者、完整正文、章序、段落、换行和图片占位。 |
| Q03 | 核对 EPUB 的 OPF 元数据、书脊、Nav、NCX、包内引用、独立富文本目录的分组路径、章名、跳转及真实封面。 |
| Q04 | 用锁定的 OpenCC 词典对照正文转换、XHTML 布局、插图及去重，保留代码、标记的日韩语与混淆正文等受保护内容。 |
| Q05 | 使用 EPUBCheck 校验真正在线导出的 EPUB。 |

对照直接使用预检的书页与章节数据，不加抓正文或重新导出。Q02 独立复制原始正文，标记块边界、换行和每处图片，对照段落内外的完整文本。Beta、Stable 复用该检查。EPUB 忽略序列化造成的边缘或连续布局空格差异，同时核对段落、换行、内联格式和分隔线。封面验证区分站点无封面与下载失败。图床受阻记录 `BLOCKED`，取得可用图片后嵌入或图像比对不符记录 `FAIL`。

EPUBCheck 的 Fatal、Error、Warning 均须为零。工具版本、安装和排查见 [CI 指南](../ci.md)。脚本管理器注入、移动端文件保存及 Apple 图书等阅读器的行为以实际核对的设备和环境为准。



## 历史证据

[2.7.3-beta.2 原规则验收](https://github.com/Mr-233333/ESJ-Helper/actions/runs/51916785164) · [隔离重放](https://github.com/Mr-233333/ESJ-Helper/actions/runs/51917422182) · [预发布与渠道核对](https://github.com/Mr-233333/ESJ-Helper/actions/runs/51916787346)

[2.7.2-beta.1 预发布](https://github.com/Mr-233333/ESJ-Helper/releases/tag/v2.7.2-beta.1) · [完整验收](https://github.com/Mr-233333/ESJ-Helper/actions/runs/50696316707) · [发布与渠道核对](https://github.com/Mr-233333/ESJ-Helper/actions/runs/50696318592)

[2.7.1-beta.1 预发布](https://github.com/Mr-233333/ESJ-Helper/releases/tag/v2.7.1-beta.1) · [完整验收](https://github.com/Mr-233333/ESJ-Helper/actions/runs/49542477453) · [登录验收](https://github.com/Mr-233333/ESJ-Helper/actions/runs/49543343331)
