# Beta 验收

Beta 有 **116 项核心检查**，包括 [Alpha](alpha.md) 的 102 项（含 O58–O59 的合成回归）、5 项离线扩展、3 项游客预检和 6 项在线导出。每个在线样本还有 1 项界面辅助检查，合计 3 项必测，单独记录。N01 沿用 Alpha 的非阻断标志。用例编号分别来自[离线清单](../../scripts/acceptance/beta-offline-cases.mjs)和[在线清单](../../scripts/acceptance/beta-online-cases.mjs)。

## 2.7.1-beta.1 发布记录

- Alpha.6 复用[核心检查 102/102](https://github.com/Mr-233333/ESJ-Helper/actions/runs/49487096640)与[登录补验](https://github.com/Mr-233333/ESJ-Helper/actions/runs/49540997791)（[AUTH01–03](https://github.com/Mr-233333/ESJ-Helper/actions/runs/49541124851)）。[首次 Beta](https://github.com/Mr-233333/ESJ-Helper/actions/runs/49541446108)超出继承离线组的进程时限，仅将该组总时限从 120 秒调至 300 秒，保留单项门槛。
- [完整 Beta](https://github.com/Mr-233333/ESJ-Helper/actions/runs/49542477453)核心检查 116/116，界面 3/3，游客 4 份 EPUBCheck 均为零 Fatal、Error、Warning。[登录验收](https://github.com/Mr-233333/ESJ-Helper/actions/runs/49543343331)通过 AUTH01–08，覆盖 6 章、5 份 EPUB。
- [预发布附件](https://github.com/Mr-233333/ESJ-Helper/releases/tag/v2.7.1-beta.1)对应签名提交 `1366bc003b258817e009046ae4ad6a2853d601a8`。公开下载 252,747 字节，SHA-256 为 `8f2b1e6180a9907c9d322a7689c7c42b0db12d1cba701b775e07d1088e480144`，与完整验收一致。

## 单列的登录验收

继承 AUTH01–03，复用同次授权响应。以下五份 EPUB 须逐份通过完整正文、标题与章序、目录层级、字体绑定与回退、原始码位、资源引用和 EPUBCheck。选区由固定 ID 与原目录核对后投影，禁止扩大范围。未通过前不发布。

| 编号 | 固定选区 | 设置 |
| --- | --- | --- |
| AUTH04 | 1796840387 的 633826、633997，连续跨「序章」「贫民窟的天使」 | 原文，压缩 |
| AUTH05 | 1747656708 的 527872 | 原文，压缩 |
| AUTH06 | 同书 629210 | 原文，原字体逐字节核对 |
| AUTH07 | 同书 629935 | OpenCC 转简与惯用语，压缩，正文不转换 |
| AUTH08 | 同书 340055 | OpenCC 转简与惯用语，普通章对照 |

AUTH04 按源目录核对「第一卷」内 `p.non` 的「1.序章」「2.贫民窟的天使」。保留小节标签，不把它们改写成嵌套卷。独立比较实际 `details` 层级和章节顺序与 Nav、NCX、书内目录的一致性。

BO05 另在 WebKit 执行与 O32 相同的下载设置动画子场景。Linux 引擎仅供自动验收。

## 候选产物

Beta CI 只手动触发，`candidate=alpha` 是默认基准。发布验收选择 `candidate=beta`，各相关 Job 会从同一提交临时重建 Beta 单文件。汇总核对可复现构建所得的 SHA-256、实际注入文件、版本、提交、候选类型及所选平台。运行入口及参数见 [CI 指南](../ci.md#运行方式)，发布前另核对随发行上传的产物，见[发布流程](../release.md)。

在已按 [CI 指南](../ci.md#本地环境)准备环境的仓库根目录运行：

```sh
node scripts/acceptance/beta.mjs offline
node scripts/acceptance/beta.mjs online
```

`offline` 先跑 Alpha 离线回归，再跑 Beta 离线扩展。`online` 先跑 Alpha 的在线验收，再跑多样本组合。单跑在线样本可用 `node scripts/acceptance/beta-online.mjs`，单跑压力测试可用 `node --test tests/offline/beta.test.mjs`。这些命令默认使用 Alpha 候选。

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

只使用 `www.esjzone.one` 的公开章节。每组先核对书页和章节正文，再核对候选挂载、齿轮版本与目录，使用各自下载界面选同一章导出两种组合。组内复用浏览器会话和已预检的原文。完整 Beta 联网仅增加下列六次单章导出，延用 [CI 的请求预算](../ci.md#在线请求预算)。

| 游客预检 | 书籍与章节 ID | 导出检查 |
| --- | --- | --- |
| BG01 | 雨狐小姐的日常 · `1788983302`／`581193` | BE01 TXT 原文，BE02 EPUB 原文 |
| BG02 | 从零开始创造魔法 · `1795967436`／`627682` | BE03 TXT 默认引擎转繁，BE04 EPUB OpenCC 转繁加惯用语 |
| BG03 | 〈Infinite Connect〉MMO裡的溫暖屍體 · `1589853571`／`84462` | BE05 EPUB OpenCC 转简，BE06 EPUB 原文 |

原文 EPUB 导出前须等待所选章节的简繁检测结束。该步骤可能依次读取站内字表和章节样本，等待上限为两次请求的超时之和加 1 秒（当前共 27 秒）。检测完成后立即继续，超时仍判为失败。仅在检测结果为未知或混合时按界面语言核对目录。

按 [Alpha 文件质量](alpha.md#文件质量)验收 TXT 与 EPUB，增加真实插图来源、章节标题、换行和有意义的 Ruby／RT／RP 结构检查。Beta 的原文对照会剔除应降级的无效 Ruby 标记，同时核对其文字和换行。日文假名与混写保护也在离线 O25 验证。每份 EPUB 均须通过 EPUBCheck，保持零 Fatal、零 Error、零 Warning。

既有实测可查阅 [Beta.2 发布验收](https://github.com/Mr-233333/ESJ-Helper/actions/runs/48510429359)，该候选的核心项和六组真实导出均通过。另一条平台路径可追溯到 [CircleCI 调度汇总](https://github.com/Mr-233333/ESJ-Helper/actions/runs/48508051884)，对应当时从同一提交重建的 Beta.1 候选。
