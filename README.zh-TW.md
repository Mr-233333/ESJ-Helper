<div class="readme-hero" align="center" style="text-align:center">
  <h1>📚 ESJ Helper</h1>
  <p class="hero-tagline">一鍵匯出小說·全站體驗增強</p>
  <p class="hero-screenshot">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/hero-dark.webp">
      <source media="(prefers-color-scheme: light)" srcset="assets/screenshots/hero-light.webp">
      <img src="assets/screenshots/hero-light.webp" width="780" alt="iPad 的下載視窗與 S24 Ultra 的 ESJ Helper 設定介面">
    </picture>
  </p>
  <p class="hero-website">
    <a href="https://esj-helper.dogetech.lol/"><img src="assets/badges/website.png" width="360" alt="開啟 ESJ Helper 官方網站"></a>
  </p>
  <p class="hero-actions">
    <a href="https://sleazyfork.org/zh-TW/scripts/606727"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/sleazy-fork.png" width="360" alt="在 Sleazy Fork 安裝"></a>
    <a href="https://github.com/Mr-233333/ESJ-Helper"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/github.png" width="360" alt="在 GitHub 檢視原始碼"></a>
  </p>
  <p class="hero-meta">
    <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/CHANGELOG.md#273"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/version.png?v=2.7.3" width="105" alt="版本 2.7.3"></a>
    <a href="https://sleazyfork.org/zh-TW/scripts/606727/stats"><img src="assets/badges/installs.png" width="85" alt="Sleazy Fork 累計安裝量快照，點選查看即時統計"></a>
    <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/LICENSE"><img src="assets/badges/license.png" width="172" alt="查看專案與第三方授權"></a>
  </p>
  <p class="hero-credit"><a href="https://chatgpt.com/"><img src="assets/badges/built-with-chatgpt.png" width="132" alt="Built with ChatGPT"></a></p>
  <p class="hero-links"><a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/README.md">简体中文</a> · 繁體中文 · <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/CHANGELOG.md">Changelog</a></p>
</div>

## ✨ 功能概覽

- 依需求選擇章節，將小說匯出為 TXT 或 EPUB。
- 自訂全站外觀（實驗性），依閱讀習慣簡化介面。
- 保留原文，或使用站內引擎和 OpenCC 轉換繁簡。
- 集中管理匯出、線上閱讀和下載偏好。

## 🧭 安裝與使用

