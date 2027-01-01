package com.dusti.walk;

import java.util.Locale;

/** Pure part of the built-in file server (no Android classes, so it has plain unit tests). */
final class AssetReply {
    final int status;
    final String reason;
    /** first byte and number of bytes to send */
    final long from, count;
    final String contentRange;

    private AssetReply(int status, String reason, long from, long count, String contentRange) {
        this.status = status; this.reason = reason; this.from = from; this.count = count; this.contentRange = contentRange;
    }

    /** Answer for a whole file or for one "bytes=a-b" part of it; anything unusual gets the whole file. */
    static AssetReply of(String range, long length) {
        AssetReply whole = new AssetReply(200, "OK", 0, length, null);
        if (range == null || !range.startsWith("bytes=") || range.indexOf(',') >= 0) return whole;
        String s = range.substring(6).trim();
        int dash = s.indexOf('-');
        if (dash < 0) return whole;
        try {
            long a, b;
            if (dash == 0) { a = Math.max(0, length - Long.parseLong(s.substring(1))); b = length - 1; }
            else { a = Long.parseLong(s.substring(0, dash)); b = dash == s.length() - 1 ? length - 1 : Math.min(length - 1, Long.parseLong(s.substring(dash + 1))); }
            if (a >= length || b < a) return new AssetReply(416, "Range Not Satisfiable", 0, 0, "bytes */" + length);
            return new AssetReply(206, "Partial Content", a, b - a + 1, "bytes " + a + "-" + b + "/" + length);
        } catch (NumberFormatException e) { return whole; }
    }

    /** Asset name for a URL path, or null when the path is not allowed. */
    static String file(String path) {
        if (path == null || path.isEmpty() || path.equals("/")) return "index.html";
        String f = path.startsWith("/") ? path.substring(1) : path;
        for (String part : f.split("/", -1)) if (part.isEmpty() || part.equals(".") || part.equals("..")) return null;
        return f;
    }

    static String type(String file) {
        switch (file.substring(file.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT)) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "txt": case "md": return "text/plain";
            case "json": return "application/json";
            case "wasm": return "application/wasm";
            case "glb": return "model/gltf-binary";
            case "ktx2": return "image/ktx2";
            case "jpg": case "jpeg": return "image/jpeg";
            case "png": return "image/png";
            case "webp": return "image/webp";
            case "svg": return "image/svg+xml";
            case "ogg": return "audio/ogg";
            case "mp3": return "audio/mpeg";
            default: return "application/octet-stream";
        }
    }

    static boolean text(String type) { return type.startsWith("text/") || type.equals("application/json"); }
}
