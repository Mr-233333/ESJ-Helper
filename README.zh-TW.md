<div class="readme-hero" align="center">
  <h1>📚 ESJ Helper</h1>
  <p class="hero-tagline">一鍵匯出小說·全站體驗增強</p>
  <p class="hero-screenshot">
    <img src="assets/screenshots/download-dialog.webp" width="780" alt="ESJ Helper 下載視窗，顯示章節範圍、OpenCC 轉換引擎、慣用語開關與 TXT、EPUB 匯出按鈕">
  </p>
  <p class="hero-website">
    <a href="https://esj-helper.dogetech.lol/"><img src="assets/badges/website.png" width="44%" alt="開啟 ESJ Helper 官方網站"></a>
  </p>
  <p class="hero-actions">
    <a href="https://sleazyfork.org/zh-TW/scripts/606727"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/sleazy-fork.png" width="44%" alt="在 Sleazy Fork 安裝"></a>
    <a href="https://github.com/Mr-233333/ESJ-Helper"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/github.png" width="44%" alt="在 GitHub 檢視原始碼"></a>
  </p>
  <p class="hero-meta">
    <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/CHANGELOG.md#272"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/version.png?v=2.7.2" width="105" alt="版本 2.7.2"></a>
    <a href="https://sleazyfork.org/zh-TW/scripts/606727/stats"><img src="assets/badges/installs.png" width="85" alt="Sleazy Fork 累計安裝量快照，點選查看即時統計"></a>
    <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/LICENSE"><img src="assets/badges/license.png" width="172" alt="查看專案與第三方授權"></a>
  </p>
  <p class="hero-credit"><a href="https://chatgpt.com/"><img src="assets/badges/built-with-chatgpt.png" width="132" alt="Built with ChatGPT"></a></p>
  <p class="hero-links"><a href="README.md">简体中文</a> · 繁體中文 · <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/CHANGELOG.md">Changelog</a></p>
</div>

## ✨ 功能概覽

- 依需求選擇章節，將小說匯出為 TXT 或 EPUB。
- 調整全站頁面顯示，依閱讀習慣簡化介面。
- 保留原文，或使用站內引擎和 OpenCC 轉換繁簡。
- 集中管理匯出、線上閱讀和下載偏好。

## 🧭 安裝與使用

