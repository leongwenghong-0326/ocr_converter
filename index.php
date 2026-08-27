<?php
declare(strict_types=1);

/**
 * OCR Converter - Main Page
 * Language: ?lang=en | ?lang=zh
 */

$supportedLangs = ['en', 'zh'];
$lang = isset($_GET['lang']) && in_array($_GET['lang'], $supportedLangs, true)
    ? $_GET['lang']
    : 'en';

$translations = [
    'en' => [
        'page_title' => 'OCR Converter',
        'app_name' => 'OCR Converter',
        'manual' => 'User Manual',
        'lang_en' => 'English',
        'lang_zh' => '中文',
        'upload_title' => 'Upload Image',
        'choose_image' => 'Choose Image',
        'no_file' => 'No file selected',
        'start_ocr' => 'Start OCR',
        'clear' => 'Clear',
        'preview_alt' => 'Image preview',
        'preview_placeholder' => 'Image preview will appear here',
        'progress_label' => 'OCR Progress',
        'result_title' => 'Recognized Text',
        'result_placeholder' => 'Recognized text will appear here. You can edit it before copying, printing, or exporting.',
        'copy' => 'Copy Text',
        'print' => 'Print',
        'export_word' => 'Export to Word',
        'footer' => 'Choose Gemini AI for best accuracy, or Browser OCR (offline). API keys stay on the server.',
        'engine_label' => 'OCR Engine',
        'engine_gemini' => 'Gemini AI (recommended)',
        'engine_browser' => 'Browser OCR (Tesseract)',
        'progress_gemini' => 'Sending image to Gemini AI…',
        // JS messages
        'err_no_image' => 'Please select an image before starting OCR.',
        'err_unsupported' => 'Unsupported file type. Please use JPG, JPEG, PNG, GIF, BMP, TIFF, or WEBP.',
        'err_too_large' => 'File is larger than 10 MB. Please choose a smaller image.',
        'err_ocr_failed' => 'OCR failed. Please try another image or check your connection.',
        'err_gemini_failed' => 'Gemini OCR failed. Check your API key, PHP cURL, and internet connection.',
        'err_no_text' => 'No text was detected in the image.',
        'err_copy_empty' => 'There is no text to copy.',
        'err_print_empty' => 'There is no text to print.',
        'err_export_empty' => 'There is no text to export.',
        'err_copy_failed' => 'Could not copy text. Please select and copy manually.',
        'ok_copied' => 'Text copied to clipboard.',
        'ok_exported' => 'Word document exported successfully.',
        'ok_cleared' => 'Cleared. Ready for a new image.',
        'ok_ocr_done' => 'OCR completed successfully.',
        'progress_starting' => 'Starting…',
        'progress_loading' => 'Loading OCR…',
        'progress_recognizing' => 'Recognizing text…',
        'progress_complete' => 'Complete',
        'progress_idle' => 'Waiting…',
        'status_ready' => 'Ready',
        'print_title' => 'OCR Result',
    ],
    'zh' => [
        'page_title' => 'OCR 文字识别转换器',
        'app_name' => 'OCR 文字识别转换器',
        'manual' => '使用说明',
        'lang_en' => 'English',
        'lang_zh' => '中文',
        'upload_title' => '上传图片',
        'choose_image' => '选择图片',
        'no_file' => '未选择文件',
        'start_ocr' => '开始识别',
        'clear' => '清除',
        'preview_alt' => '图片预览',
        'preview_placeholder' => '图片预览将显示在这里',
        'progress_label' => '识别进度',
        'result_title' => '识别结果',
        'result_placeholder' => '识别出的文字将显示在这里。导出前可编辑。',
        'copy' => '复制文字',
        'print' => '打印',
        'export_word' => '导出为 Word',
        'footer' => '推荐使用 Gemini AI 获得更准确结果；也可使用浏览器 OCR（离线）。API 密钥只保存在服务器。',
        'engine_label' => '识别引擎',
        'engine_gemini' => 'Gemini AI（推荐）',
        'engine_browser' => '浏览器 OCR（Tesseract）',
        'progress_gemini' => '正在发送图片到 Gemini AI…',
        'err_no_image' => '请先选择图片再开始识别。',
        'err_unsupported' => '不支持的文件类型。请使用 JPG、JPEG、PNG、GIF、BMP、TIFF 或 WEBP。',
        'err_too_large' => '文件超过 10 MB，请选择更小的图片。',
        'err_ocr_failed' => '识别失败。请换一张图片或检查网络连接。',
        'err_gemini_failed' => 'Gemini 识别失败。请检查 API 密钥、PHP cURL 和网络连接。',
        'err_no_text' => '图片中未检测到文字。',
        'err_copy_empty' => '没有可复制的文字。',
        'err_print_empty' => '没有可打印的文字。',
        'err_export_empty' => '没有可导出的文字。',
        'err_copy_failed' => '无法复制文字，请手动选择并复制。',
        'ok_copied' => '文字已复制到剪贴板。',
        'ok_exported' => 'Word 文档导出成功。',
        'ok_cleared' => '已清除，可以重新选择图片。',
        'ok_ocr_done' => '识别完成。',
        'progress_starting' => '正在开始…',
        'progress_loading' => '正在加载 OCR…',
        'progress_recognizing' => '正在识别文字…',
        'progress_complete' => '完成',
        'progress_idle' => '等待中…',
        'status_ready' => '就绪',
        'print_title' => 'OCR 识别结果',
    ],
];

