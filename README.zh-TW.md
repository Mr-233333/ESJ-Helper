<div class="readme-hero" align="center">
  <h1>ESJ Helper</h1>
  <p class="hero-tagline">一鍵匯出小說全文 · TXT / EPUB</p>
  <p class="hero-screenshot">
    <img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/esj-helper-download.webp" width="780" alt="ESJ Helper 下載視窗，顯示章節範圍、原文繁簡偵測與 TXT、EPUB 匯出按鈕">
  </p>
  <p class="hero-actions">
    <a href="https://greasyfork.org/zh-TW/scripts/606727"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/greasy-fork.png" width="44%" alt="在 Greasy Fork 安裝"></a>
    <a href="https://github.com/Mr-233333/ESJ-Helper"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/github.png" width="44%" alt="在 GitHub 檢視原始碼"></a>
  </p>
  <p class="hero-meta">
    <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/CHANGELOG.md#230"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/version.png" width="105" alt="版本 2.3.0"></a>
    <a href="https://greasyfork.org/zh-TW/scripts/606727/stats"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/installs.png" width="85" alt="Greasy Fork 累計安裝量快照，點選查看即時統計"></a>
    <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/LICENSE"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/license.png" width="172" alt="查看 CC BY-NC-ND 4.0 與上游 MIT 授權"></a>
  </p>
  <p class="hero-credit"><a href="https://chatgpt.com/"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/built-with-chatgpt.png" width="132" alt="Built with ChatGPT"></a></p>
  <p class="hero-links"><a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/README.md">简体中文</a> · 繁體中文 · <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/CHANGELOG.md">Changelog</a></p>
</div>

## 安裝與使用

1. 從 [Greasy Fork](https://greasyfork.org/zh-TW/scripts/606727) 安裝腳本，並在瀏覽器登入 ESJ Zone。
2. 開啟 `www.esjzone.one` 或 `www.esjzone.cc` 的小說詳細頁面，點選書籍操作列中的 **下載**。
3. 確認書名、作者、章節範圍及繁簡設定，再選擇 **匯出 TXT** 或 **匯出 EPUB**。

## 匯出功能

| 功能 | 說明 |
| --- | --- |
| 章節範圍 | 依目錄順序填寫起始及結束章節，填入相同的數字即可匯出單章。 |
| 書名與作者 | 自動填入頁面上的資料，匯出前可自行編輯。書名也會用作檔名。 |
| 繁簡轉換 | 可指定書名、章節標題與正文的繁簡體。「不轉換」會抽讀所選章節，顯示原文的繁簡偵測結果。介面語言跟隨網站設定。 |
| EPUB | 保留篇章與子章節層級，寫入書籍資訊，並嵌入成功下載的封面與插圖。 |
| TXT | 匯出 UTF-8 純文字，插圖以文字標記。 |

## 相容性

已在 Android Via 和 iPadOS Safari 的 Userscripts 上實際使用，並通過桌面版 Chrome 的頁面與下載測試。

## 網路與使用範圍

腳本使用瀏覽器目前的登入狀態讀取章節，必要時讀取站內的繁簡字表。匯出 EPUB 時會存取頁面提供的封面與插圖網址，並在需要時使用跨網域請求下載這些圖片。

檔案由瀏覽器在本機產生。腳本沒有遙測或上傳匯出檔案的功能。請只匯出你有權儲存的內容，並遵守網站規則及作品著作權。

## 來源與授權

本腳本以 kaimenzzz 發佈的《ESJ Zone 整本小说导出 TXT / EPUB》v2.0.1 為基礎，加入章節選擇、可編輯的書籍資訊、封面嵌入、繁簡切換及行動裝置支援。[原始腳本](https://greasyfork.org/scripts/592759)

自 2.2.7 起，維護者擁有著作權的貢獻採用 CC BY-NC-ND 4.0。此授權允許在註明出處的條件下，非商業分享原樣發佈的內容。上游腳本與先前已依 MIT 發佈的版本繼續適用其 MIT 授權。完整的上游 MIT 授權文字附在原始碼及儲存庫的授權檔案中。[CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hant) · [授權檔案](https://github.com/Mr-233333/ESJ-Helper/blob/main/LICENSE)

## AI 協助開發

ESJ Helper 在改版過程中使用生成式 AI 協助撰寫程式碼、排查相容性問題、編寫測試及整理文件。功能由維護者決定，並在 Android Via 及 iPadOS Safari 的 Userscripts 上實際驗證。
