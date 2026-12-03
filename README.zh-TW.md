<div class="readme-hero" align="center">
  <h1>📚 ESJ Helper</h1>
  <p class="hero-tagline">一鍵匯出小說全文 · TXT / EPUB</p>
  <p class="hero-screenshot">
    <img src="assets/esj-helper-download.webp" width="780" alt="ESJ Helper 下載視窗，顯示章節範圍、OpenCC 轉換引擎、慣用語開關與 TXT、EPUB 匯出按鈕">
  </p>
  <p class="hero-actions">
    <a href="https://sleazyfork.org/zh-TW/scripts/606727"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/sleazy-fork.png" width="44%" alt="在 Sleazy Fork 安裝"></a>
    <a href="https://github.com/Mr-233333/ESJ-Helper"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/github.png" width="44%" alt="在 GitHub 檢視原始碼"></a>
  </p>
  <p class="hero-meta">
    <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/CHANGELOG.md#253"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/version.png?v=2.5.3" width="105" alt="版本 2.5.3"></a>
    <a href="https://sleazyfork.org/zh-TW/scripts/606727/stats"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/installs.png" width="85" alt="Sleazy Fork 累計安裝量快照，點選查看即時統計"></a>
    <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/LICENSE"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/license.png" width="172" alt="查看專案與第三方授權"></a>
  </p>
  <p class="hero-credit"><a href="https://chatgpt.com/"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/built-with-chatgpt.png" width="132" alt="Built with ChatGPT"></a></p>
  <p class="hero-links"><a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/README.md">简体中文</a> · 繁體中文 · <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/CHANGELOG.md">Changelog</a></p>
</div>

## 🧭 安裝與使用

1. 從 [Sleazy Fork](https://sleazyfork.org/zh-TW/scripts/606727) 安裝腳本，並在瀏覽器登入 ESJ Zone。
2. 開啟 `esjzone.one` 或 `esjzone.cc`（含 www 子網域） 的小說詳細頁面，點選書籍操作列中的 **下載**。
3. 確認書名、作者、章節範圍及繁簡設定，再選擇 **匯出 TXT** 或 **匯出 EPUB**。

## ⚙️ 個人化設定

透過網站側欄中的 **ESJ Helper 設定**，或齒輪面板和下載視窗中的 **更多設定**，可自訂腳本的使用偏好。

<p align="center">
  <img src="assets/esj-helper-settings.webp" width="780" alt="ESJ Helper 設定頁面">
</p>

| 功能 | 說明 |
| --- | --- |
| 嵌入簡介頁 | 在 EPUB 中加入保留原排版的書籍簡介。 |
| 嵌入目錄頁 | 在 EPUB 中加入可跳轉的目錄頁。 |
| 匯出偏好 | 支援預設、自動偵測和覆寫三種模式。 |
| 線上閱讀 | 可隱藏留言區及社群圖示，使用 OpenCC 轉換章節正文或全站文字。 |
| 網路效能 | 可分別設定章節和圖片的同時下載數，預設分別為 4 和 3。 |
| 偏好儲存 | 自動儲存設定，支援在相容環境下跨鏡像共用。 |
| 檢查更新 | 自動偵測新版本，也可手動檢查。 |
| 恢復預設設定 | 清除自訂偏好，恢復初始設定。 |

## 📦 匯出功能

| 功能 | 說明 |
| --- | --- |
| 章節範圍 | 依目錄順序填寫起始及結束章節，填入相同的數字即可匯出單章。 |
| 書名與作者 | 自動填入頁面上的資料，匯出前可自行編輯。書名也會用作檔名。 |
| 繁簡轉換 | 可轉換書名、目錄標題與正文，支援網站預設引擎與 OpenCC。介面語言跟隨網站設定。 |
| EPUB | 支援多層目錄、封面、插圖、簡介頁及書內目錄。 |
| TXT | 匯出 UTF-8 純文字，插圖以文字標記。 |

## 🔤 繁簡轉換

- **不轉換**：保留原文，並自動偵測原文的繁簡狀態。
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

| 作業系統 | 瀏覽器 | 腳本管理器 | 測試狀態 |
| --- | --- | --- | --- |
| Android | Via | 內建腳本管理器 | 🟢 |
| iPadOS | Safari | Userscripts | 🟢 |
| Windows | Chrome | Tampermonkey | 🟡 |

<sub>🟢 人工實測 · 🟡 AI 實測</sub>

## 🌐 網路與使用範圍

腳本使用瀏覽器目前的登入狀態讀取章節，必要時讀取站內的繁簡字表。匯出 EPUB 時會存取頁面提供的封面與插圖網址，並在需要時使用跨網域請求下載這些圖片。

腳本透過 jsDelivr 載入固定版本的 OpenCC 函式庫，用於匯出及線上閱讀轉換。載入失敗時仍可匯出原文或使用預設轉換引擎。OpenCC 轉換在瀏覽器本機完成，書名與正文不會傳送給 CDN 或線上轉換服務。

檔案由瀏覽器在本機產生。腳本沒有遙測或上傳匯出檔案的功能。請只匯出你有權儲存的內容，並遵守網站規則及作品著作權。

## 📜 來源與授權

本腳本以 kaimenzzz 發佈的《ESJ Zone 整本小说导出 TXT / EPUB》v2.0.1 為基礎，加入章節選擇、可編輯的書籍資訊、封面嵌入、繁簡切換及行動裝置支援。[原始腳本](https://greasyfork.org/scripts/592759)

自 2.2.7 起，維護者擁有著作權的貢獻採用 CC BY-NC-ND 4.0。此授權允許在註明出處的條件下，非商業分享原樣發佈的內容。上游腳本與先前已依 MIT 發佈的版本繼續適用其 MIT 授權。完整的上游 MIT 授權文字附在原始碼及儲存庫的授權檔案中。[CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hant) · [授權檔案](https://github.com/Mr-233333/ESJ-Helper/blob/main/LICENSE)

OpenCC 轉換使用 `opencc-js 1.4.2`。引擎程式碼採用 MIT，內含的 OpenCC 字典採用 Apache-2.0。相關署名與授權文字列在儲存庫的授權檔案中。[opencc-js](https://github.com/nk2028/opencc-js)

## 🤖 AI 協助開發

ESJ Helper 在改版過程中使用生成式 AI 協助撰寫程式碼、排查相容性問題、編寫測試及整理文件。
