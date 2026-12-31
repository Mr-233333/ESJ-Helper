# ESJ Helper 开发指南

ESJ Helper 是面向 ESJ Zone 的用户脚本。源码采用 JavaScript ES Modules，使用 esbuild 构建为浏览器可安装的单文件脚本。仓库维护约定见 [AGENTS.md](AGENTS.md)。

## 提交身份

维护者提交及代维护者提交归属到 GitHub 账号 `Mr-233333`。新工作区先从已登录的 GitHub CLI 核对账号，再配置当前仓库。

```sh
maintainer_id="$(gh api user --jq 'select(.login == "Mr-233333") | .id')" &&
  test -n "$maintainer_id" &&
  git config --local user.name Mr-233333 &&
  git config --local user.email "${maintainer_id}+Mr-233333@users.noreply.github.com"
```

本地 Git 配置帮助核对作者身份。维护者正式提交使用以下方式取得 GitHub 验证签名。自动化工作流继续使用各自配置的机器人身份。

开发前获取远端 main 和 dev，核对工作区。用 `git merge-base --is-ancestor origin/main origin/dev` 验证历史。若有新徽章等提交，先在 dev 正常合并并核验签名、双亲和文件树。不可用单父文件复制替代合并。Stable 签名前再次检查，验收期间固定两端。普通 CI 跟随同一历史，ci-auth 单独维护。详见[快进与恢复](docs/release.md#轻量化发布)。

### GitHub 自动签名

用 `Mr-233333` 登录 GitHub 网页提交，或用同一账号通过 GraphQL `createCommitOnBranch` 提交。在历史 Verified 提交中，`Mr-233333` 是作者，`GitHub`（`web-flow`）是签名提交者。多文件更新可暂存后用以下示例创建签名提交。示例支持普通文件、二进制及删除，发布用主分支按授权快进到同一已验证提交。

```bash
set -euo pipefail
test "$(gh api user --jq .login)" = Mr-233333
git diff --cached --check
expected_tree="$(git write-tree)"
commit_sha="$(python3 - <<'PYTHON' | gh api graphql --input - --jq '.data.createCommitOnBranch.commit.oid'
import base64
import json
from subprocess import check_output

def git(*args):
    return check_output(["git", *args])

def paths(change):
    return git("diff", "--cached", "--no-renames", f"--diff-filter={change}",
               "--name-only", "-z").decode().strip("\0").split("\0")

additions = [{"path": path, "contents": base64.b64encode(git("show", ":" + path)).decode()}
             for path in paths("AM") if path]
deletions = [{"path": path} for path in paths("D") if path]
assert additions or deletions, "Stage the intended commit first"
print(json.dumps({
    "query": "mutation($input: CreateCommitOnBranchInput!) { createCommitOnBranch(input: $input) { commit { oid } } }",
    "variables": {"input": {
        "branch": {"repositoryNameWithOwner": "Mr-233333/ESJ-Helper", "branchName": "dev"},
        "expectedHeadOid": git("rev-parse", "HEAD").decode().strip(),
        "message": {"headline": "Describe the update"},
        "fileChanges": {"additions": additions, "deletions": deletions},
    }},
}))
PYTHON
)"
gh api "repos/Mr-233333/ESJ-Helper/commits/$commit_sha" | jq -e --arg tree "$expected_tree" '
  .author.login == "Mr-233333" and .commit.verification.verified == true and .commit.tree.sha == $tree
'
```

`expectedHeadOid` 须等于目标分支的当前父提交。分支已经推进时先同步并复核暂存内容。签名和文件树检查通过后，获取远端提交并将本地分支快进到该提交。签名未通过时暂停发行，保留已发布的标签和历史验收记录。

## 环境与构建

使用 [.node-version](.node-version) 固定的 Node.js 24.11.1 和随附的 npm 11.6.2，在仓库根目录安装锁定的依赖。

```sh
npm ci
```

按任务选择对应构建命令。`dev` 的正式构建声明随其源码保留，实际公开版本与安装链接以[发布入口](docs/release.md#公开版本与安装入口)为准。

| 构建 | 命令 | 产物与版本来源 |
| --- | --- | --- |
| Alpha | `npm run build:alpha` | `ESJ-Helper.alpha.user.js`，取 [build.mjs](scripts/build.mjs) 的 Alpha 版本声明 |
| Beta | `npm run build:beta` | `ESJ-Helper.beta.user.js`，取同一构建脚本的 Beta 版本声明 |
| 正式版 | `npm run build` | `ESJ-Helper.user.js` 与版本徽章，取 [userscript-header.txt](src/userscript-header.txt) 的 `@version` |

每个脚本的元数据和界面版本使用同一版本值。构建目标为 ES2020，产物压缩为无外部模块导入的单文件。Safari Userscripts 4.x 的注入方式需通过解构参数的函数包裹校验。严格模式指令放在脚本自身的函数体内。构建产物通过对应命令维护。

新增构建输入时，将其纳入 Git 工作区并补齐对应的构建回归。修改构建入口、依赖、许可证或资源后，运行 `node scripts/acceptance/alpha.mjs --build-only`，同时核对常规构建和 Beta、Stable 的实际隔离候选构建。A42 复用干净构建的依赖和对照产物，校验候选脚本及正式版徽章的 SHA-256。隔离工作区按 Git 收集已跟踪及未忽略的新文件，无须为每个版本增补独立输入清单。

## 源码架构

| 入口 | 职责与注意事项 |
| --- | --- |
| [src/main.js](src/main.js)、[启动调度](src/site/startup.js) | `document-start` 检查设置路由，等待 `head` 注入字体隔离与早期样式，再按节点分别挂载导航、齿轮、设置页和下载入口。目标齐全后立即停止观察，晚到节点的额外等待窗口为五秒。离页暂停，BFCache 恢复后重新检查。详情页点击下载后等待站点就绪才读完整目录。 |
| [src/ui/](src/ui/) | 设置、弹窗、异步预览、时间显示和语言文案。直接打开设置链接时先做局部屏蔽，退出、初始化失败或等待四秒超时后恢复原页。顶栏根据可见按钮的占位切换布局，设置入口保留在末尾。 |
| [站点适配](src/site/)、[偏好存储](src/preferences.js) | 管理站点语言、原始页面与目录、在线阅读及镜像。脚本管理器的 GM 存储优先，旧本地偏好可迁移，缺少接口时使用本站存储。早期屏蔽缓存仅存评论区、社群图标及广告三个布尔值，有效期三十分钟。共享偏好未确认时，最多等待两秒恢复默认显示，GM 返回后再校正。 |
| [简繁转换](src/conversion/) | 默认引擎、字表缓存、OpenCC 和原文检测。在线阅读与导出依照各自选项转换，导出取原始内容。预览和导出共用 OpenCC 数据与转换器。简转繁在原始 Wheel 就绪后可复用本地 C2 字节，两个惯用语选项共用一份。详见[数据和阅读对照](docs/reading-data.md)。 |
| [导出](src/export/) | 接收选区、书籍信息、转换函数和进度回调。EPUB 的资源编号和 ZIP 实例属于单次导出。篇章对象由同组章节共享，NCX 依赖对象身份区分同名篇章。 |
| [平台适配](src/platform/)、[版本检查](src/updates.js) | 带超时的请求、有序并发、脚本管理器跨域图片请求、文件交付与版本查询。 |

### EPUB 打包

[ZipWriter](src/export/epub/zip.js)接收路径、`Uint8Array` 与可选的 MIME、压缩策略。资源由导出模块生成。写入器使用 ZIP32，有意拒绝需要 ZIP64 的归档。首项 `mimetype` 使用 STORE，且无额外字段。

构建锁定并内嵌 fflate 0.8.3。正文、目录、样式、SVG 及可用的 TTF／OTF 资源使用 Raw DEFLATE Level 3，压缩收益为零或个别资源压缩出错则用 STORE。JPEG、PNG、WebP、GIF、WOFF／WOFF2、音视频及未知二进制资源默认使用 STORE。字体处理与 ZIP 无损压缩分别控制。

`generate({ compress, signal, onProgress })` 异步返回归档 Blob。每次导出最多运行一个压缩 Worker，送入 Worker 的资源限制为 4 MiB。Worker 不可用时使用分块 DEFLATE，CRC32 和归档组装也分批让出主线程。AbortSignal 终止压缩并释放待打包资源。用户导出始终写入可用的作品标签并启用无损压缩，旧偏好的关闭值会被忽略。内部 ZipWriter 仍支持异步 STORE，供打包对照使用。

### 下载任务

TXT 与 EPUB 每次提交有效表单都会创建独立的 AbortController。从原文准备、章节及图片请求、重试等待到打包都传递同一个信号。原文及字表读取有多个消费者时共享请求，最后一个消费者离开后才中止。脚本管理器无法中止的 GM 请求、浏览器图片编码及独立共享的 OpenCC 脚本加载可以完成，导出任务丢弃迟到结果。点击文件链接交给浏览器的同步边界关闭取消操作。

[详情资料](src/site/catalog.js)在全站转换前按页面保存原始书名、作者、目录、简介和标签。已转换的详情页在加载后空闲时尝试一次低优先级读取，隐藏或离开时取消。弹窗接管在途读取，按 URL 恢复标题和层级，同时独立抽样。

[简繁抽样](src/conversion/detect.js)先读选区首、中、尾，按最大间隔的中点补充到三个有效样本。每轮限九个不同章节和六秒，槽位动态补样，在途读取按 URL 合并，按页面上下文、来源及去除片段的 URL 区分样本。语言缓存只保存通过长度和分类检查的结果。已确认的混淆章节另存 URL 集合，补样时跳过。两者各限 512 条，五分钟后或页面上下文改变后重新判断。仅当全部选中章节都有确定的映射证据时显示混淆状态。混淆与未知均沿用原文 EPUB 的界面语言回退。弹窗与导出共享同一选区的判断及剩余时间。混淆、风险标记、锁定或不可访问的章节不参与判断。每章前 6000 个字符中至少需要 80 个汉字，三章以内降至 20 个。单章选区接受一个有效样本，其他选区至少需要两个，结论有分歧时显示混排。

[TXT 正文](src/export/txt.js)按阅读顺序遍历分离文档，进入和退出块时切分文字，保留行内空格、Ruby 各部分和换行，每处有效图片独立占位。隐藏元素和表单等非正文子树整体略过。正文按章转换和编码。Q02 在独立副本上标记块边界并比对全文，Alpha、Beta、Stable 共用这一基准。

[图片请求](src/platform/request.js)先普通 GET，不发 HEAD。fetch 等响应头 20 秒，流式读取超时 15 秒，仅新增字节刷新计时。GM 未报告进度时等待 60 秒，收到有效进度后按停滞计时。单请求最多 90 秒，Range 每块最多 45 秒。同一 URL 的两轮尝试、跨域降级和分块共用 64 次请求、180 秒在途与退避预算。排队等待其他图片不扣减预算。

- 响应体限制或 GM 无具体原因的读取错误可触发 4 MiB 串行 Range。逐块校验 206、区间、字节数、总长和可见的 ETag、Last-Modified。优先使用强 ETag，其次使用日期设置 If-Range。无标识时无法识别同长度替换。跨域 fetch 读取受限或分块头不可用时，可对无凭据的 HTTP(S) 地址使用匿名 GM。超时不触发分块。
- 网络、超时、截断、408、429 和常见暂时性 5xx 错误可以恢复。封面按候选地址各重试一次，插图首轮结束后集中补抓一次，并发不超过二及原图片上限。退避至少 600 ms，Retry-After 超过 15 秒时放弃本次补抓。确认支持分块后，整张图另有一次失败块读取重试机会。永久 HTTP 错误和解码失败直接结束。只有最终结果计入图片进度。
- 实机检查持续慢速、停滞、断网恢复、取消和 Via 大图，复核图床 Range 支持及移动端内存占用。

[屏幕唤醒锁](src/platform/wake-lock.js)跟随导出任务的取消信号，从原文准备覆盖到交付。隐藏时释放，重新可见时按需申请。每次系统撤销后等两秒再补申请一次，回调先清空计时标记。后台和任务结束时取消待执行的补申请。拒绝或不支持时继续导出，迟到的锁独立释放。

下载弹窗的设置区按局部可见高度与透明度衔接异步结果。引擎连同惯用语区域一起测量，展开 290 ms，淡化 180 ms。只保留旧状态文字，任务切换、关闭、隐藏或减少动态效果时清理。仅在可识别 Android 平台的 Chromium 中给下载语言选择框绘制内缩单箭头，保留原生菜单。桌面模式若隐藏系统信息则沿用原生外观。低进度胶囊最小视觉宽度为轨道高度，超短轨道以轨道宽度为上限，状态文字与 ARIA 始终取真实完成量。连续导出验收通过 [resumeDownloadSettings](scripts/acceptance/online-download.mjs)执行「返回下载设置」，并在 Stable 样例中检查结果面板退出、两种导出入口恢复、原选区和转换设置保留、计时清除。涉及状态转换的变更须同步核对三个验收层级。各阶段独立报告实际进度，计时使用 `performance.now()`。趣味提示由 [download-tips.js](src/ui/download-tips.js)维护，页面隐藏、取消或任务结束时停止动画及轮换。减少动态效果时采用静态进度样式、普通提示文字并立即切换界面。

换句时文字淡出、淡入各用 420 ms 和 ease-in-out。每次换句使用单段星星位移，时长为 `min(290, 160 + 3.6 × 像素距离)` ms，小于 1px 随换句对齐。换成长句时按 `ease-in-out` 计算安全交接点，再淡入文字；换成短句时在旧文字消失后启动位移。O32 用可控时钟与浏览器实际布局测量验证可见文字至少保留约 2px 的安全间距，换句后恢复 6px。

构建会核对 npm 安装的 fflate 版本、MIT 声明及许可证 SHA-256。更新依赖时需同步审查 `LICENSE` 和 userscript 模板中的共享 MIT 声明。

### 在线阅读外观

[外观控制器](src/site/appearance.js)在顶层文档根节点出现时读取同步偏好，先于字体、站点就绪和屏蔽确认挂载[色板和站点样式](src/site/appearance-styles.js)。异步 GM 优先时只将已确认的模式、过渡开关、档位与起止时间缓存在本域 `esj-helper-appearance`，不沿用屏蔽缓存的有效期。读取失败保留当前外观，临时保存不更新快照。首次跨镜像可能等待一次 GM 校正。

默认沿用网站，自订外观使用标准档。固定时间按本地分钟左闭右开，默认 19:00 至次日 06:00，仅前台定时模式安排下一分钟。起止相等或非法则整对回退，损坏的定时模式回到沿用网站。仅主动暗色设置 `data-esj-managed` 并锁定色组。原站外壳有效 ID 优先于导航，原生 1、6 档也使 Helper 使用暗色。组件和 Shadow 动画从根节点继承颜色，不再独立判断操作系统或采样按钮背景。网站简繁只在全站覆盖时锁定，程序化恢复照常执行。下载入口在日间沿用品牌底色，在暗色使用成功色描边。齿轮有独立深色上下文。

页面过渡优化是默认关闭的实验选项。首个导入的 prelude 按已确认偏好和能力尽早启用原生跨文档过渡，限于白名单路径与已生效的自订暗色。实际效果取决于两页的注入时机和浏览器。

站点样式只在暗色接管时应用到外壳、导航、卡片、控件、目录默认行、评论及 Froala 编辑器外层。依据脱敏样本处理原站深色预设的优先级。个人资料默认封面纹理只匹配已知资源地址，头像、真实封面、自定义背景与作者内联样式保持原值。目录、简介、正文导出继续使用原始样式。深色作者字和原站强制规则仍可能影响可读性。

简介外壳使用面板色，评论区原生引用使用控件底色。目录默认章名继承正文色，当前章沿用选中色。侧栏和目录的悬停配色只在支持悬停的精确指针上启用，键盘仍有焦点轮廓。

设置单选及开关沿用 #087dab 和 #75838e。链接与焦点沿用各档位的高亮色，下载进度、错误和部分成功使用自己的颜色。齿轮锁定只降低透明度，保留原站预设颜色。

### 缓存职责

- 用户偏好由 GM 存储与本站回退管理，早期屏蔽仍使用短期布尔缓存。
- 公共二进制数据由 [public-store.js](src/platform/public-store.js) 统一处理 IDB 事务、限时、取消和读取校验。[data-cache.js](src/platform/data-cache.js) 管原始资源的下载与退避。[s2-cache.js](src/conversion/s2-cache.js) 只从已验证 Wheel 生成简转繁派生包，使用原有空闲调度。
- 站点动态简繁表沿用 localStorage。已解析的词表、Trie、转换器、正文与任务状态留在页面或任务内存中。
- 调整上游、引擎或格式时，按[数据清单与复测方法](docs/reading-data.md)同步核对 O43、O50–O52 和隔离候选。常规构建只使用提交的代码、清单与锁定依赖。

### 目录与标题

[目录采集](src/site/catalog.js)按当前目录顺序编号，仅同书站内章进入选区。复用原文缓存按规范化章地址恢复富文本标签，保留当前顺序。Nav 和 NCX 共用一棵树。空 summary 透传子项，同名组保持独立。非空 p.non 从当前层开始分组，到下一条非空说明或显式分组为止，仅有选中章节的分组进入导航。全书导出时，书内目录在原位置显示非空 p.non 说明及站外章链接，TXT 末尾仅列站外章链接。站外章要求有 data-title 和有效标题，地址限无凭据的 HTTP(S)。不请求站外章，不计入章节、抽样或导航。

[书内目录和简介](src/export/epub/synopsis.js)共用元素及行内样式白名单，保留原生折叠初态，禁止脚本、事件和外部样式。书内目录按选区保留原有结构，不再从 Nav 列表生成。仅清理目录根和折叠组两端的空段、换行及末段下边距。指向已导出章节的链接改写为书内地址。站外章节保留原链接文字，不追加说明。OPF 默认分页，仅实际生成的简介和书内目录在 spine 上声明 `rendition:flow-scrolled-doc`。折叠容器保留尾部间距与边线。阅读器可能采用全局翻页偏好。

Apple Books 的「折叠分页兼容」默认关闭，与多级目录兼容及随机文件名后缀独立。开启后，在正常末段清理、图片处理及序列化完成后分别检查简介和书内目录。仅当最终 XHTML 含原生 `details` 时，在同一文档的 `.chapter` 后追加一个强制分页的不可见 1px 行盒。这可能增加空白页。实机需分别核对标准导航和 NCX-only 两种模式的连续翻页、反复展开和章节跳转。

[图片处理](src/export/epub/images.js)按 RIFF 和 WEBP 签名、解码结果及尺寸判断。封面长边不超过 1600 像素、插图不超过 560 万像素时原样嵌入 WebP，超限分别缩小为 JPEG 和 PNG，动画降为静态。封面页、OPF 及资源路径使用实际格式。动图播放和折叠后的重新分页需在阅读器上确认。

TXT 与 EPUB 正文优先取已核验正文前紧邻或只隔一个 div.entry-navigation 的 h2，空值、缺失和失败占位使用目录名。EPUB 的 Nav、NCX 和书内目录始终使用目录名。README 展示内容按 [维护约定](AGENTS.md#文档与公开信息)冻结。

### 特殊章节导出

- 阅读、简繁抽样、导出共用 [访问判定](src/site/chapter-status.js) 和 [字体三态检测](src/site/mapped-text.js)。普通章节继续转换。仅有风险标记时保留编码。已绑定映射字体或资源异常的章节，TXT 留可读缺章提示，EPUB 按偏好处理。线上仍只用原公开章节。
- 内嵌样式与 Data CSS 按正文根节点、祖先或子节点上的绑定判定。数字名需结合 Data CSS 等证据。只有无害标记时保留可读文字。缺少必要声明、同名资源冲突、载体表达式无法确认时保守报告缺章。原始响应中的 `decrypt_hack` 图片只静态提取明确的 CSS 或 data URL 字面量。对带父节点类名守卫的样式模板，限制处理器长度为 7 MiB，核对父链和赋值结构。仅允许在创建样式前、追加样式后分别出现固定的解密中和解密成功提示，拒绝动态参数、插值、转义、拼接及其他语句。沿用字体来源、绑定及覆盖校验，不执行事件代码或下载伴生外部样式。结构来自脱敏样本，实际导出回归只用自制 WOFF。已渲染页面复用原观察器处理迟到声明。
- EPUB 将根绑定写到每章独立的 `.chapter`，嵌套绑定写到对应子节点。每个绑定独立保留明确的本地名称和通用字体回退栈。不执行 CSS 表达式，不引入外部字体。混淆正文始终使用服务器响应中的原始码位，跳过导出简繁转换。序列化及图片替换后保留原文有效语言和根节点行内字形特性。不强制指定语言、开启或关闭 `locl`。
- [章节网络调度](src/site/chapter-network.js)只计在途读取，包括正文、重试、原文重读及语言抽样。遇锁后立即暂缓新请求，排空在途请求，再按顺序处理各锁章。等待密码占用的并发槽不计入在途数。独占范围仅限本页脚本，授权期间请勿在其他标签打开章节。
- [密码队列](src/site/password.js)仅在需要输入时于普通表单外创建密码框，提交、取消或退出时清空移除。等待用户操作时显示「等待章节密码」，手动提交及自动复用期间显示「正在解锁章节」。确认后才加载[目标章节](src/site/password-frame.js)，核实同源路径、锁态与原站控件，调用原站按钮。标准表单先重新获取目标页，仅接受向同一 HTTPS 章节提交的具名 URL 编码 POST。无法安全交互时引导用户打开网站正常解锁，再返回点确认。
- 每次提交后独立禁缓存 GET，检查响应 URL、声明的章节路径、访问状态及有效正文。允许短段落或纯图片。拒绝错误提示、登录、跳转、挑战及仍锁定的响应。绝不导出 iframe 或 POST 返回的文字。网络异常不自动重发。勾选确认且独立验证成功后仅本次任务内复用，每个后续锁章最多自动提交一次，失败清除。监听本次点击后新出现或变为可见的原站提示，含旧版 SweetAlert2。明确的密码错误才显示红框和重试提示。仍锁定、网络失败、无法确认响应分别提示。需要手动验证时原位切换到网站入口，确认后仍独立重读。勾选跳过则跳过余下锁章。不要记录请求数据或持久化密码。
- [窗口过渡](src/ui/download-motion.js)只在阶段边界测量高度，以当前渲染高度过渡到新布局，保留不可交互的无密码旧视图淡出。返回时一次恢复内部最终布局，用户修改简繁选项时仍用局部展开动画。后台、关闭、尺寸变化或减少动态效果时清理过渡。
- [EPUB 字体](src/export/epub/fonts.js)只处理已绑定的内嵌资源，按原始字节 SHA-256 在单本内复用。压缩模式只对技术条件满足的静态 TrueType TTF／WOFF1 去 Hinting，保留轮廓、字形顺序、映射、度量、`name` 和 `OS/2` 等非目标表原值。低分辨率栅格化可能有区别。原字体及优化输出均由浏览器 FontFace 加载验证。另按实际绑定逐章用 cmap 格式 4、12、13 和 maxp 检查非空白字符，零号字形按缺字处理，越界索引仍拒绝。普通字符缺字时仅允许该节点的明确安全回退，控制台汇总次数。私用区缺字、普通缺字无回退、无效字形索引或疑似映射且缺少可信绑定时报告缺章。占位提示区分绑定、解析、Worker、FontFace 加载与 cmap 覆盖阶段。未变小、特殊结构、校验或优化失败时保留有效原件。多字体整章全部优化才记优化，部分保留算保留，资源无效或绑定冲突则整章缺失。解锁统计独立，章节成功与缺失互斥。
- 构建把 [字体 Worker](src/export/epub/font-worker.js) 和仅供 WOFF2 读取 OS/2、cmap、maxp 的 [Brotli 解码器](src/export/epub/font-brotli.js)分别打包为脚本内字符串。复用 fflate，锁定 brotli 1.3.3 和 base64-js 1.5.1，保留 MIT 和 Apache-2.0 声明。普通章节和 TXT 不创建字体 Worker，不等待字体字典。独立空闲预取可准备字典。每本单队列，最多一个字体 Worker，遇到 WOFF2 时按需加载解码器，原样嵌入 CFF 或 TrueType WOFF2。单字体 Base64 上限 6 MiB，表数据上限 16 MiB，Worker 每次限时 6 秒。Worker 不可用时直接检查 sfnt 或用原生解压流检查 WOFF1 表结构与字形映射。无法验证字形覆盖（如无 Worker 的 WOFF2）时输出缺章占位。取消终止 Worker，退出后释放 Blob URL。
- 完成页显示实际交付浏览器的 Blob 大小、选区结果和转换方式。根据实际结果额外显示图片、密码和字体统计。文件交付不保证磁盘写入。通过「返回下载设置」恢复原选区并重新导出。

合成字体的压缩率与进程峰值不能直接外推到真实书籍。[历史对照](https://github.com/Mr-233333/ESJ-Helper/commits/dev/DEVELOPMENT.md)按对应版本追溯。

晋升前另用合法会话核对真实锁章的原站交互与独立重读，包含后台返回和站点禁止嵌入时的手动流程。Android Via 的 Bitwarden 自动填充、iPad Safari Userscripts 的软键盘与动画、Apple Books 和 Lithium 对内嵌字体的实际显示、真实样本的压缩收益均须实机复验。EPUBCheck 只验证文件合规。

## 诊断与调试

[诊断记录器](src/diagnostics.js)按任务信号隔离，下载提交后开始，清理信号前记录终态。白名单投影与裁剪失败不影响下载。[诊断存储](src/diagnostic-store.js)用同意代次隔离旧任务。结果页持有本次引用，设置页读取最近已结束任务。

- [调试脚本规范](docs/debug-script.md)、[注册表](src/debug/protocol.js)和[Schema 构造器](tests/offline/debug-schema.mjs)同步维护。四个[只读检查](src/debug-plan.js)不联网、不修缓存、不预热。交互和直接模式共用导出器，仅向本任务传递 Blob。章首探针按需启用。
- [设置页](src/ui/settings-tools.js)负责导入确认、展示和操作。[调试蒙版](src/ui/debug-overlay.js)独占模态层。下层下载表单仅显示，避免原生自动聚焦打断键盘操作。警告标题及状态文字接收初始焦点，按钮保留可见的键盘焦点。
- [导航模块](src/debug/navigation.js)在私有存储保存计划和一次性记录。仅切书先释放锁，使用 `history.replaceState(null, '', url)` 清除原设置路由状态后刷新。仅地址改写同步失败时用 `location.replace`。目标页注入时移除片段。切书接受 reload 和 navigate，其他续跑仅接受 reload。
- 首选会话标记。仅标记明确缺失时允许用匹配片段和同一历史条目键证明归属。片段或条目冲突、切书缺少 Web Locks 时拒绝。等待实际目录和面板挂载，锁忙时在导航与总预算内最多补试 7 次。获锁后复核私有记录、来源、版本、精确目标、期限、游标和语言再消费。原页超时仅在原票据未变时写入结果。
- [运行器](src/debug/runner.js)负责派发、计时与报告。结束确认暂停总计时与新步骤。在站点语言切换后的有效窗口内，仅为不依赖面板、选区或成品的目录读取和目录抽样保存可自动恢复的进度。请求发出前记账，恢复时扣除已用时间与请求，不能据此扩大 `retry` 权限。调试读取受步骤和剩余总预算约束，普通读取保持原时限。语言补偿标记独立保存，只能核对或还原语言。

## 开发路线图

连续封面、长漫画排版与缓存清除留待后续评估。

登录态验收使用独立的 [可信分支与门禁](docs/ci.md#受保护的自动验收)。没有受保护的执行环境和完整身份绑定时仅保留原审批入口，暂停晋升。

## 开发与专项文档

- 修复缺陷时先复现，选择最接近业务行为的[离线回归入口](docs/quality/alpha.md#离线回归)。真实网站的问题可按对应层级的联网样本复现。
- 从[质量体系](docs/quality/README.md)选择验收层级。[Alpha](docs/quality/alpha.md)说明离线回归和合成文件合规，[Beta](docs/quality/beta.md)说明候选构建、跨浏览器和压力测试，[Stable](docs/quality/stable.md)说明正式候选与发布准入。
- [CI 指南](docs/ci.md)提供本地验收依赖、手动触发和失败排查。[发布流程](docs/release.md)维护版本晋升、公开下载、徽章与更新日志。
