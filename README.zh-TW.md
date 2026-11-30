<div class="readme-hero" align="center">
  <h1>📚 ESJ Helper</h1>
  <p class="hero-tagline">一鍵匯出小說全文 · TXT / EPUB</p>
  <p class="hero-screenshot">
    <img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/esj-helper-download.webp?v=2.3.1" width="780" alt="ESJ Helper 下載視窗，顯示章節範圍、OpenCC 轉換引擎、慣用語開關與 TXT、EPUB 匯出按鈕">
  </p>
  <p class="hero-actions">
    <a href="https://sleazyfork.org/zh-TW/scripts/606727"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/sleazy-fork.png" width="44%" alt="在 Sleazy Fork 安裝"></a>
    <a href="https://github.com/Mr-233333/ESJ-Helper"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/github.png" width="44%" alt="在 GitHub 檢視原始碼"></a>
  </p>
  <p class="hero-meta">
    <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/CHANGELOG.md#232"><img src="./assets/badges/version.png" height="24" alt="版本 2.3.2"></a>
    <a href="https://sleazyfork.org/zh-TW/scripts/606727/stats"><img src="https://ugleh.com/imagine/no-cache/r_14/f_png/https://img.shields.io/badge/dynamic/json%3Furl%3Dhttps%253A%252F%252Fsleazyfork.org%252Fen%252Fscripts%252F606727.json%26query%3D%2524.total_installs%26label%3D%25F0%259D%2597%259C%25F0%259D%2597%25A1%25F0%259D%2597%25A6%25F0%259D%2597%25A7%25F0%259D%2597%2594%25F0%259D%2597%259F%25F0%259D%2597%259F%25F0%259D%2597%25A6%26style%3Dfor-the-badge%26labelColor%3Deaf2ec%26color%3Dd7e8dc" height="24" alt="Sleazy Fork 累計安裝量"></a>
    <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/LICENSE"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/license.png" width="172" alt="查看專案與第三方授權"></a>
  </p>
  <p class="hero-credit"><a href="https://chatgpt.com/"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/built-with-chatgpt.png" width="132" alt="Built with ChatGPT"></a></p>
  <p class="hero-links"><a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/README.md">简体中文</a> · 繁體中文 · <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/CHANGELOG.md">Changelog</a></p>
</div>

## 🧭 安裝與使用

1. 從 [Sleazy Fork](https://sleazyfork.org/zh-TW/scripts/606727) 安裝腳本，並在瀏覽器登入 ESJ Zone。
2. 開啟 `www.esjzone.one` 或 `www.esjzone.cc` 的小說詳細頁面，點選書籍操作列中的 **下載**。
3. 確認書名、作者、章節範圍及繁簡設定，再選擇 **匯出 TXT** 或 **匯出 EPUB**。

## 📦 匯出功能

| 功能 | 說明 |
| --- | --- |
| 章節範圍 | 依目錄順序填寫起始及結束章節，填入相同的數字即可匯出單章。 |
| 書名與作者 | 自動填入頁面上的資料，匯出前可自行編輯。書名也會用作檔名。 |
| 繁簡轉換 | 可轉換書名、目錄標題與正文，支援網站預設引擎與 OpenCC。介面語言跟隨網站設定。 |
| EPUB | 保留篇章與子章節層級，寫入書籍資訊，並嵌入成功下載的封面與插圖。 |
| TXT | 匯出 UTF-8 純文字，插圖以文字標記。 |

## 🔤 繁簡轉換

1. 想保留原文時，選 **不轉換**。腳本會抽讀所選章節，顯示原文的繁簡偵測結果。
2. 選 **簡體中文** 或 **繁體中文** 後，再選轉換引擎。**預設轉換引擎**沿用 ESJ Zone 的字表。**OpenCC** 會依照詞組與上下文轉換，簡體使用中國大陸字形，繁體使用臺灣正體。**繁化姬**目前是灰色的預留選項。
3. 選 OpenCC 後，可以開啟 **轉換慣用語**。開關預設為關閉，此時仍會區分「頭髮」和「發出」。開啟後，簡體方向也會將臺灣用詞換成中國大陸用詞，繁體方向則會將中國大陸用詞換成臺灣用詞。

| 選擇 | 輸入 | 慣用語關閉 | 慣用語開啟 |
| --- | --- | --- | --- |
| OpenCC → 繁體中文 | 鼠标、软件、自行车 | 鼠標、軟件、自行車 | 滑鼠、軟體、腳踏車 |
| OpenCC → 簡體中文 | 滑鼠、軟體、腳踏車 | 滑鼠、软体、脚踏车 | 鼠标、软件、自行车 |

## 🖥️ 相容性

已在 Android Via 和 iPadOS Safari 的 Userscripts 上實際使用，並通過桌面版 Chrome 的頁面與下載測試。

## 🌐 網路與使用範圍

腳本使用瀏覽器目前的登入狀態讀取章節，必要時讀取站內的繁簡字表。匯出 EPUB 時會存取頁面提供的封面與插圖網址，並在需要時使用跨網域請求下載這些圖片。

腳本在小說詳細頁面透過 jsDelivr 背景載入固定版本的 OpenCC 函式庫。載入失敗時仍可匯出原文或使用預設轉換引擎。OpenCC 轉換在瀏覽器本機完成，書名與正文不會傳送給 CDN 或線上轉換服務。

檔案由瀏覽器在本機產生。腳本沒有遙測或上傳匯出檔案的功能。請只匯出你有權儲存的內容，並遵守網站規則及作品著作權。

## 📜 來源與授權

本腳本以 kaimenzzz 發佈的《ESJ Zone 整本小说导出 TXT / EPUB》v2.0.1 為基礎，加入章節選擇、可編輯的書籍資訊、封面嵌入、繁簡切換及行動裝置支援。[原始腳本](https://greasyfork.org/scripts/592759)

自 2.2.7 起，維護者擁有著作權的貢獻採用 CC BY-NC-ND 4.0。此授權允許在註明出處的條件下，非商業分享原樣發佈的內容。上游腳本與先前已依 MIT 發佈的版本繼續適用其 MIT 授權。完整的上游 MIT 授權文字附在原始碼及儲存庫的授權檔案中。[CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hant) · [授權檔案](https://github.com/Mr-233333/ESJ-Helper/blob/main/LICENSE)

OpenCC 轉換使用 `opencc-js 1.4.2`。引擎程式碼採用 MIT，內含的 OpenCC 字典採用 Apache-2.0。相關署名與授權文字列在儲存庫的授權檔案中。[opencc-js](https://github.com/nk2028/opencc-js)

## 🤖 AI 協助開發

ESJ Helper 在改版過程中使用生成式 AI 協助撰寫程式碼、排查相容性問題、編寫測試及整理文件。功能由維護者決定，並在 Android Via 及 iPadOS Safari 的 Userscripts 上實際驗證。
