# OCR Converter

Browser-based image-to-text tool using **Tesseract.js**. Extract English or Simplified Chinese text from images, edit the result, then copy, print, or export to Word.

Built with PHP 8+, HTML5, CSS3, and vanilla JavaScript. No Laravel, no database, no Bootstrap.

## Screenshots

| Main page | User Manual |
|:---:|:---:|
| ![Main page](docs/screenshots/01-main.png) | ![User Manual](docs/screenshots/02-manual.png) |

## 快速开始（XAMPP）

1. 把项目放在 `C:\xampp\htdocs\ocr_converter`
2. 启动 XAMPP 的 **Apache**（不需要 MySQL）
3. 打开 http://localhost/ocr_converter/
4. 点击 **Choose Image** 选择图片，预览后点 **Start OCR**
5. 识别完成后可编辑文字，再 **Copy Text** / **Print** / **Export to Word**
6. 右上角可切换 English / 中文；详细说明见 **User Manual**

首次识别需要从 CDN 加载 Tesseract.js 语言包，请保持网络畅通。

## Features

- Choose an image and preview it before OCR
- Client-side OCR with **Tesseract.js** (no image upload to an OCR server)
- Languages: **English** + **Simplified Chinese**
- Live progress bar (Starting → Loading OCR → Recognizing → Complete)
- Editable recognized text
- Copy to clipboard, print, and export as Word-compatible `.doc`
- Clear / reset image, preview, result, and progress
- File validation: type, extension, max **10 MB**
- Bilingual UI: English / 中文 (`?lang=en` / `?lang=zh`)
- Built-in user manual (`manual.php`)
- Responsive layout for desktop, tablet, and phone

## Folder structure

```
ocr_converter/
├── index.php                 Main page (UI + language strings)
├── manual.php                User manual (EN / ZH)
├── app.js                    Validation, OCR, copy / print / export
├── styles.css                Responsive styles (no CSS framework)
├── api/gemini-ocr.php        Gemini Vision OCR endpoint
├── config/                   Gemini API config (private)
├── docs/screenshots/         README screenshots
├── LICENSE
└── README.md                 This file
```

## 1. XAMPP setup

1. Copy this folder to `C:\xampp\htdocs\ocr_converter`
2. Start **Apache** in XAMPP Control Panel
3. Open: http://localhost/ocr_converter/
4. Or open directly: http://localhost/ocr_converter/index.php

No database, Composer, or special PHP extensions are required for the main flow. Only Apache + a modern browser are needed.

### cPanel / shared hosting

1. Upload all five project files to a public folder (for example `public_html/ocr_converter`)
2. Visit `https://your-domain.com/ocr_converter/`

## 2. How to use (workflow)

**Choose Image → Preview → Start OCR → Review / Edit → Copy / Print / Export**

1. Click **Choose Image** and pick a supported file
2. Confirm the filename and preview
3. Click **Start OCR** and wait for the progress bar to finish
4. Edit the text in the result box if needed
5. Use **Copy Text**, **Print**, or **Export to Word**
6. Click **Clear** to reset and process another image

If you click **Start OCR** with no image selected, the app shows an error instead of running OCR.

## 3. Supported images

| Format | Extensions |
|--------|------------|
| JPEG   | `.jpg`, `.jpeg` |
| PNG    | `.png` |
| GIF    | `.gif` |
| BMP    | `.bmp` |
| TIFF   | `.tif`, `.tiff` |
| WEBP   | `.webp` |

**Maximum size:** 10 MB

Clear errors are shown when:

- No image is selected
- The file type is not supported
- The file is larger than 10 MB
- OCR fails
- No text is detected

## 4. Gemini AI OCR (recommended for photos)

Tesseract is free/offline but can miss text on phone photos with answer lines.  
**Gemini Vision** is much more accurate for worksheets like yours.

1. Get an API key: https://aistudio.google.com/apikey
2. Copy `config/gemini.example.php` → `config/gemini.php`
3. Put your key in `config/gemini.php`
4. Make sure PHP **cURL** is enabled in `php.ini` (`extension=curl`)
5. On the main page, choose **Gemini AI (recommended)** → Start OCR

The API key stays in `config/gemini.php` on the server (blocked by `.htaccess`). It is **not** exposed in JavaScript.

Browser OCR (Tesseract) remains available as a fallback (no API key needed).

## 5. Language switching

| Language | URL |
|----------|-----|
| English | `index.php?lang=en` |
| 简体中文 | `index.php?lang=zh` |

The same `lang` parameter works on `manual.php`.

Examples:

- http://localhost/ocr_converter/?lang=en
- http://localhost/ocr_converter/?lang=zh
- http://localhost/ocr_converter/manual.php?lang=zh

## 5. Word export

**Export to Word** downloads a safely named `.doc` file (HTML Word format) that opens in Microsoft Word and similar apps.

- Line breaks are preserved
- OCR / edited text is HTML-escaped (no script injection)
- Export uses the current textarea content, including your edits

A full `.docx` library is not used, so the app ships a simple Word-compatible `.doc` export instead.

## 6. Tips for better OCR

- Use clear, well-lit images with high contrast
- Keep text as horizontal as possible
- Prefer printed text over handwriting
- Avoid heavy blur or compression
- First run downloads language data — keep a stable internet connection

More tips are in **User Manual** (`manual.php`).

## System flow

1. User selects an image in the browser
2. File type, extension, and size are validated locally
3. Preview is shown with a temporary object URL (not uploaded to your PHP server)
4. Tesseract.js runs OCR in the browser (`eng+chi_sim`)
5. Progress updates without reloading the page
6. Recognized text appears in an editable textarea
7. User copies, prints, or exports the current text

## Security notes

- OCR runs entirely in the browser; images are not sent to an external OCR API
- Images are not stored permanently on the server
- File type, extension, and size are validated before OCR
- Word export escapes HTML / JavaScript from the text
- No API keys or secrets are required
- No database credentials to manage

## Requirements

- PHP 8+ hosting (XAMPP, cPanel, or similar)
- Modern browser with JavaScript enabled
- Internet access on first use (Tesseract.js + language traineddata from CDN)

## License

This project is licensed under the [MIT License](LICENSE).
