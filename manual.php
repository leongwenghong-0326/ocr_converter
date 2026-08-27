<?php
declare(strict_types=1);

/**
 * OCR Converter - User Manual
 */

$supportedLangs = ['en', 'zh'];
$lang = isset($_GET['lang']) && in_array($_GET['lang'], $supportedLangs, true)
    ? $_GET['lang']
    : 'en';

$ui = [
    'en' => [
        'page_title' => 'User Manual - OCR Converter',
        'app_name' => 'OCR Converter',
        'manual' => 'User Manual',
        'lang_en' => 'English',
        'lang_zh' => '中文',
        'back' => '← Back to OCR Converter',
        'heading' => 'User Manual',
        'intro' => 'This guide explains how to extract text from images using OCR Converter.',
    ],
    'zh' => [
        'page_title' => '使用说明 - OCR 文字识别转换器',
        'app_name' => 'OCR 文字识别转换器',
        'manual' => '使用说明',
        'lang_en' => 'English',
        'lang_zh' => '中文',
        'back' => '← 返回 OCR 转换器',
        'heading' => '使用说明',
        'intro' => '本说明介绍如何使用 OCR 文字识别转换器从图片中提取文字。',
    ],
];

$t = $ui[$lang];
?>
<!DOCTYPE html>
<html lang="<?= htmlspecialchars($lang === 'zh' ? 'zh-CN' : 'en', ENT_QUOTES, 'UTF-8') ?>">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= htmlspecialchars($t['page_title'], ENT_QUOTES, 'UTF-8') ?></title>
    <link rel="stylesheet" href="styles.css">
