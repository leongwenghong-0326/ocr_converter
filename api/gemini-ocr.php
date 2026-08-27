<?php
declare(strict_types=1);

/**
 * Gemini Vision OCR endpoint.
 * Receives a base64 image from the browser and returns extracted text.
 * The API key stays on the server — never sent to the browser.
 */

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
    exit;
}

$configPath = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'config' . DIRECTORY_SEPARATOR . 'gemini.php';
if (!is_file($configPath)) {
    http_response_code(503);
    echo json_encode(['ok' => false, 'error' => 'Gemini is not configured. Copy config/gemini.example.php to config/gemini.php.']);
    exit;
}

/** @var array{enabled?:bool,api_key?:string,model?:string} $config */
$config = require $configPath;

if (empty($config['enabled']) || empty($config['api_key']) || $config['api_key'] === 'YOUR_GEMINI_API_KEY_HERE') {
    http_response_code(503);
    echo json_encode(['ok' => false, 'error' => 'Gemini API key is missing or disabled.']);
    exit;
}

$raw = file_get_contents('php://input');
$payload = json_decode($raw ?: '', true);
if (!is_array($payload)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Invalid JSON body.']);
    exit;
}

$mime = isset($payload['mime']) ? strtolower(trim((string) $payload['mime'])) : '';
$base64 = isset($payload['image']) ? preg_replace('/\s+/', '', (string) $payload['image']) : '';

$allowedMime = [
    'image/jpeg' => true,
    'image/png' => true,
    'image/gif' => true,
    'image/webp' => true,
    'image/bmp' => true,
    'image/tiff' => true,
];

if ($mime === 'image/jpg') {
    $mime = 'image/jpeg';
}

if ($base64 === '' || $mime === '' || !isset($allowedMime[$mime])) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Unsupported or missing image data.']);
    exit;
}

// Rough size check on base64 (~10 MB decoded)
$approxBytes = (int) (strlen($base64) * 0.75);
if ($approxBytes > 10 * 1024 * 1024) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Image is larger than 10 MB.']);
    exit;
}

$binary = base64_decode($base64, true);
if ($binary === false || $binary === '') {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Invalid base64 image data.']);
    exit;
}

$model = !empty($config['model']) ? (string) $config['model'] : 'gemini-3.6-flash';
$apiKey = (string) $config['api_key'];

$prompt = <<<'PROMPT'
Extract ALL visible printed text from this image exactly as it appears.

Rules:
- Keep every word, number, symbol, and punctuation exactly the same
- Preserve line breaks and paragraph structure
- Do NOT translate, summarize, correct, or rewrite anything
- Do NOT add titles, explanations, markdown, or comments
- Ignore blank answer underlines / empty writing lines
- Include question numbers like "1." "2." and labels like "(5 marks)"
- Output plain text only
PROMPT;

$requestBody = [
    'contents' => [[
        'parts' => [
            ['text' => $prompt],
            [
                'inline_data' => [
                    'mime_type' => $mime,
                    'data' => base64_encode($binary),
                ],
            ],
        ],
    ]],
    'generationConfig' => [
        'temperature' => 0,
    ],
];

$url = 'https://generativelanguage.googleapis.com/v1beta/models/'
    . rawurlencode($model)
    . ':generateContent?key='
    . rawurlencode($apiKey);

$jsonBody = json_encode($requestBody, JSON_UNESCAPED_UNICODE);
if ($jsonBody === false) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Failed to build Gemini request.']);
    exit;
}

$responseBody = '';
$httpCode = 0;

if (function_exists('curl_init')) {
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_POSTFIELDS => $jsonBody,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 90,
    ]);
    $responseBody = (string) curl_exec($ch);
    $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr = curl_error($ch);
    curl_close($ch);

    if ($responseBody === '' && $curlErr !== '') {
        http_response_code(502);
        echo json_encode(['ok' => false, 'error' => 'Could not reach Gemini API. Enable PHP cURL and check internet access.']);
        exit;
    }
} else {
    $context = stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => "Content-Type: application/json\r\n",
            'content' => $jsonBody,
            'timeout' => 90,
            'ignore_errors' => true,
        ],
    ]);
    $responseBody = (string) file_get_contents($url, false, $context);
    if (isset($http_response_header[0]) && preg_match('/\s(\d{3})\s/', $http_response_header[0], $m)) {
        $httpCode = (int) $m[1];
    }
}

$data = json_decode($responseBody, true);
if (!is_array($data)) {
    http_response_code(502);
    echo json_encode(['ok' => false, 'error' => 'Invalid response from Gemini API.']);
    exit;
}

if ($httpCode >= 400 || isset($data['error'])) {
    $msg = 'Gemini API request failed.';
    if (isset($data['error']['message']) && is_string($data['error']['message'])) {
        $msg = $data['error']['message'];
    }
    http_response_code(502);
    echo json_encode(['ok' => false, 'error' => $msg]);
    exit;
}

$text = '';
if (isset($data['candidates'][0]['content']['parts']) && is_array($data['candidates'][0]['content']['parts'])) {
    foreach ($data['candidates'][0]['content']['parts'] as $part) {
        if (isset($part['text']) && is_string($part['text'])) {
            $text .= $part['text'];
        }
    }
}

$text = str_replace(["\r\n", "\r"], "\n", $text);
$text = trim($text);

if ($text === '') {
    echo json_encode(['ok' => false, 'error' => 'no_text']);
    exit;
}

// Do not store the image — response only
echo json_encode([
    'ok' => true,
    'text' => $text,
], JSON_UNESCAPED_UNICODE);