1. 從 [Sleazy Fork](https://sleazyfork.org/zh-TW/scripts/606727) 安裝腳本，並在瀏覽器登入 ESJ Zone。
2. 開啟 `esjzone.one` 或 `esjzone.cc`（支援含或不含 `www`）上的小說詳細頁面，點選書籍操作列中的 **下載**。
3. 確認書名、作者、章節範圍與繁簡設定，再選擇 **匯出 TXT** 或 **匯出 EPUB**。

<p align="center">
  <img src="assets/screenshots/download-entry.webp" width="780" alt="小說詳細頁面的書籍操作列與下載入口">
</p>

## 📦 小說匯出

| 功能 | 說明 |
| --- | --- |
| 章節範圍 | 依目錄順序填寫起訖章節，填入相同的數字即可匯出單章。 |
| 書名與作者 | 自動填入詳細頁面的資料，匯出前可自行編輯。書名也會用作檔名。 |
| 繁簡轉換 | 可轉換書名、目錄標題與正文。介面語言跟隨網站設定。 |
| TXT | 匯出 UTF-8 純文字，插圖以文字標記。 |
| EPUB | 保留正文排版，支援封面、插圖、多層目錄、書內目錄及選用的簡介頁。一律啟用無損壓縮並寫入可用的作品標籤。 |
| 下載進度 | 查看目前進度和耗時，隨時取消下載。返回下載設定後保留原有輸入。 |
| 密碼章節 | 遇到鎖定章節可輸入密碼或跳過。勾選「對後續密碼章節執行相同操作」後，已驗證的密碼僅用於本次下載。 |
| 混淆章節 | EPUB 可嵌入字型，預設嘗試壓縮，也可保留原字型或跳過章節。TXT 會標明無法匯出的章節。 |
| 匯出結果 | 查看檔案大小、章節與圖片統計，以及密碼章節和混淆章節的處理結果。 |

<table>
  <tr>
    <td width="50%" align="center"><img src="assets/screenshots/epub-cover.webp" width="100%" alt="閱讀器中顯示的 EPUB 封面"><br>封面</td>
    <td width="50%" align="center"><img src="assets/screenshots/epub-toc.webp" width="100%" alt="閱讀器中顯示的 EPUB 多層目錄"><br>多層目錄</td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="assets/screenshots/epub-reading.webp" width="100%" alt="閱讀器中的 EPUB 正文排版"><br>正文排版</td>
    <td width="50%" align="center"><img src="assets/screenshots/epub-illustration.webp" width="100%" alt="閱讀器中顯示的 EPUB 內嵌插圖"><br>內嵌插圖</td>
  </tr>
</table>

## 📖 全站體驗增強

- 可**隱藏留言區與社群圖示**，包含小說詳細頁面及章節頁面的留言區，或頂端的 Discord、QQ 入口。
- 可在「線上閱讀 → 隱藏設定」啟用**隱藏廣告**。預設關閉，啟用後隱藏已知廣告，不攔截廣告請求或追蹤。
- **線上繁簡轉換**可沿用網站的轉換，或使用 OpenCC 轉換章節正文。選擇全站覆寫時，網頁文字與瀏覽器分頁標題也會轉換。

<p align="center">
  <img src="assets/screenshots/comments-before-framed.webp" width="780" alt="隱藏前，小說頁面顯示留言區"><br>
  留言區隱藏前
</p>
<p align="center">
  <img src="assets/screenshots/comments-after-framed.webp" width="780" alt="隱藏後，同一小說頁面不顯示留言區"><br>
  留言區隱藏後
</p>

## ⚙️ 個人化設定

透過網站側欄的 **ESJ Helper 設定**、齒輪或下載視窗的 **更多設定**，也可以點選頁尾版本號進入設定頁面。

<p align="center">
  <img src="assets/screenshots/settings-page.webp" width="780" alt="ESJ Helper 完整設定頁面">
</p>

| 功能 | 說明 |
| --- | --- |
| 匯出偏好 | 支援預設、自動偵測和覆寫，可指定匯出語言及轉換引擎。簡介頁和書內目錄可個別開關。 |
| 線上閱讀 | 隱藏設定集中管理留言區、社群圖示及廣告，另可設定閱讀轉換範圍。 |
| 網路效能 | 分別設定同時下載的章節與圖片數量，預設分別為 4 和 3。 |
| 偏好儲存 | 設定會自動儲存，可在相容的腳本管理器中跨鏡像共用，也可恢復預設設定。 |
| 檢查更新 | 支援自動偵測及手動檢查。 |

[2.7.3-beta.1](https://github.com/Mr-233333/ESJ-Helper/releases/tag/v2.7.3-beta.1) 中，轉換偏好、Apple Books 相容、隱藏設定和閱讀簡繁轉換預設收合。兩個 EPUB 相容選項可獨立啟用，預設均關閉。

- 多級目錄相容僅在目錄回到中間層時採用 J1，保留 NCX，省略 EPUB 3 必需的 NAV。這類檔案不符合 EPUB 3 規範。書內目錄頁仍由原開關控制。
- 隨機檔名後綴可減少匯入時重複使用舊快取的機會，無法保證清除快取，改名後可能無法沿用閱讀進度。

## 🔤 繁簡轉換

- **不轉換**：保留原文，並在選取範圍內分散抽取最多 9 章判斷繁簡。選取範圍內各章均確認使用混淆字型時顯示「原文（混淆字體）」，其他證據不足的情況顯示「原文（無法判斷）」。
- **預設引擎**：沿用 ESJ Zone 站內繁簡字表。
- **OpenCC**：支援詞組轉換，可選擇轉換地區慣用語（預設關閉）。
- **繁化姬**：暫未開放。

| 轉換方式 | 轉換結果 |
| --- | --- |
| 不轉換 | *姊姊*拿著手機，正在觀看一位著名作家的影片。 |
| 預設引擎 | *姊姊*拿着手机，正在观看一位**着名**作家的影片。 |
| OpenCC | *姊姊*拿着手机，正在观看一位**著名**作家的影片。 |
| OpenCC + 轉換慣用語 | *姊姊*拿着手机，正在观看一位**著名**作家的**视频**。 |

## 🖥️ 相容性

| 系統 | 瀏覽器 | 腳本管理器 | 實測 |
| --- | --- | --- | --- |
| Android | Via | 內建腳本管理器 | 🟢 |
| iPadOS | Safari | Userscripts | 🟢 |
| Windows | Chrome | Tampermonkey | 🟡 |

<sub>🟢 人工實測 · 🟡 AI 實測</sub>

<p align="center">
  <img src="assets/screenshots/mobile-sidebar-framed.webp" width="24%" alt="窄螢幕側欄中的 ESJ Helper 設定入口">
  <img src="assets/screenshots/wide-sidebar-framed.webp" width="64%" alt="寬螢幕頁面配置與側欄中的 ESJ Helper 設定入口">
  <br>窄螢幕側欄 · 寬螢幕頁面與側欄
</p>

## 🛡️ 品質驗收

<p align="center">
  <a href="https://github.com/Mr-233333/ESJ-Helper/actions"><img src="assets/badges/github-actions.png" width="44%" alt="Tested on GitHub Actions"></a>
  <a href="https://github.com/Mr-233333/ESJ-Helper/actions/runs/48560278651"><img src="assets/badges/circleci.png" width="44%" alt="Verified on CircleCI"></a>
</p>
<p align="center">
  <a href="https://github.com/Mr-233333/ESJ-Helper/actions/runs/51548892885"><img src="assets/badges/alpha.png" width="92" alt="Alpha · PASS"></a>
  <a href="https://github.com/Mr-233333/ESJ-Helper/actions/runs/50696316707"><img src="assets/badges/beta.png" width="82" alt="Beta · PASS"></a>
  <a href="https://github.com/Mr-233333/ESJ-Helper/actions/runs/49729557553"><img src="assets/badges/stable.png" width="97" alt="Stable · PASS"></a>
</p>

ESJ Helper 採用 Alpha、Beta 和 Stable 分階段驗收，透過多環境自動化測試核對閱讀功能及匯出結果，並使用 EPUBCheck 驗證 EPUB 是否合乎規範。上方 PASS 徽章連結到各階段已通過的版本驗收紀錄。

[驗收規範](docs/quality/README.md)

## 🌐 隱私與網路

ESJ Helper 內建 OpenCC 轉換引擎，閒置時可從 PyPI 或鏡像下載並驗證詞庫。各站點分別快取資料，簡轉繁可重複使用已解壓縮的詞庫。瀏覽器缺少原生 Brotli 支援時，腳本還會下載標準字典。「更多設定 → 快取管理」唯讀查看目前網站的資源狀態。

[匯出診斷](docs/diagnostics.md)預設關閉。在「更多設定 → 診斷與調試」確認啟用後，從下一次 TXT 或 EPUB 匯出開始記錄。結果頁可直接儲存本次 JSON。設定頁可匯出最近一份報告，腳本管理器私有儲存可用時保留 24 小時，否則僅本頁有效。關閉診斷會清除記錄。報告不會自動上傳，分享前請檢查。

[調試腳本](docs/debug-script.md#快速开始)有獨立開關，每次匯入都需要確認。執行中點「結束調試」可繼續或確認結束，跨頁續跑需要同一分頁和腳本管理器私有儲存。連續切書後，返回設定會留在目標作品。關閉調試將清除調試報告和待續任務。2.7.3 起，主動調試報告可能包含作品和章節編號，可關聯閱讀記錄。分享前請核對。

前景匯出時，支援螢幕喚醒鎖的瀏覽器會嘗試保持螢幕常亮。系統可能因省電策略拒絕請求。

圖片回應過大時，腳本會嘗試分塊下載，需要圖床支援 HTTP Range。暫時失敗的插圖會在首輪結束後集中重試一次。EPUB 保留混淆正文的原始編碼及可安全保留的備用字型，一般缺字的顯示取決於閱讀器和裝置字型。

腳本沿用瀏覽器的登入狀態讀取章節。匯出 EPUB 時依需求向圖片來源請求封面與插圖，也可能跨網域下載圖片。繁簡轉換與檔案產生均在瀏覽器本機完成，書名與正文不會傳送給 CDN 或線上轉換服務。腳本沒有遙測功能，也不會上傳匯出檔案。

請只匯出你有權儲存的內容，並遵守網站規則及作品著作權。

## 📜 來源與授權

本腳本以 kaimenzzz 發佈的《ESJ Zone 整本小说导出 TXT / EPUB》v2.0.1 為基礎，加入章節選擇、可編輯的書籍資訊、封面嵌入、繁簡切換及行動裝置支援。[原始腳本](https://greasyfork.org/scripts/592759)

自 2.2.7 起，維護者擁有著作權的貢獻採用 CC BY-NC-ND 4.0。此授權允許在註明出處的條件下，非商業分享原樣發佈的內容。上游腳本與先前已依 MIT 發佈的版本繼續適用其 MIT 授權。完整的上游 MIT 授權文字附在原始碼及儲存庫的授權檔案中。[CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hant) · [授權檔案](https://github.com/Mr-233333/ESJ-Helper/blob/main/LICENSE)

OpenCC 轉換使用 `opencc-js 1.4.2`。引擎程式碼採用 MIT，依需求下載的 OpenCC 字典採用 Apache-2.0。相關署名與授權文字列在儲存庫的授權檔案中。[opencc-js](https://github.com/nk2028/opencc-js)

## 🤖 AI 協助開發

ESJ Helper 在改版過程中使用生成式 AI 協助撰寫程式碼、排查相容性問題、編寫測試及整理文件。
