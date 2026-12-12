# CI 与本地验收

## 运行方式

| 工作流 | 触发方式 | 实际候选 |
| --- | --- | --- |
| [Alpha acceptance](../.github/workflows/alpha-acceptance.yml) | `dev` 推送自动运行，手动触发也可选在线平台。同一分支的新运行取消旧运行。 | 仓库中的 Alpha 文件。 |
| [Stable acceptance](../.github/workflows/stable-acceptance.yml) | 只在 `dev` 手动触发。 | 从当前源码临时构建的正式候选。 |
| [Beta acceptance](../.github/workflows/beta-acceptance.yml) | 只在 `dev` 手动触发。同分支并发由工作流排队。 | 默认 Alpha，对待发布构建选择 `candidate=beta`。 |

构建、外部依赖连通性及离线回归在 GitHub Actions。站点探测、浏览、下载和在线文件质量只在选定平台运行。`online_platform=github` 是默认值，也可选 `circleci`。Beta 和 Stable 按顺序在所选平台执行继承的联网检查。Stable 的扩展用例复用 Beta 的访客会话。

```sh
gh workflow run alpha-acceptance.yml --ref dev -f online_platform=github
gh workflow run beta-acceptance.yml --ref dev -f online_platform=github -f candidate=beta
gh workflow run stable-acceptance.yml --ref dev -f online_platform=github
```

按所需层级运行其中一条。真实站点受阻时先检查原因再定向重跑。可以在原始 GitHub Actions 运行页选择 Re-run job，复用同一次运行中其他已完成的报告。Re-run all jobs 会重验同一提交的全部检查。

### CircleCI 调度

手动触发时把 `online_platform` 设为 `circleci`。GitHub 调度使用 `CIRCLECI_TOKEN`、`CIRCLECI_PROJECT_SLUG` 和 `CIRCLECI_PIPELINE_ID` 发起一次调用，默认每 8 秒查询一次。`404` 在 Workflow 尚未登记时最多容许五次，继续等待同一 Pipeline。调度器仍逐项校验远端项目、Pipeline、Workflow、Job 与 checkout 提交。报告使用 Pipeline ID、Workflow ID 和 Job 编号计算的 SHA-256 指纹绑定远端运行，汇总继续比对同一指纹。下载报告经 HTTPS 可信重定向，认证头限于初始受信地址。

在 [CircleCI 配置](../.circleci/config.yml)中，`online_acceptance=true` 对应 Alpha，`beta_acceptance=alpha` 或 `beta` 对应不同候选的 Beta，`stable_acceptance=true` 对应 Stable。保持单选，直接调度的 CircleCI Job 只产出在线部分。完整结论以 GitHub 汇总为准。超时或取消时调度器会尝试停止已登记且仍在运行的远端 Workflow。遇到鉴权问题，请在仓库界面核对 Secret 和 Variables 的配置与权限。

### 公开 CI 隐私

- README、维护文档及公开证据链接到 GitHub Actions 汇总。CircleCI 的工作区链接、组织和项目标识、原始运行 ID 与签名下载链接留在内部调度，不写入公开日志、报告或附件。公开诊断只记录所需的状态、耗时、运行指纹和失败原因。
- GitHub 调度优先从同名 Secrets 读取 `CIRCLECI_PROJECT_SLUG` 和 `CIRCLECI_PIPELINE_ID`，`CIRCLECI_TOKEN` 也来自 Secrets。既有 Variables 兼容读取可维持已配置的项目。GitHub 在调度脚本启动前可能展示 Variables 环境行，仓库管理员应将这两项值转入同名 Secrets，让 Runner 从首条日志自动掩码。
- 排查须在有权限的项目查看详细远端记录。引用历史验收时使用公开汇总链接，避免转录日志里的内部标识。

## 本地环境

构建与验收使用 [锁定的 Node.js](../.node-version) 和随附的 npm，构建依赖来自根目录锁文件，浏览器与 OpenCC 测试依赖来自[离线测试锁文件](../tests/offline/package-lock.json)。GitHub Actions 使用 Ubuntu 24.04。CircleCI 使用 Node Docker 镜像及 medium Linux 执行环境。完整本地验收宜在 Linux x64 或 WSL 中运行，需 Git、`unzip`、`tar`、`ps` 和对应浏览器运行库。

```sh
npm ci
npm ci --prefix tests/offline --ignore-scripts --no-audit --no-fund
node scripts/acceptance/test-data.mjs
npm exec --prefix tests/offline -- playwright install --only-shell chromium
node scripts/acceptance/install-quality-tools.mjs
```

离线 Job 在依赖安装阶段运行 [test-data.mjs](../scripts/acceptance/test-data.mjs)，按 SHA-256 复核并按需准备两个上游对象。默认目录为 `~/.cache/esj-data`，也支持 `$XDG_CACHE_HOME/esj-data`。Actions 缓存键包含资源清单摘要。缺失或损坏时先重跑准备命令，准备失败不能宣告离线通过。实际测试拦截外部请求，无需访问 CDN。该缓存只保存公开二进制数据。

需要 Beta 离线检查时再安装 WebKit：

```sh
npm exec --prefix tests/offline -- playwright install webkit
```