</head>
<body>
    <header class="site-header">
        <div class="container header-inner">
            <h1 class="logo"><?= htmlspecialchars($t['app_name'], ENT_QUOTES, 'UTF-8') ?></h1>
            <nav class="header-nav" aria-label="Main">
                <span class="nav-link" aria-current="page"><?= htmlspecialchars($t['manual'], ENT_QUOTES, 'UTF-8') ?></span>
                <div class="lang-switcher" role="group" aria-label="Language">
                    <a class="lang-btn<?= $lang === 'en' ? ' active' : '' ?>" href="?lang=en"><?= htmlspecialchars($t['lang_en'], ENT_QUOTES, 'UTF-8') ?></a>
                    <a class="lang-btn<?= $lang === 'zh' ? ' active' : '' ?>" href="?lang=zh"><?= htmlspecialchars($t['lang_zh'], ENT_QUOTES, 'UTF-8') ?></a>
                </div>
            </nav>
        </div>
    </header>

    <main class="container manual-content">
        <a class="back-link" href="index.php?lang=<?= htmlspecialchars($lang, ENT_QUOTES, 'UTF-8') ?>">
            <?= htmlspecialchars($t['back'], ENT_QUOTES, 'UTF-8') ?>
        </a>

        <article class="card">
            <h1><?= htmlspecialchars($t['heading'], ENT_QUOTES, 'UTF-8') ?></h1>
            <p><?= htmlspecialchars($t['intro'], ENT_QUOTES, 'UTF-8') ?></p>

            <?php if ($lang === 'zh'): ?>
                <h2>1. 如何选择图片</h2>
                <ol>
                    <li>点击 <strong>选择图片</strong> 按钮。</li>
                    <li>在文件对话框中选择一张图片。</li>
                    <li>选择后，文件名会显示在按钮旁边，图片预览会出现在下方。</li>
                </ol>

                <h2>2. 支持的图片格式</h2>
                <p>本应用支持以下格式：</p>
                <ul>
                    <li>JPG / JPEG</li>
                    <li>PNG</li>
                    <li>GIF</li>
                    <li>BMP</li>
                    <li>TIFF（TIF / TIFF）</li>
                    <li>WEBP</li>
                </ul>
                <p>不支持的文件类型会被拒绝，并显示错误提示。</p>

                <h2>3. 最大文件大小</h2>
                <p>单张图片最大为 <strong>10 MB</strong>。超过限制的文件无法处理。</p>

                <h2>4. 如何开始 OCR 识别</h2>
                <ol>
                    <li>选择并预览图片后，点击 <strong>开始识别</strong>。</li>
                    <li>进度条会显示当前状态（正在开始、加载 OCR、识别文字、完成）。</li>
                    <li>识别在浏览器中完成，页面不会刷新。</li>
                    <li>识别支持英文和简体中文。</li>
                    <li>可随时点击“开始识别”；若未选择图片，会显示明确的错误提示。</li>
                </ol>

                <h2>5. 如何编辑识别结果</h2>
                <p>识别完成后，文字显示在 <strong>识别结果</strong> 文本框中。您可以直接修改文字，再进行复制、打印或导出。</p>

                <h2>6. 如何复制文字</h2>
                <p>点击 <strong>复制文字</strong>，将文本框中的当前内容（含您的编辑）复制到剪贴板。</p>

                <h2>7. 如何打印文字</h2>
                <p>点击 <strong>打印</strong>，会打开打印预览。打印内容为文本框中的当前文字。</p>

                <h2>8. 如何导出为 Word</h2>
                <ol>
                    <li>确认文本框中的内容无误（可先编辑）。</li>
                    <li>点击 <strong>导出为 Word</strong>。</li>
                    <li>浏览器会下载一个安全命名的 <code>.doc</code> 文件，可用 Microsoft Word 或其他办公软件打开。</li>
                    <li>换行会被保留；导出内容经过转义，防止 HTML 或脚本注入。</li>
                </ol>

                <h2>9. 获得更好识别效果的建议</h2>
                <div class="tip-box">
                    <ul>
                        <li>使用清晰、光线充足的图片。</li>
                        <li>尽量保持文字水平，避免严重倾斜。</li>
                        <li>提高对比度：深色文字配浅色背景效果更好。</li>
                        <li>尽量使用高分辨率图片，避免模糊或过度压缩。</li>
                        <li>一次处理一页或一块文字，效果通常更好。</li>
                        <li>手写字迹可能不如印刷体准确。</li>
                        <li>首次识别需要下载 OCR 语言包，请保持网络畅通。</li>
                    </ul>
                </div>

                <h2>清除</h2>
                <p>点击 <strong>清除</strong> 可重置图片预览、文件名、识别结果和进度，以便处理下一张图片。</p>
            <?php else: ?>
                <h2>1. How to select an image</h2>
                <ol>
                    <li>Click the <strong>Choose Image</strong> button.</li>
                    <li>Pick an image file from the file dialog.</li>
                    <li>After selection, the filename appears next to the button and a preview is shown below.</li>
                </ol>

                <h2>2. Supported image formats</h2>
                <p>The application accepts:</p>
                <ul>
                    <li>JPG / JPEG</li>
                    <li>PNG</li>
                    <li>GIF</li>
                    <li>BMP</li>
                    <li>TIFF (TIF / TIFF)</li>
                    <li>WEBP</li>
                </ul>
                <p>Unsupported types are rejected with a clear error message.</p>

                <h2>3. Maximum file size</h2>
                <p>The maximum file size is <strong>10 MB</strong>. Larger files cannot be processed.</p>

                <h2>4. How to start OCR</h2>
                <ol>
                    <li>After selecting and previewing an image, click <strong>Start OCR</strong>.</li>
                    <li>The progress bar shows status (Starting, Loading OCR, Recognizing text, Complete).</li>
                    <li>OCR runs in your browser; the page does not reload.</li>
                    <li>English and Simplified Chinese are supported.</li>
                    <li>Start OCR can be clicked anytime; if no image is selected, a clear error message is shown.</li>
                </ol>

                <h2>5. How to edit the recognized text</h2>
                <p>When OCR finishes, text appears in the <strong>Recognized Text</strong> box. Edit it freely before copying, printing, or exporting.</p>

                <h2>6. How to copy the text</h2>
                <p>Click <strong>Copy Text</strong> to copy the current textarea content (including your edits) to the clipboard.</p>

                <h2>7. How to print the text</h2>
                <p>Click <strong>Print</strong> to open a print view of the current textarea content.</p>

                <h2>8. How to export to Word</h2>
                <ol>
                    <li>Review or edit the text in the textarea.</li>
                    <li>Click <strong>Export to Word</strong>.</li>
                    <li>Your browser downloads a safely named <code>.doc</code> file that opens in Microsoft Word and similar apps.</li>
                    <li>Line breaks are preserved. Content is HTML-escaped so OCR text cannot inject HTML or JavaScript.</li>
                </ol>

                <h2>9. Tips for better OCR results</h2>
                <div class="tip-box">
                    <ul>
                        <li>Use clear, well-lit images.</li>
                        <li>Keep text as horizontal as possible; avoid heavy skew.</li>
                        <li>Prefer high contrast: dark text on a light background.</li>
                        <li>Use higher-resolution images; avoid blur and heavy compression.</li>
                        <li>One page or one text block at a time usually works best.</li>
                        <li>Printed text is recognized more accurately than handwriting.</li>
                        <li>The first run may download OCR language data—keep a stable internet connection.</li>
                    </ul>
                </div>

                <h2>Clear</h2>
                <p>Click <strong>Clear</strong> to reset the image preview, filename, OCR result, and progress so you can process another image.</p>
            <?php endif; ?>
        </article>
    </main>

    <footer class="site-footer">
        <div class="container">
            <p><?= $lang === 'zh'
                ? 'OCR 在浏览器中运行，图片不会上传到服务器。'
                : 'OCR runs in your browser. Images are not uploaded to a server.' ?></p>
        </div>
    </footer>
</body>
</html>
