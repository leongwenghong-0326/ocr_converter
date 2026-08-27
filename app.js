/**
 * OCR Converter - Client application
 * Tesseract.js OCR runs entirely in the browser.
 */
(function () {
    'use strict';

    let i18n = window.OCR_I18N || {};
    let currentLang = window.OCR_LANG || 'en';
    let currentProgressKey = 'progress_idle';
    let lastMessageKey = null;
    let lastMessageType = 'info';
    const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

    const ALLOWED_EXT = new Set([
        'jpg', 'jpeg', 'png', 'gif', 'bmp', 'tif', 'tiff', 'webp'
    ]);

    const ALLOWED_MIME = new Set([
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/bmp',
        'image/x-bmp',
        'image/x-ms-bmp',
        'image/tiff',
        'image/x-tiff',
        'image/tif',
        'image/webp'
    ]);

    const els = {
        imageInput: document.getElementById('imageInput'),
        chooseBtn: document.getElementById('chooseBtn'),
        fileName: document.getElementById('fileName'),
        previewImage: document.getElementById('previewImage'),
        previewPlaceholder: document.getElementById('previewPlaceholder'),
        ocrBtn: document.getElementById('ocrBtn'),
        clearBtn: document.getElementById('clearBtn'),
        resultText: document.getElementById('resultText'),
        copyBtn: document.getElementById('copyBtn'),
        printBtn: document.getElementById('printBtn'),
        exportBtn: document.getElementById('exportBtn'),
        message: document.getElementById('message'),
        progressFill: document.getElementById('progressFill'),
        progressPercent: document.getElementById('progressPercent'),
        progressStatus: document.getElementById('progressStatus'),
        progressBar: document.getElementById('progressBar'),
        ocrEngine: document.getElementById('ocrEngine')
    };

    let selectedFile = null;
    let objectUrl = null;
    let ocrBusy = false;

    function t(key) {
        return i18n[key] || key;
    }

    function showMessage(text, type) {
        if (!els.message) return;
        els.message.hidden = false;
        els.message.textContent = text;
        els.message.className = 'message ' + (type || 'info');
        lastMessageKey = null;
        lastMessageType = type || 'info';
    }

    function showI18nMessage(key, type) {
        lastMessageKey = key;
        lastMessageType = type || 'info';
        if (!els.message) return;
        els.message.hidden = false;
        els.message.textContent = t(key);
        els.message.className = 'message ' + lastMessageType;
    }

    function hideMessage() {
        if (!els.message) return;
        els.message.hidden = true;
        els.message.textContent = '';
        els.message.className = 'message';
        lastMessageKey = null;
    }

    function setProgress(percent, statusKey) {
        const p = Math.max(0, Math.min(100, Math.round(percent)));
        if (statusKey) {
            currentProgressKey = statusKey;
        }
        if (els.progressFill) {
            els.progressFill.style.width = p + '%';
        }
        if (els.progressPercent) {
            els.progressPercent.textContent = p + '%';
        }
        if (els.progressBar) {
            els.progressBar.setAttribute('aria-valuenow', String(p));
        }
        if (els.progressStatus && currentProgressKey) {
            els.progressStatus.textContent = t(currentProgressKey);
        }
    }

    /**
     * Switch UI language without reloading (keeps image, progress, OCR result).
     */
    function applyLanguage(lang) {
        const all = window.OCR_I18N_ALL || {};
        if (!all[lang] || lang === currentLang) {
            // Still refresh active button state if same lang clicked
            if (all[lang]) {
                document.querySelectorAll('.lang-btn[data-lang]').forEach(function (btn) {
                    btn.classList.toggle('active', btn.getAttribute('data-lang') === lang);
                });
            }
            return;
        }

        currentLang = lang;
        i18n = all[lang];
        window.OCR_I18N = i18n;
        window.OCR_LANG = lang;

        document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
        document.title = t('page_title');

        document.querySelectorAll('[data-i18n]').forEach(function (el) {
            const key = el.getAttribute('data-i18n');
            if (key) el.textContent = t(key);
        });

        document.querySelectorAll('[data-i18n-option]').forEach(function (el) {
            const key = el.getAttribute('data-i18n-option');
            if (key) el.textContent = t(key);
        });

        document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
            const key = el.getAttribute('data-i18n-placeholder');
            if (key) el.setAttribute('placeholder', t(key));
        });

        document.querySelectorAll('[data-i18n-alt]').forEach(function (el) {
            const key = el.getAttribute('data-i18n-alt');
            if (key) el.setAttribute('alt', t(key));
        });

        // Filename: only translate placeholder when no file is selected
        if (els.fileName && !selectedFile) {
            els.fileName.textContent = t('no_file');
        }

        if (els.progressStatus && currentProgressKey) {
            els.progressStatus.textContent = t(currentProgressKey);
        }

        if (els.message && !els.message.hidden && lastMessageKey) {
            els.message.textContent = t(lastMessageKey);
            els.message.className = 'message ' + lastMessageType;
        }

        const manualLink = document.getElementById('manualLink');
        if (manualLink) {
            manualLink.href = 'manual.php?lang=' + encodeURIComponent(lang);
        }

        document.querySelectorAll('.lang-btn[data-lang]').forEach(function (btn) {
            btn.classList.toggle('active', btn.getAttribute('data-lang') === lang);
        });

        try {
            const url = new URL(window.location.href);
            url.searchParams.set('lang', lang);
            window.history.replaceState({}, '', url.pathname + url.search);
        } catch (e) {
            // ignore URL update errors
        }
    }

    function resetProgress() {
        setProgress(0, 'progress_idle');
    }

    /**
     * Load image from file into an HTMLImageElement.
     */
    function loadImageFromFile(file) {
        return new Promise(function (resolve, reject) {
            const img = new Image();
            const url = URL.createObjectURL(file);
            img.onload = function () {
                URL.revokeObjectURL(url);
                resolve(img);
            };
            img.onerror = function () {
                URL.revokeObjectURL(url);
                reject(new Error('Image load failed'));
            };
            img.src = url;
        });
    }

    /**
     * Whiten only long underline strokes (pixel runs), not whole rows of text.
     */
    function eraseUnderlinePixels(pixels, width, height) {
        const darkT = 100;
        for (let y = 0; y < height; y++) {
            let x = 0;
            while (x < width) {
                while (x < width && pixels[(y * width + x) * 4] >= darkT) x++;
                const start = x;
                while (x < width && pixels[(y * width + x) * 4] < darkT) x++;
                const run = x - start;
                // Long thin stroke = answer underline
                if (run >= Math.floor(width * 0.42)) {
                    let upDark = 0;
                    let downDark = 0;
                    const sample = Math.min(width, 80);
                    for (let i = 0; i < sample; i++) {
                        const sx = Math.floor((i / sample) * width);
                        if (y > 0 && pixels[((y - 1) * width + sx) * 4] < darkT) upDark++;
                        if (y + 1 < height && pixels[((y + 1) * width + sx) * 4] < darkT) downDark++;
                    }
                    // Neighbors mostly light => this row is a rule, not a text row
                    if (upDark < sample * 0.22 && downDark < sample * 0.22) {
                        for (let px = start; px < x; px++) {
                            const i = (y * width + px) * 4;
                            pixels[i] = pixels[i + 1] = pixels[i + 2] = 255;
                        }
                    }
                }
            }
        }
    }

    function cropCanvas(source, y0Ratio, y1Ratio) {
        const y0 = Math.max(0, Math.floor(source.height * y0Ratio));
        const y1 = Math.min(source.height, Math.ceil(source.height * y1Ratio));
        const h = Math.max(1, y1 - y0);
        const out = document.createElement('canvas');
        out.width = source.width;
        out.height = h;
        const ctx = out.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, out.width, out.height);
        ctx.drawImage(source, 0, y0, source.width, h, 0, 0, source.width, h);
        return out;
    }

    /**
     * Gentle preprocess: upscale + grayscale + light contrast + safe underline erase.
     */
    async function preprocessImageForOcr(file) {
        const img = await loadImageFromFile(file);
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        const longest = Math.max(img.width, img.height);
        const targetLongest = 3000;
        const scale = longest < targetLongest ? (targetLongest / longest) : 1;

        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const pixels = imageData.data;
        const width = canvas.width;
        const height = canvas.height;

        let sum = 0;
        for (let i = 0; i < pixels.length; i += 4) {
            sum += 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
        }
        const mean = sum / (width * height);
        const brighten = mean < 185 ? (205 - mean) : 0;
        const contrast = 1.18;

        for (let i = 0; i < pixels.length; i += 4) {
            let gray = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
            gray = gray + brighten;
            gray = ((gray - 128) * contrast) + 128;
            gray = Math.max(0, Math.min(255, gray));
            pixels[i] = pixels[i + 1] = pixels[i + 2] = gray;
        }

        eraseUnderlinePixels(pixels, width, height);
        ctx.putImageData(imageData, 0, 0);
        return canvas;
    }

    /**
     * True for OCR junk from blank underlines / marks (not real document text).
     * Never drop lines that contain real words.
     */
    function isNoiseLine(text, confidence) {
        const trimmed = String(text || '').trim();
        if (!trimmed) return true;

        // Keep any line with real lowercase words or Chinese
        if (/[a-z]{3,}/.test(trimmed) || /[\u4e00-\u9fff]/.test(trimmed)) return false;
        if (/\bmarks\b/i.test(trimmed)) return false;
        if (/^\d+\./.test(trimmed)) return false;

        // Pure punctuation / line junk
        if (/^[\s\-_=.~|\/\\•·`'"“”‘’*]+$/.test(trimmed)) return true;

        const compact = trimmed.replace(/\s/g, '');
        const letters = (trimmed.match(/[A-Za-z0-9\u4e00-\u9fff]/g) || []).join('');
        if (letters.length === 0) return true;

        // Short ALL-CAPS fragments from underlines: EE, ERE, BE, NL
        if (/^[A-Z|.\-_]+$/.test(compact) && compact.length <= 8) return true;

        const letterRatio = letters.length / Math.max(1, compact.length);
        if (letterRatio < 0.4 && trimmed.length <= 10) return true;
        if (typeof confidence === 'number' && confidence < 35 && letters.length < 6) return true;

        return false;
    }

    function countNumberedQuestions(text) {
        const found = new Set();
        const re = /(?:^|\n)\s*(\d+)\.\s+/g;
        let m;
        while ((m = re.exec(text)) !== null) {
            const n = parseInt(m[1], 10);
            if (n >= 1 && n <= 20) found.add(n);
        }
        return found.size;
    }

    function scoreOcrText(text) {
        if (!text) return 0;
        const letters = (text.match(/[A-Za-z0-9\u4e00-\u9fff]/g) || []).length;
        const words = (text.match(/[A-Za-z]{3,}/g) || []).length;
        const numbered = countNumberedQuestions(text);
        const marks = (text.match(/\(5 marks\)/gi) || []).length;
        const junk = (text.match(/\b(EE|ERE|BEER|NL)\b/g) || []).length;
        // Strongly prefer results that keep all numbered questions (1. 2. 3. 4.)
        return letters + words * 2 + numbered * 120 + marks * 15 - junk * 25;
    }

    function cleanRawOcrText(raw) {
        if (!raw) return '';
        return String(raw)
            .split(/\r\n|\r|\n/)
            .map(function (line) {
                return line.replace(/\s+$/, '');
            })
            .filter(function (line) {
                return !isNoiseLine(line, 100);
            })
            .map(function (line) {
                return line.replace(/^(\d+)\s+(?=[A-Za-z\u4e00-\u9fff])/, '$1. ');
            })
            .join('\n');
    }

    /**
     * Split OCR text into intro + numbered question blocks.
     */
    function splitIntoParts(text) {
        const parts = { intro: '', questions: {} };
        if (!text) return parts;

        const matches = [];
        const re = /(?:^|\n)(\d+)\.\s+/g;
        let m;
        while ((m = re.exec(text)) !== null) {
            const n = parseInt(m[1], 10);
            if (n >= 1 && n <= 20) {
                const start = m.index + (text[m.index] === '\n' ? 1 : 0);
                matches.push({ num: n, start: start });
            }
        }

        if (matches.length === 0) {
            parts.intro = text;
            return parts;
        }

        parts.intro = text.slice(0, matches[0].start).replace(/\n+$/, '');
        for (let i = 0; i < matches.length; i++) {
            const start = matches[i].start;
            const end = i + 1 < matches.length ? matches[i + 1].start : text.length;
            parts.questions[matches[i].num] = text.slice(start, end).replace(/^\n+|\n+$/g, '');
        }
        return parts;
    }

    /**
     * Stitch the best intro + best version of each question from multiple OCR passes.
     * Fixes cases where Q1–Q2 are good in one pass but Q3–Q4 are better in another.
     */
    function stitchBestParts(candidates) {
        const allParts = candidates.filter(hasMeaningfulText).map(splitIntoParts);
        if (allParts.length === 0) return '';

        let intro = '';
        let introScore = -1;
        for (let i = 0; i < allParts.length; i++) {
            const s = scoreOcrText(allParts[i].intro);
            if (s > introScore) {
                introScore = s;
                intro = allParts[i].intro;
            }
        }

        const nums = new Set();
        for (let i = 0; i < allParts.length; i++) {
            Object.keys(allParts[i].questions).forEach(function (k) {
                nums.add(parseInt(k, 10));
            });
        }

        const sorted = Array.from(nums).sort(function (a, b) { return a - b; });
        const blocks = [];

        for (let i = 0; i < sorted.length; i++) {
            const num = sorted[i];
            let best = '';
            let bestScore = -1;
            for (let j = 0; j < allParts.length; j++) {
                const q = allParts[j].questions[num] || '';
                if (!q) continue;
                const words = (q.match(/[A-Za-z]{3,}/g) || []).length;
                const startsOk = new RegExp('^\\s*' + num + '\\.').test(q) ? 80 : 0;
                const longBonus = words >= 12 ? 60 : (words >= 8 ? 25 : 0);
                const s = scoreOcrText(q) + startsOk + longBonus;
                if (s > bestScore) {
                    bestScore = s;
                    best = q;
                }
            }
            if (best) blocks.push(best);
        }

        const out = [];
        if (intro) out.push(intro);
        for (let i = 0; i < blocks.length; i++) out.push(blocks[i]);
        return out.join('\n\n');
    }

    /**
     * Rebuild text from OCR line boxes so layout matches the image.
     * Drops underline junk only — does not invent missing words.
     */
    function buildTextFromOcrData(data) {
        if (!data) return '';

        if (!data.lines || data.lines.length === 0) {
            return cleanRawOcrText(typeof data.text === 'string' ? data.text : '');
        }

        const lines = data.lines
            .filter(function (line) {
                if (!line || typeof line.text !== 'string' || line.text.length === 0) return false;
                return !isNoiseLine(line.text, line.confidence);
            })
            .map(function (line) {
                return {
                    text: line.text,
                    confidence: typeof line.confidence === 'number' ? line.confidence : 100,
                    y0: line.bbox.y0,
                    y1: line.bbox.y1,
                    x0: line.bbox.x0
                };
            })
            .sort(function (a, b) {
                const rowThreshold = Math.max(8, (a.y1 - a.y0) * 0.55);
                const dy = a.y0 - b.y0;
                if (Math.abs(dy) > rowThreshold) return dy;
                return a.x0 - b.x0;
            });

        if (lines.length === 0) {
            return cleanRawOcrText(typeof data.text === 'string' ? data.text : '');
        }

        const heights = lines.map(function (line) {
            return Math.max(1, line.y1 - line.y0);
        });
        heights.sort(function (a, b) { return a - b; });
        const medianHeight = heights[Math.floor(heights.length / 2)] || 16;

        const output = [];
        let prevBottom = null;

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            let text = line.text.replace(/\s+$/, '');
            text = text.replace(/^(\d+)\s+(?=[A-Za-z\u4e00-\u9fff])/, '$1. ');

            if (prevBottom !== null) {
                const gap = line.y0 - prevBottom;
                if (gap > medianHeight * 1.3) output.push('');
                if (gap > medianHeight * 2.2) output.push('');
            }

            output.push(text);
            prevBottom = line.y1;
        }

        const built = output.join('\n');
        const raw = cleanRawOcrText(typeof data.text === 'string' ? data.text : '');

        // Prefer whichever keeps more numbered questions / more real text
        return scoreOcrText(raw) > scoreOcrText(built) ? raw : built;
    }

    function hasMeaningfulText(text) {
        return typeof text === 'string' && text.replace(/\s/g, '').length > 0;
    }

    function pickBestText(candidates) {
        let best = '';
        let bestScore = -1;
        for (let i = 0; i < candidates.length; i++) {
            const c = candidates[i];
            if (!hasMeaningfulText(c)) continue;
            const s = scoreOcrText(c);
            if (s > bestScore) {
                bestScore = s;
                best = c;
            }
        }
        return best;
    }

    async function recognizeWithWorker(ocrImage, languages, onProgress) {
        const worker = await Tesseract.createWorker(languages, 1, {
            logger: function (m) {
                if (typeof onProgress === 'function') onProgress(m);
            }
        });

        // AUTO page segmentation reads full worksheets more reliably than single-column
        await worker.setParameters({
            tessedit_pageseg_mode: (Tesseract.PSM && Tesseract.PSM.AUTO)
                ? Tesseract.PSM.AUTO
                : '3',
            preserve_interword_spaces: '1',
            user_defined_dpi: '300'
        });

        const result = await worker.recognize(ocrImage);
        await worker.terminate();
        return buildTextFromOcrData(result.data);
    }

    function selectedEngine() {
        if (els.ocrEngine && els.ocrEngine.value === 'gemini' && window.OCR_GEMINI_ENABLED) {
            return 'gemini';
        }
        return 'browser';
    }

    function fileToBase64(file) {
        return new Promise(function (resolve, reject) {
            const reader = new FileReader();
            reader.onload = function () {
                const result = String(reader.result || '');
                const comma = result.indexOf(',');
                resolve(comma >= 0 ? result.slice(comma + 1) : result);
            };
            reader.onerror = function () {
                reject(new Error('Failed to read image'));
            };
            reader.readAsDataURL(file);
        });
    }

    function normalizeMime(file) {
        const type = (file && file.type) ? file.type.toLowerCase() : '';
        if (type === 'image/jpg') return 'image/jpeg';
        if (type) return type;
        const ext = getExtension(file.name);
        const map = {
            jpg: 'image/jpeg',
            jpeg: 'image/jpeg',
            png: 'image/png',
            gif: 'image/gif',
            bmp: 'image/bmp',
            tif: 'image/tiff',
            tiff: 'image/tiff',
            webp: 'image/webp'
        };
        return map[ext] || 'image/jpeg';
    }

    /**
     * Gemini Vision OCR via local PHP API (API key never exposed in browser).
     */
    async function recognizeWithGemini(file) {
        setProgress(20, 'progress_gemini');
        const base64 = await fileToBase64(file);
        setProgress(45, 'progress_gemini');

        const response = await fetch('api/gemini-ocr.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                mime: normalizeMime(file),
                image: base64
            })
        });

        setProgress(80, 'progress_recognizing');
        const data = await response.json().catch(function () { return null; });

        if (!response.ok || !data || data.ok !== true) {
            const errMsg = (data && data.error) ? data.error : t('err_gemini_failed');
            if (errMsg === 'no_text') {
                const noTextErr = new Error('no_text');
                noTextErr.code = 'no_text';
                throw noTextErr;
            }
            const failErr = new Error(errMsg);
            failErr.code = 'gemini_failed';
            throw failErr;
        }

        return typeof data.text === 'string' ? data.text : '';
    }

    async function recognizeWithTesseract(file) {
        if (typeof Tesseract === 'undefined') {
            throw new Error(t('err_ocr_failed'));
        }

        setProgress(5, 'progress_loading');
        const ocrImage = await preprocessImageForOcr(file);
        const bottomImage = cropCanvas(ocrImage, 0.42, 1);
        setProgress(12, 'progress_loading');

        const candidates = [];

        candidates.push(await recognizeWithWorker(ocrImage, 'eng', function (m) {
            if (!m || !m.status) return;
            if (m.status === 'loading tesseract core' || m.status === 'initializing tesseract' || m.status === 'loading language traineddata') {
                const prog = typeof m.progress === 'number' ? m.progress : 0;
                setProgress(12 + prog * 10, 'progress_loading');
            } else if (m.status === 'initializing api') {
                setProgress(26, 'progress_loading');
            } else if (m.status === 'recognizing text') {
                const prog = typeof m.progress === 'number' ? m.progress : 0;
                setProgress(28 + prog * 18, 'progress_recognizing');
            }
        }));

        setProgress(48, 'progress_recognizing');
        candidates.push(await recognizeWithWorker(bottomImage, 'eng', function (m) {
            if (!m || !m.status) return;
            if (m.status === 'recognizing text') {
                const prog = typeof m.progress === 'number' ? m.progress : 0;
                setProgress(48 + prog * 16, 'progress_recognizing');
            }
        }));

        setProgress(66, 'progress_recognizing');
        candidates.push(await recognizeWithWorker(file, 'eng', function (m) {
            if (!m || !m.status) return;
            if (m.status === 'recognizing text') {
                const prog = typeof m.progress === 'number' ? m.progress : 0;
                setProgress(66 + prog * 12, 'progress_recognizing');
            }
        }));

        setProgress(80, 'progress_recognizing');
        candidates.push(await recognizeWithWorker(ocrImage, 'eng+chi_sim', function (m) {
            if (!m || !m.status) return;
            if (m.status === 'loading language traineddata' || m.status === 'initializing api') {
                setProgress(82, 'progress_loading');
            } else if (m.status === 'recognizing text') {
                const prog = typeof m.progress === 'number' ? m.progress : 0;
                setProgress(84 + prog * 12, 'progress_recognizing');
            }
        }));

        const stitched = stitchBestParts(candidates);
        const singleBest = pickBestText(candidates);
        return scoreOcrText(stitched) >= scoreOcrText(singleBest) ? stitched : singleBest;
    }

    function getExtension(filename) {
        const parts = String(filename || '').toLowerCase().split('.');
        if (parts.length < 2) return '';
        return parts.pop() || '';
    }

    function isAllowedFile(file) {
        if (!file) return false;
        const ext = getExtension(file.name);
        if (!ALLOWED_EXT.has(ext)) return false;
        // Extension is always required. When the browser reports a MIME type, it must be allowed.
        // (Some browsers leave type empty for certain formats such as TIFF.)
        if (file.type && !ALLOWED_MIME.has(file.type)) {
            return false;
        }
        return true;
    }

    function revokePreviewUrl() {
        if (objectUrl) {
            URL.revokeObjectURL(objectUrl);
            objectUrl = null;
        }
    }

    function clearAll(showOk) {
        selectedFile = null;
        ocrBusy = false;
        if (els.imageInput) els.imageInput.value = '';
        if (els.fileName) els.fileName.textContent = t('no_file');
        if (els.previewImage) {
            els.previewImage.hidden = true;
            els.previewImage.removeAttribute('src');
        }
        if (els.previewPlaceholder) els.previewPlaceholder.hidden = false;
        if (els.resultText) els.resultText.value = '';
        if (els.ocrBtn) els.ocrBtn.disabled = false;
        if (els.chooseBtn) els.chooseBtn.disabled = false;
        if (els.clearBtn) els.clearBtn.disabled = false;
        revokePreviewUrl();
        resetProgress();
        if (showOk) {
            showI18nMessage('ok_cleared', 'success');
        } else {
            hideMessage();
        }
    }

    function handleFileSelect(file) {
        hideMessage();

        if (!file) {
            showI18nMessage('err_no_image', 'error');
            return;
        }

        if (!isAllowedFile(file)) {
            showI18nMessage('err_unsupported', 'error');
            if (els.imageInput) els.imageInput.value = '';
            return;
        }

        if (file.size > MAX_BYTES) {
            showI18nMessage('err_too_large', 'error');
            if (els.imageInput) els.imageInput.value = '';
            return;
        }

        selectedFile = file;
        revokePreviewUrl();
        objectUrl = URL.createObjectURL(file);

        if (els.fileName) els.fileName.textContent = file.name;
        if (els.previewImage) {
            els.previewImage.src = objectUrl;
            els.previewImage.hidden = false;
        }
        if (els.previewPlaceholder) els.previewPlaceholder.hidden = true;
        if (els.resultText) els.resultText.value = '';
        resetProgress();
    }

    async function runOcr() {
        if (ocrBusy) return;

        if (!selectedFile) {
            showI18nMessage('err_no_image', 'error');
            return;
        }

        // Re-validate before processing (extension, MIME, size)
        if (!isAllowedFile(selectedFile)) {
            showI18nMessage('err_unsupported', 'error');
            return;
        }

        if (selectedFile.size > MAX_BYTES) {
            showI18nMessage('err_too_large', 'error');
            return;
        }

        const engine = selectedEngine();
        if (engine === 'browser' && typeof Tesseract === 'undefined') {
            showI18nMessage('err_ocr_failed', 'error');
            return;
        }

        ocrBusy = true;
        if (els.ocrBtn) els.ocrBtn.disabled = true;
        if (els.chooseBtn) els.chooseBtn.disabled = true;
        if (els.clearBtn) els.clearBtn.disabled = true;
        hideMessage();
        setProgress(2, 'progress_starting');

        try {
            const text = engine === 'gemini'
                ? await recognizeWithGemini(selectedFile)
                : await recognizeWithTesseract(selectedFile);

            setProgress(100, 'progress_complete');

            if (!hasMeaningfulText(text)) {
                if (els.resultText) els.resultText.value = '';
                showI18nMessage('err_no_text', 'warning');
            } else {
                if (els.resultText) els.resultText.value = text;
                showI18nMessage('ok_ocr_done', 'success');
            }
        } catch (err) {
            console.error('OCR error:', err);
            setProgress(0, 'progress_idle');
            if (err && err.code === 'no_text') {
                showI18nMessage('err_no_text', 'warning');
            } else if (engine === 'gemini') {
                showMessage((err && err.message) ? err.message : t('err_gemini_failed'), 'error');
            } else {
                showI18nMessage('err_ocr_failed', 'error');
            }
        } finally {
            ocrBusy = false;
            if (els.chooseBtn) els.chooseBtn.disabled = false;
            if (els.clearBtn) els.clearBtn.disabled = false;
            if (els.ocrBtn) els.ocrBtn.disabled = false;
        }
    }

    function getResultText() {
        return els.resultText ? els.resultText.value : '';
    }

    async function copyText() {
        const text = getResultText();
        if (!text.trim()) {
            showI18nMessage('err_copy_empty', 'warning');
            return;
        }

        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
            } else {
                // Fallback for older browsers
                els.resultText.focus();
                els.resultText.select();
                const ok = document.execCommand('copy');
                if (!ok) throw new Error('copy failed');
                window.getSelection().removeAllRanges();
            }
            showI18nMessage('ok_copied', 'success');
        } catch (e) {
            showI18nMessage('err_copy_failed', 'error');
        }
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function printText() {
        const text = getResultText();
        if (!text.trim()) {
            showI18nMessage('err_print_empty', 'warning');
            return;
        }

        const title = escapeHtml(t('print_title'));
        // Keep real line breaks; CSS white-space: pre-wrap handles layout
        const body = escapeHtml(text);
        const html =
            '<!DOCTYPE html><html><head><meta charset="UTF-8">' +
            '<meta name="viewport" content="width=device-width, initial-scale=1">' +
            '<title>' + title + '</title>' +
            '<style>' +
            '@page{margin:15mm;}' +
            'html,body{margin:0;padding:0;width:100%;background:#fff;color:#000;}' +
            'body{font-family:"Segoe UI",Arial,"Noto Sans SC","Microsoft YaHei",sans-serif;' +
            'font-size:12pt;line-height:1.55;padding:12mm;box-sizing:border-box;}' +
            'h1{font-size:16pt;margin:0 0 14px;font-weight:700;}' +
            '.content{white-space:pre-wrap;word-wrap:break-word;overflow-wrap:anywhere;' +
            'width:100%;max-width:100%;}' +
            '</style></head><body>' +
            '<h1>' + title + '</h1>' +
            '<div class="content">' + body + '</div>' +
            '<script>window.onload=function(){window.focus();setTimeout(function(){window.print();},50);};<\/script>' +
            '</body></html>';

        // Do not use noopener/width/height here — they make print preview a narrow strip
        const win = window.open('', '_blank');
        if (win) {
            win.document.open();
            win.document.write(html);
            win.document.close();
            return;
        }

        // Popup blocked: print via a temporary iframe (full page width)
        const iframe = document.createElement('iframe');
        iframe.setAttribute('aria-hidden', 'true');
        iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
        document.body.appendChild(iframe);
        const doc = iframe.contentDocument || iframe.contentWindow.document;
        doc.open();
        doc.write(html);
        doc.close();
        setTimeout(function () {
            try {
                iframe.contentWindow.focus();
                iframe.contentWindow.print();
            } finally {
                setTimeout(function () {
                    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
                }, 1000);
            }
        }, 100);
    }

    function safeExportFilename() {
        const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        return 'ocr-result-' + stamp + '.doc';
    }

    /**
     * Export as Word-compatible .doc (HTML Word format).
     * Escapes all OCR/user text so HTML/JS cannot be injected.
     */
    function exportWord() {
        const text = getResultText();
        if (!text.trim()) {
            showI18nMessage('err_export_empty', 'warning');
            return;
        }

        const title = escapeHtml(t('print_title'));
        const paragraphs = text.split(/\r\n|\r|\n/).map(function (line) {
            const safe = escapeHtml(line);
            // Preserve empty lines
            return '<p>' + (safe === '' ? '&nbsp;' : safe) + '</p>';
        }).join('');

        const html =
            '<html xmlns:o="urn:schemas-microsoft-com:office:office" ' +
            'xmlns:w="urn:schemas-microsoft-com:office:word" ' +
            'xmlns="http://www.w3.org/TR/REC-html40">' +
            '<head><meta charset="utf-8">' +
            '<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View></w:WordDocument></xml><![endif]-->' +
            '<title>' + title + '</title>' +
            '<style>body{font-family:Calibri,Arial,sans-serif;font-size:12pt;}' +
            'p{margin:0 0 8pt;line-height:1.5;}</style>' +
            '</head><body>' +
            '<h1>' + title + '</h1>' +
            paragraphs +
            '</body></html>';

        const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = safeExportFilename();
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () {
            URL.revokeObjectURL(url);
        }, 1000);

        showI18nMessage('ok_exported', 'success');
    }

    function bindEvents() {
        if (els.chooseBtn && els.imageInput) {
            els.chooseBtn.addEventListener('click', function () {
                if (ocrBusy) return;
                els.imageInput.click();
            });
        }

        if (els.imageInput) {
            els.imageInput.addEventListener('change', function () {
                const file = els.imageInput.files && els.imageInput.files[0];
                handleFileSelect(file || null);
            });
        }

        if (els.ocrBtn) {
            els.ocrBtn.addEventListener('click', function () {
                runOcr();
            });
        }

        if (els.clearBtn) {
            els.clearBtn.addEventListener('click', function () {
                if (ocrBusy) return;
                clearAll(true);
            });
        }

        if (els.copyBtn) {
            els.copyBtn.addEventListener('click', function () {
                copyText();
            });
        }

        if (els.printBtn) {
            els.printBtn.addEventListener('click', function () {
                printText();
            });
        }

        if (els.exportBtn) {
            els.exportBtn.addEventListener('click', function () {
                exportWord();
            });
        }

        document.querySelectorAll('.lang-btn[data-lang]').forEach(function (btn) {
            btn.addEventListener('click', function (e) {
                e.preventDefault();
                applyLanguage(btn.getAttribute('data-lang'));
            });
        });
    }

    function init() {
        bindEvents();
        resetProgress();
        // Start OCR stays enabled so clicking with no image shows a clear error (validation).
        if (els.ocrBtn) els.ocrBtn.disabled = false;
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