1. 從 [Sleazy Fork](https://sleazyfork.org/zh-TW/scripts/606727) 安裝腳本，並在瀏覽器登入 ESJ Zone。
2. 開啟 `esjzone.one` 或 `esjzone.cc`（支援含或不含 `www`）上的小說詳細頁面，點選書籍操作列中的 **下載**。
3. 確認書名、作者、章節範圍與繁簡設定，再選擇 **匯出 TXT** 或 **匯出 EPUB**。

<p align="center" style="text-align:center">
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

<div align="center" style="text-align:center">
<center>
<table>
  <tr>
    <td width="50%" align="center" style="text-align:center"><img src="assets/screenshots/epub-cover.webp" width="380" alt="閱讀器中顯示的 EPUB 封面"><br>封面</td>
    <td width="50%" align="center" style="text-align:center"><img src="assets/screenshots/epub-toc-folded.webp" width="380" alt="Apple Books 中顯示的 EPUB 書內摺疊目錄"><br>書內摺疊目錄</td>
  </tr>
  <tr>
    <td width="50%" align="center" style="text-align:center"><img src="assets/screenshots/epub-reading.webp" width="380" alt="閱讀器中的 EPUB 正文排版"><br>正文排版</td>
    <td width="50%" align="center" style="text-align:center"><img src="assets/screenshots/epub-illustration.webp" width="380" alt="閱讀器中顯示的 EPUB 內嵌插圖"><br>內嵌插圖</td>
  </tr>
</table>
</center>
</div>

<p align="center" style="text-align:center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/export-result-dark.webp">
    <source media="(prefers-color-scheme: light)" srcset="assets/screenshots/export-result-light.webp">
    <img src="assets/screenshots/export-result-light.webp" width="780" alt="EPUB 匯出結果，顯示檔案大小、章節、文字轉換、圖片與特殊章節處理統計">
  </picture>
  <br>匯出結果與異常統計
</p>

## 📖 全站體驗增強

- **全站外觀（實驗性）**：可沿用網站、跟隨系統、依固定時間切換或固定深色，提供柔灰、標準、深黑三檔。新安裝預設沿用網站；支援的環境可選擇開啟頁面過渡最佳化，預設關閉。

<p align="center" style="text-align:center">
  <img src="assets/screenshots/dark-mode-comparison.webp" width="600" alt="會員專區深色模式修復前後的實機對照：左側有大面積淺色背景，右側配色統一">
  <br>深色模式修復前（左） · 修復後（右）
</p>

- 可**隱藏留言區與社群圖示**，包含小說詳細頁面及章節頁面的留言區，或頂端的 Discord、QQ 入口。
- **線上繁簡轉換**可沿用網站的轉換，或使用 OpenCC 轉換章節正文。選擇全站覆寫時，網頁文字與瀏覽器分頁標題也會轉換。

<p align="center" style="text-align:center">
  <img src="assets/screenshots/comments-before-framed.webp" width="780" alt="隱藏前，小說頁面顯示留言區"><br>
  留言區隱藏前
</p>
<p align="center" style="text-align:center">
  <img src="assets/screenshots/comments-after-framed.webp" width="780" alt="隱藏後，同一小說頁面不顯示留言區"><br>
  留言區隱藏後
</p>

## ⚙️ 個人化設定

透過網站側欄的 **ESJ Helper 設定**、齒輪或下載視窗的 **更多設定**，也可以點選頁尾版本號進入設定頁面。

<p align="center" style="text-align:center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/settings-portrait-dark.webp">
    <source media="(prefers-color-scheme: light)" srcset="assets/screenshots/settings-portrait-light.webp">
    <img src="assets/screenshots/settings-portrait-light.webp" width="680" alt="iPad 與 S24 Ultra 的 ESJ Helper 個人化設定，呈現匯出、線上閱讀及網路效能">
  </picture>
</p>

| 功能 | 說明 |
| --- | --- |
| 匯出偏好 | 支援預設、自動偵測和覆寫，可指定匯出語言及轉換引擎。簡介頁和書內目錄可個別開關。 |
| 線上閱讀 | 可個別設定全站外觀、留言區、社群圖示及閱讀轉換範圍。 |
| 網路效能 | 分別設定同時下載的章節與圖片數量，預設分別為 4 和 3。 |
| 偏好儲存 | 設定會自動儲存，可在相容的腳本管理器中跨鏡像共用，也可恢復預設設定。 |
| 檢查更新 | 支援自動偵測及手動檢查。 |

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

## 🛡️ 品質驗收

<p align="center" style="text-align:center">
  <a href="https://github.com/Mr-233333/ESJ-Helper/actions"><img src="assets/badges/github-actions.png" width="360" alt="Tested on GitHub Actions"></a>
  <a href="https://github.com/Mr-233333/ESJ-Helper/actions/runs/48560278651"><img src="assets/badges/circleci.png" width="360" alt="Verified on CircleCI"></a>
</p>
<p align="center" style="text-align:center">
  <a href="https://github.com/Mr-233333/ESJ-Helper/actions/runs/51548892885"><img src="assets/badges/alpha.png" width="92" alt="Alpha · PASS"></a>
  <a href="https://github.com/Mr-233333/ESJ-Helper/actions/runs/50696316707"><img src="assets/badges/beta.png" width="82" alt="Beta · PASS"></a>
  <a href="https://github.com/Mr-233333/ESJ-Helper/actions/runs/49729557553"><img src="assets/badges/stable.png" width="97" alt="Stable · PASS"></a>
</p>

ESJ Helper 採用 Alpha、Beta 和 Stable 分階段驗收，透過多環境自動化測試核對閱讀功能及匯出結果，並使用 EPUBCheck 驗證 EPUB 是否合乎規範。上方 PASS 徽章連結到各階段已通過的版本驗收紀錄。

[驗收規範](https://github.com/Mr-233333/ESJ-Helper/blob/main/docs/quality/README.md)

## 🌐 隱私與網路

腳本沿用瀏覽器的登入狀態讀取章節，並依需求請求封面、插圖（可能跨網域）、轉換詞庫及版本資訊。繁簡轉換與檔案產生均在本機完成，不主動上傳書名、正文或匯出檔案，也不收集遙測資料。

診斷與調試預設關閉，報告不會自動上傳，可能包含作品及章節編號，分享前請核對。[匯出診斷](https://github.com/Mr-233333/ESJ-Helper/blob/main/docs/diagnostics.md) · [調試腳本](https://github.com/Mr-233333/ESJ-Helper/blob/main/docs/debug-script.md#快速开始)

請僅匯出有權儲存的內容，並遵守網站規範及作品著作權。

## 📜 來源與授權

本專案以 kaimenzzz 的《ESJ Zone 整本小说导出 TXT / EPUB》v2.0.1 為基礎。[原始腳本](https://greasyfork.org/scripts/592759)

自 2.2.7 起，維護者擁有著作權的貢獻採用 [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hant)。上游腳本與先前已依 MIT 發佈的版本繼續適用其 MIT 授權。第三方依賴及完整授權請見 [LICENSE](https://github.com/Mr-233333/ESJ-Helper/blob/main/LICENSE)。

## 🤖 AI 協助開發

ESJ Helper 在改版過程中使用生成式 AI 協助撰寫程式碼、排查相容性問題、編寫測試及整理文件。
