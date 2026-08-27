<?php
declare(strict_types=1);

/**
 * Gemini API configuration (example).
 * Copy this file to gemini.php and put your real key there.
 *
 * Get a key: https://aistudio.google.com/apikey
 */

return [
    // Set to true to allow Gemini OCR from the app
    'enabled' => true,

    // NEVER commit your real key. Put it only in gemini.php
    'api_key' => 'YOUR_GEMINI_API_KEY_HERE',

    // Recommended models: gemini-3.6-flash, gemini-1.5-flash, gemini-1.5-pro
    'model' => 'gemini-3.6-flash',
];