$t = $translations[$lang];
$i18nAllJson = json_encode($translations, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);

$geminiEnabled = false;
$geminiConfigPath = __DIR__ . DIRECTORY_SEPARATOR . 'config' . DIRECTORY_SEPARATOR . 'gemini.php';
if (is_file($geminiConfigPath)) {
    $geminiConfig = require $geminiConfigPath;
    if (
        is_array($geminiConfig)
        && !empty($geminiConfig['enabled'])
        && !empty($geminiConfig['api_key'])
        && $geminiConfig['api_key'] !== 'YOUR_GEMINI_API_KEY_HERE'
    ) {
        $geminiEnabled = true;
    }
}
?>
<!DOCTYPE html>
<html lang="<?= htmlspecialchars($lang === 'zh' ? 'zh-CN' : 'en', ENT_QUOTES, 'UTF-8') ?>">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="OCR Converter - Extract text from images in the browser">
    <title><?= htmlspecialchars($t['page_title'], ENT_QUOTES, 'UTF-8') ?></title>
    <link rel="stylesheet" href="styles.css">
</head>
<body>
    <header class="site-header">
        <div class="container header-inner">
            <h1 class="logo" data-i18n="app_name"><?= htmlspecialchars($t['app_name'], ENT_QUOTES, 'UTF-8') ?></h1>
            <nav class="header-nav" aria-label="Main">
                <a class="nav-link" id="manualLink" href="manual.php?lang=<?= htmlspecialchars($lang, ENT_QUOTES, 'UTF-8') ?>" data-i18n="manual">
                    <?= htmlspecialchars($t['manual'], ENT_QUOTES, 'UTF-8') ?>
                </a>
                <div class="lang-switcher" role="group" aria-label="Language">
                    <button type="button" class="lang-btn<?= $lang === 'en' ? ' active' : '' ?>" data-lang="en" data-i18n="lang_en"><?= htmlspecialchars($t['lang_en'], ENT_QUOTES, 'UTF-8') ?></button>
                    <button type="button" class="lang-btn<?= $lang === 'zh' ? ' active' : '' ?>" data-lang="zh" data-i18n="lang_zh"><?= htmlspecialchars($t['lang_zh'], ENT_QUOTES, 'UTF-8') ?></button>
                </div>
            </nav>
        </div>
    </header>

    <main class="container main-content">
        <div id="message" class="message" role="status" aria-live="polite" hidden></div>

        <section class="card" aria-labelledby="upload-title">
            <h2 id="upload-title" class="card-title" data-i18n="upload_title"><?= htmlspecialchars($t['upload_title'], ENT_QUOTES, 'UTF-8') ?></h2>

            <div class="engine-row">
                <label for="ocrEngine" class="engine-label" data-i18n="engine_label"><?= htmlspecialchars($t['engine_label'], ENT_QUOTES, 'UTF-8') ?></label>
                <select id="ocrEngine" class="engine-select">
                    <?php if ($geminiEnabled): ?>
                        <option value="gemini" selected data-i18n-option="engine_gemini"><?= htmlspecialchars($t['engine_gemini'], ENT_QUOTES, 'UTF-8') ?></option>
                        <option value="browser" data-i18n-option="engine_browser"><?= htmlspecialchars($t['engine_browser'], ENT_QUOTES, 'UTF-8') ?></option>
                    <?php else: ?>
                        <option value="browser" selected data-i18n-option="engine_browser"><?= htmlspecialchars($t['engine_browser'], ENT_QUOTES, 'UTF-8') ?></option>
                    <?php endif; ?>
                </select>
            </div>

            <div class="upload-controls">
                <input
                    type="file"
                    id="imageInput"
                    accept=".jpg,.jpeg,.png,.gif,.bmp,.tif,.tiff,.webp,image/jpeg,image/png,image/gif,image/bmp,image/tiff,image/webp"
                    hidden
                >
                <button type="button" id="chooseBtn" class="btn btn-primary" data-i18n="choose_image">
                    <?= htmlspecialchars($t['choose_image'], ENT_QUOTES, 'UTF-8') ?>
                </button>
                <span id="fileName" class="file-name" data-i18n-file="no_file"><?= htmlspecialchars($t['no_file'], ENT_QUOTES, 'UTF-8') ?></span>
            </div>

            <div class="preview-wrap">
                <img id="previewImage" class="preview-image" alt="<?= htmlspecialchars($t['preview_alt'], ENT_QUOTES, 'UTF-8') ?>" data-i18n-alt="preview_alt" hidden>
                <p id="previewPlaceholder" class="preview-placeholder" data-i18n="preview_placeholder"><?= htmlspecialchars($t['preview_placeholder'], ENT_QUOTES, 'UTF-8') ?></p>
            </div>

            <div class="action-row">
                <button type="button" id="ocrBtn" class="btn btn-success" data-i18n="start_ocr">
                    <?= htmlspecialchars($t['start_ocr'], ENT_QUOTES, 'UTF-8') ?>
                </button>
                <button type="button" id="clearBtn" class="btn btn-secondary" data-i18n="clear">
                    <?= htmlspecialchars($t['clear'], ENT_QUOTES, 'UTF-8') ?>
                </button>
            </div>

            <div class="progress-block" aria-labelledby="progress-label">
                <div class="progress-header">
                    <span id="progress-label" data-i18n="progress_label"><?= htmlspecialchars($t['progress_label'], ENT_QUOTES, 'UTF-8') ?></span>
                    <span id="progressStatus" data-progress-status><?= htmlspecialchars($t['progress_idle'], ENT_QUOTES, 'UTF-8') ?></span>
                </div>
                <div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="progressBar">
                    <div id="progressFill" class="progress-fill" style="width: 0%"></div>
                </div>
                <span id="progressPercent" class="progress-percent">0%</span>
            </div>
        </section>

        <section class="card" aria-labelledby="result-title">
            <h2 id="result-title" class="card-title" data-i18n="result_title"><?= htmlspecialchars($t['result_title'], ENT_QUOTES, 'UTF-8') ?></h2>
            <label for="resultText" class="sr-only" data-i18n="result_title"><?= htmlspecialchars($t['result_title'], ENT_QUOTES, 'UTF-8') ?></label>
            <textarea
                id="resultText"
                class="result-textarea"
                rows="12"
                placeholder="<?= htmlspecialchars($t['result_placeholder'], ENT_QUOTES, 'UTF-8') ?>"
                data-i18n-placeholder="result_placeholder"
            ></textarea>
            <div class="action-row result-actions">
                <button type="button" id="copyBtn" class="btn btn-primary" data-i18n="copy">
                    <?= htmlspecialchars($t['copy'], ENT_QUOTES, 'UTF-8') ?>
                </button>
                <button type="button" id="printBtn" class="btn btn-primary" data-i18n="print">
                    <?= htmlspecialchars($t['print'], ENT_QUOTES, 'UTF-8') ?>
                </button>
                <button type="button" id="exportBtn" class="btn btn-primary" data-i18n="export_word">
                    <?= htmlspecialchars($t['export_word'], ENT_QUOTES, 'UTF-8') ?>
                </button>
            </div>
        </section>
    </main>

    <footer class="site-footer">
        <div class="container">
            <p data-i18n="footer"><?= htmlspecialchars($t['footer'], ENT_QUOTES, 'UTF-8') ?></p>
        </div>
    </footer>

    <script>
        window.OCR_I18N_ALL = <?= $i18nAllJson ?>;
        window.OCR_I18N = window.OCR_I18N_ALL[<?= json_encode($lang, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>] || window.OCR_I18N_ALL.en;
        window.OCR_LANG = <?= json_encode($lang, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;
        window.OCR_GEMINI_ENABLED = <?= $geminiEnabled ? 'true' : 'false' ?>;
    </script>
    <script src="https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js"></script>
    <script src="app.js"></script>
</body>
</html>
