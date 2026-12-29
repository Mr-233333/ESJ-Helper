# 版本晋升与发布

## 公开版本与安装入口

| 渠道 | 当前入口 |
| --- | --- |
| 正式版 | `2.7.3`，由 [GitHub 最新正式发行](https://github.com/Mr-233333/ESJ-Helper/releases/latest)与 [Sleazy Fork](https://sleazyfork.org/scripts/606727)分发。 |
| Beta | `2.7.3-beta.4`，[GitHub 预发布](https://github.com/Mr-233333/ESJ-Helper/releases/tag/v2.7.3-beta.4) · [安装脚本](https://github.com/Mr-233333/ESJ-Helper/releases/download/v2.7.3-beta.4/ESJ-Helper.beta.user.js)。 |
| Alpha | 内部测试 `2.7.3-alpha.10`，[从 dev 获取 Alpha 候选脚本](https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/dev/ESJ-Helper.alpha.user.js)。 |

更新本表时，以 GitHub 已发布的标签及文件为准。正式版关注 [main 的脚本元数据](https://github.com/Mr-233333/ESJ-Helper/blob/main/src/userscript-header.txt)，开发分支的正式构建声明可能仍来自该分支的基准。脚本内「检查更新」使用 [updates.js](../src/updates.js) 查询 Sleazy Fork 正式版元数据。Beta 由 GitHub 的预发布附件分发。

## 发布准入

[v2.7.1](https://github.com/Mr-233333/ESJ-Helper/releases/tag/v2.7.1) 已正式发布，见[正式验收记录](quality/stable.md#历史证据)和[附件上传记录](https://github.com/Mr-233333/ESJ-Helper/actions/runs/49730936139)。[Beta.1 验收记录](quality/beta.md#历史证据)与[预发布附件上传](https://github.com/Mr-233333/ESJ-Helper/actions/runs/49686680563)保留供对照。

## 一次授权与候选准备

维护者可在实测后授权，也可在开发前明确本轮范围、版本系列、目标渠道及放行条件。一次授权仅适用于一个对应候选。明确要求自动验收后发布时，用下表的中性指令，保留真实人工状态，不能据此记录人工通过。若要求实机验收，仅等待该结果，不重复询问发布授权。Stable 必须独立授权，Beta 授权不包含正式发布或修改 main。

| 指令 | 来源 | 目标 |
| --- | --- | --- |
| Alpha 人工验收通过，晋升 Beta | 已签名、已验收的 Alpha | 同一产品版本的下一 Beta 预发布 |
| 自动验收通过后发布 Beta | 已签名、已验收的 Alpha | 同一产品版本的下一 Beta 预发布 |
| 自动验收通过后发布 Stable | 已签名、完整验收通过的公开 Beta | 同一产品版本的正式发行及 main 快进 |
| Beta 人工验收通过，晋升 Stable | 已签名、完整验收通过的公开 Beta | 同一产品版本的正式发行及 main 快进 |

仅开发指令、历史无关授权、普通推送、测试通过、单独运行验收均不授权发布。受托维护者先核实指令指向的版本和提交，再准备下列内容。范围、版本系列、来源、渠道或关键风险变化以及必测失败时暂停，不能把旧授权移给另一候选。约定范围内正常构建、验收和可恢复故障按原授权续办。

1. 检查[常驻工作流的注册与权限](ci.md#常驻发布入口)。核实 `dev`、已通过的来源提交、Latest、可信 SHA 和上一公开版本。不得改动验收工作流或可信配置来满足发布条件。
2. 准备版本、[更新日志](#更新日志)和本页安装入口。README.md 和 README.zh-TW.md 是长期介绍，开发、验收和晋升仅允许必要的版本号、安装入口、链接与徽章机械更新。功能文案、表格、截图及布局须维护者另行明确要求才能改动。CHANGELOG 使用独立的 `## X.Y.Z-beta.N` 或 `## X.Y.Z` 标题，正文仅含逐行 emoji 项目符号。脚本从该节提取发行说明并绑定摘要。质量徽章只能引用已经通过的记录。
3. **Beta** 在已通过的 Alpha 提交上修改 `scripts/build.mjs` 的 Beta 版本，运行 `npm run build:beta`，提交 `ESJ-Helper.beta.user.js`。保留正式安装脚本、版本徽章和正式渠道。候选的唯一父提交须为对应 Alpha。
4. **Stable** 保留已验收的 Beta 文件，先运行 `node scripts/release.mjs prepare-stable`。它检查 Latest 与 Beta 的公开标签、签名、附件和 Beta 验收，更新 [SP02 与 SP03 基准](../scripts/acceptance/stable-baselines.mjs)。将 `src/userscript-header.txt` 的版本改为该 Beta 对应的正式版。执行 `npm run build`，核对正式脚本、版本徽章、两份 README 的版本链接和缓存参数。
5. 按[开发指南](../DEVELOPMENT.md#github-自动签名)将候选一次签名提交至 `dev`。从该提交运行下列**对应一条**命令。参数由受托维护者根据原指令传入，用户无需另外提供报告、参数或二次确认。

```sh
node scripts/release.mjs 'Alpha 人工验收通过，晋升 Beta'
node scripts/release.mjs 'Beta 人工验收通过，晋升 Stable'
node scripts/release.mjs '自动验收通过后发布 Beta'
node scripts/release.mjs '自动验收通过后发布 Stable'
```

[调度脚本](../scripts/release.mjs)对 Beta 和 Stable 均核对脚本头、运行时、调试协议三处版本值。替换版本后安装脚本须逐字节一致。Stable 签名前将 main 的新历史正常合入 dev（包括每日安装量徽章），核验签名及祖先关系。固定 main 基线和 dev 候选，直至发布完成。普通 CI 同步随候选前进，可信登录分支独立。发布器从固定 main 加载，复核敏感工作流和依赖，候选只作为数据读取。受审发布工具变更需先独立注册。

本地命令加载精确 main 提交中的受审调度器，候选只按固定 SHA 读取。相同来源 SHA 有多条成功记录时默认选最近匹配的成功运行（Alpha 仍限首轮），可用 `ESJ_SOURCE_RUN` 指定有效来源 ID。Stable 准备与调度应使用同一记录。正式验收失败先定位。仅登录验收失败时，维护者在原 Beta 或 Stable 验收运行打开失败的 `Trusted check`，选择 **Re-run job**，或使用运行页面的 **Re-run failed jobs**。同一运行 ID 下复用已通过的构建、离线、游客与汇总。最新登录尝试须通过，汇总报告的尝试次数须匹配实际汇总作业。若原发布运行已因门禁失败结束，等验收通过后在原发布运行选择 **Re-run failed jobs**。已完整验收且尚未创建发布运行时，可给命令追加该验收运行 ID。已有标签只在原发行运行中恢复。尚未包含此重跑支持的旧工作流运行须用更新后的候选重新发起，GitHub 重跑仍使用原运行的提交和工作流版本。

命令以维护者身份从 dev 运行 `beta-acceptance.yml`（`candidate=beta`）或 `stable-acceptance.yml`（`auth_drill=false`）。从调度响应取得精确运行 ID，随授权记录直接提交给 main 的 `release.yml`。提交后返回两条运行链接，标记为「已提交」。只有公开发行和渠道检查均完成后才能报告发布成功。

## 轻量化发布

- `gate` 低频等候指定验收运行的最新尝试。验收报告从该运行的唯一汇总附件取得。核对签名、源与目标版本、分支、工作流摘要、调用者、安装包大小与 SHA-256、必测阶段、可信 AUTH 子运行和完成作业。编号完整性、压力与文件质量由验收汇总检查。Stable 另核准入结论与徽章。维护者的条件授权单独记录在发布事件及 Summary，保留自动验收原有的人工状态字段。演练和无授权验收均无法放行。
- `publish` 是唯一上传入口。写入前核对 [发行令牌](ci.md#常驻发布入口) 属于 `Mr-233333`。新建或复用草稿、公开发行和渠道复核均检查作者。令牌缺失、身份不符或写入失败立即停止，禁止改用机器人发布。Actions 从精确签名提交读取安装脚本和说明，创建或复用匹配草稿。仅当附件缺失时上传。核对名称、状态、大小及摘要，冲突立即停止。Beta 设为 Pre-release 且不更新 Latest。Stable 仅允许 main 从指定父提交非强制快进至同一已签名受验 dev 提交，随后公开并设为 Latest。两类标签都指向受验 dev 候选。
- 同一授权复用原提交、原验收和已核对的草稿或公开记录。若仅第二次调度失败，先核对是否已经创建对应发布运行。确认未创建时，在原命令末尾追加已返回的验收运行 ID，复用同一验收。禁止推测运行编号。
- 失败先读 Summary，核查失败阶段、已执行操作和公开状态。仅对可恢复的问题重跑原发布工作流的失败作业。若验收失败、凭证阻塞、验收附件过期或身份不一致，先查清原因，不能改写报告、覆盖附件或绕开门禁。若 main 已快进而发行仍为草稿，核对其 SHA 后续跑，禁止回退或强推。

## 发布后核对

只读 `channels` 核对公开发行、标签、main 和安装附件。Beta 复核 Latest 不变，以及官网 `/install/beta`、`/releases/beta` 两个 302 目标。Stable 复用 SR01/SR02，复核 Latest、公开安装脚本、版本徽章与 Sleazy Fork 更新元数据。仅渠道缓存滞后时每分钟复核一次，最多六次。公开后渠道异常只重跑该作业。

若验收期间 main 或 dev 前进，停止发布，合并后重新准备并验收精确候选。若 GitHub 明确拒绝已获授权且通过全部门禁的工作流文件快进，核实原运行、基线、签名和草稿后，维护者可用现有授权会话执行相同的非强制快进，再续跑原作业。禁止扩大 PAT 权限或遇普通错误换令牌。发布时核对 main、正式标签和受验 dev SHA 一致。后续每日徽章提交在下次开发前正常合并。

可在对应版本仓库使用以下命令对同一正式验收报告做只读复核。

```sh
node scripts/acceptance/stable-release.mjs post-publish stable-acceptance.json
```

## 正式版徽章

[徽章生成器](../scripts/update-badges.mjs)从正式脚本的 `@version` 读取版本，从 [Sleazy Fork JSON API](https://api.sleazyfork.org/scripts/606727.json)读取 `total_installs`。版本徽章可以单独生成，无需访问网络。

```sh
npm run badges:version
npm run badges:update
npm run badges:update -- --output-dir /tmp/esj-badge-preview
```

徽章模板及锁定数字图集位于 [scripts/badges](../scripts/badges/)。生成器检查尺寸、透明度及数字区外的像素。若安装量数字超出模板容量，保留旧图并报告。现有 [徽章工作流](../.github/workflows/readme-badges.yml)在 `dev` 只预览并生成校验值，在 `main` 则按计划、手动触发或匹配文件变更更新确有像素变化的图片。安装量读取失败时查看对应 Job，正式版本徽章仍可单独更新。

## 更新日志

[CHANGELOG.md](../CHANGELOG.md)和 GitHub 发行说明按实际变化整理。正式版以上一正式版为基准。Beta 以上一同系列的公开 Beta 为基准，同系列首次 Beta 以上一正式版为基准。

发行说明每条用相关 emoji 开头，Alpha 与 Beta 沿用用户可感知的功能、修复和兼容性说明。Stable 先写这些变化，必要时在末尾补一至两条简短技术摘要，保留风险与限制。版本节内不加子标题或空行。构建来源、晋升过程、验收用例及校验值放在可追溯的开发与验收记录中。发布前逐条比对基准与实际改动，避免将技术细节或内部版本流水账写入发行说明。
