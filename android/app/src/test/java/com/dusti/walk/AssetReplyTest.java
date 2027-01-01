package com.dusti.walk;

import static org.junit.Assert.*;
import org.junit.Test;

public class AssetReplyTest {
    private static void check(String range, int status, long from, long count, String header) {
        AssetReply a = AssetReply.of(range, 1000);
        assertEquals(status, a.status); assertEquals(from, a.from); assertEquals(count, a.count); assertEquals(header, a.contentRange);
    }
    @Test public void ranges() {
        check(null, 200, 0, 1000, null);
        check("bytes=0-", 206, 0, 1000, "bytes 0-999/1000");
        check("bytes=100-199", 206, 100, 100, "bytes 100-199/1000");
        check("bytes=900-5000", 206, 900, 100, "bytes 900-999/1000");
        check("bytes=-10", 206, 990, 10, "bytes 990-999/1000");
        check("bytes=1000-", 416, 0, 0, "bytes */1000");
        check("bytes=0-1,5-6", 200, 0, 1000, null);
        check("bytes=x-", 200, 0, 1000, null);
    }
    @Test public void paths() {
        assertEquals("index.html", AssetReply.file("/"));
        assertEquals("models/a.glb", AssetReply.file("/models/a.glb"));
        assertNull(AssetReply.file("/../secret"));
        assertNull(AssetReply.file("//a"));
    }
    @Test public void types() {
        assertEquals("application/wasm", AssetReply.type("assets/b.wasm"));
        assertEquals("application/octet-stream", AssetReply.type("geo/x.r8"));
        assertEquals("text/javascript", AssetReply.type("assets/i.js"));
        assertTrue(AssetReply.text("application/json"));
    }
}
