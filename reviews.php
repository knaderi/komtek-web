<?php
/**
 * KomTek — live Google reviews feed
 *
 * Returns the Google Business Profile rating, review count and latest
 * reviews as JSON for js/reviews.js. Data comes from the Google Places API
 * (New) and is cached on disk for CACHE_TTL seconds so the site stays fast
 * and well inside Google's free monthly allowance.
 *
 * Credentials live in reviews-config.php (not in git). The GitHub deploy
 * workflow writes that file from the repository secrets
 * GOOGLE_PLACES_API_KEY and GOOGLE_PLACE_ID.
 */

const CACHE_TTL   = 3 * 3600;   // refresh from Google every 3 hours
const MIN_STARS   = 4;          // only show reviews with this many stars or more
const MAX_REVIEWS = 5;          // Google returns at most 5

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

$configFile = __DIR__ . '/reviews-config.php';
$config = is_file($configFile) ? (include $configFile) : [];
$apiKey  = $config['google_api_key']  ?? getenv('GOOGLE_PLACES_API_KEY') ?: '';
$placeId = $config['google_place_id'] ?? getenv('GOOGLE_PLACE_ID') ?: '';

$cacheDir  = __DIR__ . '/cache';
$cacheFile = $cacheDir . '/google-reviews.json';

function send_json($payload, $maxAge = 600) {
    header('Cache-Control: public, max-age=' . (int) $maxAge);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

// Serve a fresh cache without calling Google
if (is_file($cacheFile) && (time() - filemtime($cacheFile)) < CACHE_TTL) {
    $cached = json_decode((string) file_get_contents($cacheFile), true);
    if (is_array($cached)) send_json($cached);
}

if ($apiKey === '' || $placeId === '') {
    send_json(['google' => null, 'error' => 'not_configured'], 60);
}

// ---- Fetch from Google Places API (New) ----
$url = 'https://places.googleapis.com/v1/places/' . rawurlencode($placeId) . '?languageCode=en&regionCode=GB';
$ch = curl_init($url);
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT        => 8,
    CURLOPT_HTTPHEADER     => [
        'X-Goog-Api-Key: ' . $apiKey,
        'X-Goog-FieldMask: displayName,rating,userRatingCount,reviews,googleMapsUri',
    ],
]);
$body   = curl_exec($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

$place = ($status === 200 && $body) ? json_decode($body, true) : null;

if (!is_array($place) || !isset($place['rating'])) {
    // Google unavailable: fall back to the last good copy, however old
    if (is_file($cacheFile)) {
        $stale = json_decode((string) file_get_contents($cacheFile), true);
        if (is_array($stale)) send_json($stale, 300);
    }
    send_json(['google' => null, 'error' => 'unavailable'], 60);
}

// ---- Shape the response ----
$reviews = [];
foreach ($place['reviews'] ?? [] as $r) {
    $stars = (int) ($r['rating'] ?? 0);
    $text  = trim($r['originalText']['text'] ?? $r['text']['text'] ?? '');
    if ($stars < MIN_STARS || $text === '') continue;
    $author = $r['authorAttribution'] ?? [];
    $reviews[] = [
        'author'   => $author['displayName'] ?? 'Google user',
        'photo'    => $author['photoUri'] ?? '',
        'rating'   => $stars,
        'text'     => $text,
        'when'     => $r['relativePublishTimeDescription'] ?? '',
        'date'     => $r['publishTime'] ?? '',
        'url'      => $r['googleMapsLinks']['reviewUri'] ?? ($author['uri'] ?? ''),
    ];
    if (count($reviews) >= MAX_REVIEWS) break;
}
// Newest first
usort($reviews, function ($a, $b) { return strcmp($b['date'], $a['date']); });

$payload = [
    'google' => [
        'rating'    => round((float) $place['rating'], 1),
        'count'     => (int) ($place['userRatingCount'] ?? 0),
        'url'       => $place['googleMapsUri'] ?? '',
        'reviewUrl' => 'https://search.google.com/local/writereview?placeid=' . rawurlencode($placeId),
        'reviews'   => $reviews,
    ],
    'updated' => gmdate('c'),
];

if (!is_dir($cacheDir)) {
    @mkdir($cacheDir, 0755, true);
    @file_put_contents($cacheDir . '/.htaccess', "<IfModule mod_authz_core.c>\n  Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n  Deny from all\n</IfModule>\n");
}
@file_put_contents($cacheFile, json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), LOCK_EX);

send_json($payload);
