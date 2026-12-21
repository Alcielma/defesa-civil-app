<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/storage/{path}', function (string $path) {
    if (str_contains($path, '..')) {
        abort(403);
    }

    if (!Storage::disk('public')->exists($path)) {
        abort(404);
    }

    $content  = Storage::disk('public')->get($path);
    $mimeType = Storage::disk('public')->mimeType($path);

    return response($content, Response::HTTP_OK)
        ->header('Content-Type',                $mimeType)
        ->header('Access-Control-Allow-Origin', '*')
        ->header('Cache-Control',               'public, max-age=86400');
})->where('path', '.+');
