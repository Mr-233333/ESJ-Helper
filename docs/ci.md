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

以上命令仅验收，不发布。晋升时由[发布命令](release.md#一次授权与候选准备)调度，不预先手动重复验收。真实站点受阻时先检查原因再定向重跑。可以在原始 GitHub Actions 运行页选择 Re-run job，复用同一次运行中其他已完成的报告。Re-run all jobs 会重验同一提交的全部检查。

### 常驻发布入口

[Conditional release](../.github/workflows/release.yml) 仅接受 `Mr-233333` 对 `main` 的主动调度。首次使用前须另获 main 注册授权。从已审阅提交同步 `.github/workflows/release.yml`、`scripts/release.mjs` 和 `scripts/acceptance/stable-release.mjs`，核对 main 的验收契约和用例清单与 dev 一致。使用有工作流写入权的维护者身份签名注册。仅 dev 有文件时入口不可用。注册后不做真实发布演练。

- 调度端使用维护者的 GitHub CLI 登录，需要读取仓库与验收、创建签名提交和分支、调度 Actions 的权限。源验收仍由维护者发起，继续使用原可信流程。调度凭据不传给工作流。
- 发布端仅检出触发该次运行的 main 提交，不保留检出凭据，不执行候选代码。只读作业使用 `contents: read`、`actions: read`。`publish` 使用 `contents: write` 读取草稿及非强制快进 main。只有 Stable 渠道检查通过后的独立 `cleanup` 作业另有该权限，使用 GITHUB_TOKEN 清理本次精确匹配的晋升分支。仓库规则须允许预期的发版操作，权限受限时停止。保留 `ESJ_AUTH_TRUSTED_SHA`、可信分支、环境和工作流摘要约束，发布端不读取登录 Secret。
- 仅 `publish` 的发布命令注入仓库 Secret `RELEASE_AUTHOR_TOKEN`。建议使用仅限本仓库、具有 Contents 读写权限的细粒度 PAT。仅用它核对 `GET /user`、创建草稿、上传附件和公开发行。其余 Actions 请求沿用 `GITHUB_TOKEN`。PAT 产生的发行和标签事件不会匹配现有工作流，发布只接受手动调度。
- 发布运行串行。`gate` 每分钟核对指定源运行，最多等待约 55 分钟。失败先查看对应的 [Actions 运行](https://github.com/Mr-233333/ESJ-Helper/actions) 和[恢复办法](release.md#轻量化发布)。O96 使用合成报告和模拟 API 检查两种授权表达、拒绝、草稿续跑、防重复发布和临时分支清理。

### 受保护的自动验收

[独立登录态门禁](../.github/workflows/authenticated-gate.yml) 只用源运行的短期 Actions 令牌，唯一写权限为调度所需的 `actions: write`。源运行的游客汇总先完成，随后门禁调度固定 `ci-auth` 并等待结果。Alpha 单列登录状态。Beta 的 `candidate=beta` 和正式 Stable 必须另有可信运行成功记录。没有可信提交或报告时暂停晋升。CircleCI 只处理游客数据。

1. 受信实现仅存放于独立分支的 `auth/` 和 `.github/workflows/authenticated-acceptance.yml`。默认分支只登记无密钥、无执行能力的入口。首次部署前审阅可信代码、离线攻击回归、分支和环境规则。用精确的 `refs/heads/ci-auth` 更新、强推、删除限制且无常规绕过。自动环境 `ESJ-authenticated-auto` 只允许该分支，禁止标签、管理员绕过及其他引用。保持旧手动环境不变。
2. 经审核后将仓库变量 `ESJ_AUTH_TRUSTED_SHA` 固定到可信完整提交。凭据只能从可信设备私密输入环境 Secret，禁止从普通附件、其他工作流、旧 Secret 或日志转存。不使用个人 OAuth 令牌调度。临时 CLI 授权用毕在服务端撤销，保留独立的日常连接。
3. 可信端只受理同仓库、正式源工作流、指定维护者、首轮运行、已签名 dev 提交及通过的构建和游客汇总。按源 SHA 核对工作流文件摘要及候选字节。Stable 演练从正式隔离构建取得摘要，可信端仅允许从相同提交的 Beta 替换脚本头、运行时、调试协议三处版本值，要求散列相符且候选逐字节一致。由 Actions 返回的子运行 ID、执行尝试、受信提交、工作流路径、运行名称和必测完成 Job 共同绑定结论。更改源工作流后须重新审核并固定其摘要。
4. 仅 GET 固定 HTTPS 源和精确路径。单次 30 秒，不重试，唯一允许的跳转为账户首页补斜杠。Alpha 最多 4 次，Beta 最多 10 次，Stable 上限 46 次。预检缓存仅当轮有效。预检和目录读取串行，随后先取章节，再取插图。两阶段各自去重、最多三路并发，按清单顺序汇合。异常时停止派发，等待在途请求结束，按清单顺序报告首个失败项。容器内导出和工作流间仍串行。获取合计最多 300 秒、80 MiB，单个正文 8 MiB、其他 HTML 4 MiB。目录、挑战或权限变化时停止，不自动扩大取样。仅在已选正文明确引用插图时允许额外的匿名 HTTPS GET，精确主机为 `images.novelpia.com`。拒绝跳转、其他主机、凭据和查询参数。去重后最多 36 张，每张最多 12 MiB、30 秒，合计最多 96 MiB、180 秒。未批准的图源停止取样，报告只列校验后的主机名。
5. 只给沙箱传递所选条目的目录层级、正文投影、批准的插图与固定依赖。候选在只读、非特权、无宿主挂载和无外网的临时容器中驱动真实下载窗口。仅容器内读取产物、执行 EPUBCheck。此项是授权响应离线重放，完整登录浏览器会话仍由人工验证。报告仅包含固定状态、身份、计数和耗时，无私有附件。
6. 仅做 Stable 接入演练时以 `auth_drill=true` 调度 Stable 入口。此模式只构建隔离候选，跳过整套正式版验收并明确标为 `stable-drill`，不得作为发行依据。[固定范围](quality/stable.md#独立授权样本)的可读性、次序或资源检查失败时阻断。正式验收沿用默认的 `false`。
7. 仅当 2.7.1-alpha.6 的登录子流程缺失且产品字节完全一致时，可用 `gh workflow run alpha-acceptance.yml --ref dev -f auth_only=true`。先重新核验构建、固定的 2.7.1-alpha.6 摘要和[原游客运行](https://github.com/Mr-233333/ESJ-Helper/actions/runs/49487096640)的首轮签名提交、工作流、五个作业，再调用 AUTH01–03。此模式不产生新的游客结论。普通推送和手动验收默认运行全部原有作业。

### 独立登录态预检

[Authenticated Preflight](../.github/workflows/authenticated-preflight.yml) 单独手动运行。默认分支只注册同名入口，选择 `main` 时任务跳过。允许执行的分支只有 `dev`，仅仓库维护者账号首次调度可运行，不接受输入参数、任意 ref、PR 或自动重跑。普通游客工作流、发布、徽章和 CircleCI 均不使用该凭据。

1. 在 **Settings → Environments → ESJ-authenticated** 限定部署分支为 `dev`，指定维护者为 Required reviewer，关闭管理员绕过。只有一名维护者时允许发起者手动审批。
2. 在可信设备正常登录专用测试账号，确认 `/my` 有退出入口且无登录表单。在隔离的 Playwright 上下文导出普通 storageState。只接受目标站点 Cookie、空 origins 的 JSON。使用环境内的 **Add environment secret** 或 **Update**，把完整 JSON 存入 `ESJ_TEST_STORAGE_STATE`。也可从受控文件经标准输入配置或更新。

   ```sh
   gh secret set ESJ_TEST_STORAGE_STATE --env ESJ-authenticated < /private/esj-test-auth.json
   ```

   文件放在仓库外，限制为本人可读，配置后清理临时副本。禁止把内容放进命令行参数、变量区、聊天、日志或附件。
3. 在 **Actions → Authenticated Preflight → Run workflow** 选 `dev`，或执行 `gh workflow run authenticated-preflight.yml --ref dev`。在 **Review deployments** 核对提交 SHA、工作流和预检代码后才批准。拒绝任何未经审核的提交。需再次验证时重新手动发起。
4. 读取该运行的 **Summary**。缺凭据显示 `SKIP`，凭据不可用或会话过期为 `AUTH_REQUIRED`，挑战或访问限制为 `BLOCKED`，传输或服务暂时异常为 `NETWORK_ERROR`，身份、内容或检查程序异常为 `FAIL`。仅三步均通过才为 `PASS`。非通过状态返回非零退出码，不影响游客验收。会话失效后正常登录更新 Secret，遇访问限制停止检查。

[预检程序](../scripts/acceptance/authenticated.mjs) 通过 Playwright 请求上下文按顺序读取 `/my`、书籍 `1796840387`、章节 `633826`。检查退出入口、登录或挑战提示、目录目标链接、章节地址、声明身份、锁态和实质正文。每次限 30 秒，不自动重试，仅允许会话页规范化到同源 `/my/`。历史 9 个目录条目和 434 段仅供参考。程序启用 HTTPS 证书校验，在无网络的空白 Chromium 页解析返回 HTML。不会运行站点脚本、读取其它章节、提交密码或整书导出。报告仅保留分类、布尔值、计数及耗时。无截图、trace、HAR、凭据缓存或报告附件。

已确认的仅登录样本不加入游客清单。将来按需检查密码章时，已可读的锁章记录为 `PREAUTHORIZED`，不计入密码提交成功。R 章仅按需检查锁定结构。真实密码提交不纳入自动化。合成授权范围、失效时机和成功正文仅用于回归，不能推断站点授权键或有效期。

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