若缺少浏览器运行库，可在对应安装命令中加 `--with-deps` 按发行版安装。下载依赖需要网络。离线用例运行时仅使用合成路由和本地数据。联网验收使用不带账号的会话，沿用配置好的系统代理及 TLS 证书验证。

EPUBCheck 与 Java 版本由 [quality-tools.mjs](../scripts/acceptance/quality-tools.mjs)固定，当前为 W3C EPUBCheck 5.4.0 与 Temurin 21.0.13.1+2。安装脚本校验两个下载归档的 SHA-256 再解包。可用 `ESJ_QUALITY_TOOLS` 指定目录，默认 Linux CI 路径为 `/tmp/esj-quality-tools`。单独人工核对时，可用对应版本的 `java -jar /path/to/epubcheck.jar /path/to/export.epub`。

GitHub 缓存按根目录或测试锁文件区分 npm 依赖，浏览器缓存区分平台、架构及是否安装 WebKit。CircleCI 用锁文件缓存 npm 和 Chromium。两个平台只缓存 Java 与 EPUBCheck 的归档，每次仍会校验并安装。GitHub 的 [验收环境配置](../.github/actions/setup-acceptance-browser/action.yml)会为 Beta 或 Stable 候选另用根目录依赖在临时路径构建。诊断和候选文件不依赖缓存结果。

## 在线请求预算

只对固定公开样本进行必要的联网操作，样本见 [Alpha](quality/alpha.md#样本与下载)、[Beta](quality/beta.md#多样本在线导出)和 [Stable](quality/stable.md#发布前检查)。浏览器预检在明确的临时超时、必要 DOM 未就绪或连接重置时只等 5 秒重试一次。HTTP 探测只对超时或 HTTP 408、504 做一次同样的重试。登录墙、验证码或访问限制保留为 `BLOCKED`，不改用其他镜像、带凭据的会话或额外请求来绕过限制。

| 范围 | 当前上限 |
| --- | --- |
| HTTP 探测 | ESJ Zone 单次请求 60 秒，OpenCC CDN 与 Sleazy Fork 单次请求 15 秒。 |
| 浏览器预检 | 从页面导航到必要 DOM 共用 60 秒。 |
| 导出 | 单次最多 60 秒。Alpha 的两次导出步骤共用 130 秒并受浏览器总预算约束。 |
| Alpha 在线 | 浏览器总预算 300 秒，CI 命令上限 450 秒。 |
| Beta 在线 | 多样本部分内部预算 600 秒。联合 Alpha 联网与 Beta 多样本的 CI 命令上限 1080 秒。 |
| Stable 在线 | Beta 多样本及 Stable 新增样本的联合内部预算 840 秒，含 Alpha 在内的 CI 命令上限 1320 秒。 |
| GitHub 在线 Job | Alpha 12 分钟，Beta 24 分钟，Stable 26 分钟，包含环境准备。 |
| CircleCI 在线 | 与 GitHub 使用同一在线命令限时。无输出上限分别为 8、11、11 分钟。 |
| GitHub 对 CircleCI 调度 | Alpha 最多等待 15 分钟，Beta 最多等待 23 分钟，Stable 最多等待 27 分钟。调度 Job 总上限分别为 17、25、29 分钟。 |

在线图片桥接复用预检得到的公开资源地址，限制 HTTPS、来源页面、请求方法、凭据、重定向、单个响应大小和超时。本站未提供资源和外部图床受阻应分开记录。实际拿到的数据用于检查封面和插图。

## 报告与故障排查

1. **先看统一结果。** 在 GitHub 查看 Unified acceptance result 及 `alpha-acceptance-report`、`beta-acceptance-report` 或 `stable-acceptance-report`。核对[状态规则](quality/README.md#状态与判定)和候选版本、分支、提交、角色、SHA-256。汇总验证各部分报告的模式、平台、结论、预期用例和必测标志。Beta 与 Stable 另核对扩展用例和 EPUBCheck 结果。Stable 还记录徽章身份以及延期到公开发行后的检查。CircleCI 另核对远端运行身份。
2. **定位到出错的 Job。** 构建失败先看锁定环境及产物写入范围。A41 核对仓库的 Alpha 文件，A42 核对实际隔离候选及正式版徽章。离线失败按 O 或 BO 编号复现。线上受阻查看 `alpha-online-report`、`beta-online-report`、`stable-online-report` 或相应的 `*-circleci-report`，核对预检阶段、HTTP 状态、最终地址、镜像及失败理由。特定 Job 重跑后，汇总会校对保留报告的身份及尝试编号。
3. **区分文件与工具错误。** EPUBCheck 有错误、警告或不一致报告均阻断。缺少 Java、工具超时或无结构化输出时处理环境。出版物不合规时按内部路径、行列与错误号定位，修正并重新用候选导出。校验同时检查进程退出码与结构化计数。
4. **本地补充证据。** `ESJ_ACCEPTANCE_REPORT` 可指定本地 JSON 路径。Alpha 另可用 `ESJ_BROWSER_DIAGNOSTICS` 在本地写截图和诊断 JSON，排查后按公开信息规则处理。CI 的 GitHub 报告附件工作流保留 14 天，真实 TXT、EPUB 和截图均不上载。历史通过证据优先引用既有 CI 运行或提交。
