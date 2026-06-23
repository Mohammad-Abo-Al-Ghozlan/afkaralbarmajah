(globalThis["TURBOPACK"] || (globalThis["TURBOPACK"] = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[project]/components/world/world-canvas.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "WorldCanvas",
    ()=>WorldCanvas
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$scroll$2d$engine$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/scroll-engine.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
'use client';
;
;
const FRAME_COUNT = 121;
function WorldCanvas() {
    _s();
    const canvasRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(null);
    const imagesRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])([]);
    const [loadedCount, setLoadedCount] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(0);
    const [isReady, setIsReady] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const lastFrameRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(-1);
    const requestRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])(0);
    // 1. Preload all frames
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "WorldCanvas.useEffect": ()=>{
            let loaded = 0;
            const images = [];
            for(let i = 1; i <= FRAME_COUNT; i++){
                const img = new Image();
                const frameNum = String(i).padStart(3, '0');
                img.src = `/frames/frame_${frameNum}.jpg`;
                img.onload = ({
                    "WorldCanvas.useEffect": ()=>{
                        loaded++;
                        setLoadedCount(loaded);
                        if (loaded === FRAME_COUNT) {
                            setIsReady(true);
                        }
                    }
                })["WorldCanvas.useEffect"];
                images.push(img);
            }
            imagesRef.current = images;
            return ({
                "WorldCanvas.useEffect": ()=>{
                    // Clean up preloaded images if unmounted
                    images.forEach({
                        "WorldCanvas.useEffect": (img)=>{
                            img.onload = null;
                        }
                    }["WorldCanvas.useEffect"]);
                }
            })["WorldCanvas.useEffect"];
        }
    }["WorldCanvas.useEffect"], []);
    // 2. Handle Canvas Resize and Scroll/Render Loop
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "WorldCanvas.useEffect": ()=>{
            const canvas = canvasRef.current;
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            const resizeCanvas = {
                "WorldCanvas.useEffect.resizeCanvas": ()=>{
                    const dpr = window.devicePixelRatio || 1;
                    canvas.width = window.innerWidth * dpr;
                    canvas.height = window.innerHeight * dpr;
                    canvas.style.width = `${window.innerWidth}px`;
                    canvas.style.height = `${window.innerHeight}px`;
                    ctx.scale(dpr, dpr);
                    // Force redraw on resize
                    lastFrameRef.current = -1;
                }
            }["WorldCanvas.useEffect.resizeCanvas"];
            resizeCanvas();
            window.addEventListener('resize', resizeCanvas);
            const render = {
                "WorldCanvas.useEffect.render": ()=>{
                    const images = imagesRef.current;
                    if (images.length === FRAME_COUNT) {
                        // Map scroll progress (0..1) to frame index (0..FRAME_COUNT-1)
                        const rawProgress = __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$scroll$2d$engine$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["scrollState"].progress;
                        const frameIndex = Math.min(FRAME_COUNT - 1, Math.max(0, Math.floor(rawProgress * FRAME_COUNT)));
                        const img = images[frameIndex];
                        if (img && img.complete && img.naturalWidth !== 0) {
                            const width = window.innerWidth;
                            const height = window.innerHeight;
                            const imgRatio = img.naturalWidth / img.naturalHeight;
                            const screenRatio = width / height;
                            let drawWidth = width;
                            let drawHeight = height;
                            let offsetX = 0;
                            let offsetY = 0;
                            // Calculate "cover" aspect ratio
                            if (screenRatio > imgRatio) {
                                drawHeight = width / imgRatio;
                                offsetY = (height - drawHeight) / 2;
                            } else {
                                drawWidth = height * imgRatio;
                                offsetX = (width - drawWidth) / 2;
                            }
                            // Subtle interactive parallax offset based on pointer coordinates (-1..1)
                            // Scale slightly larger to prevent showing edge gaps during parallax movement
                            const scaleFactor = 1.03;
                            const scaledWidth = drawWidth * scaleFactor;
                            const scaledHeight = drawHeight * scaleFactor;
                            // Parallax movement limits (max 15px shift)
                            const parallaxX = -__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$scroll$2d$engine$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["scrollState"].pointerX * 15;
                            const parallaxY = -__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$scroll$2d$engine$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["scrollState"].pointerY * 15;
                            // Adjust offset to center the scaled image and add parallax
                            const finalOffsetX = offsetX - (scaledWidth - drawWidth) / 2 + parallaxX;
                            const finalOffsetY = offsetY - (scaledHeight - drawHeight) / 2 + parallaxY;
                            ctx.clearRect(0, 0, width, height);
                            ctx.drawImage(img, finalOffsetX, finalOffsetY, scaledWidth, scaledHeight);
                            lastFrameRef.current = frameIndex;
                        }
                    }
                    requestRef.current = requestAnimationFrame(render);
                }
            }["WorldCanvas.useEffect.render"];
            requestRef.current = requestAnimationFrame(render);
            return ({
                "WorldCanvas.useEffect": ()=>{
                    window.removeEventListener('resize', resizeCanvas);
                    cancelAnimationFrame(requestRef.current);
                }
            })["WorldCanvas.useEffect"];
        }
    }["WorldCanvas.useEffect"], [
        isReady
    ]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "fixed inset-0 z-0 bg-background",
        "aria-hidden": "true",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("canvas", {
                ref: canvasRef,
                className: "block h-full w-full object-cover"
            }, void 0, false, {
                fileName: "[project]/components/world/world-canvas.tsx",
                lineNumber: 133,
                columnNumber: 7
            }, this),
            !isReady && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "absolute inset-0 flex flex-col items-center justify-center bg-background/95 transition-opacity duration-500 z-50",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "relative h-1 w-48 bg-muted overflow-hidden rounded-full",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "h-full bg-primary transition-all duration-300 ease-out",
                            style: {
                                width: `${loadedCount / FRAME_COUNT * 100}%`
                            }
                        }, void 0, false, {
                            fileName: "[project]/components/world/world-canvas.tsx",
                            lineNumber: 139,
                            columnNumber: 13
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/components/world/world-canvas.tsx",
                        lineNumber: 138,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "mt-3 text-xs tracking-widest text-muted-foreground uppercase font-mono",
                        children: [
                            "Loading Experience ",
                            Math.round(loadedCount / FRAME_COUNT * 100),
                            "%"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/world/world-canvas.tsx",
                        lineNumber: 144,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/world/world-canvas.tsx",
                lineNumber: 137,
                columnNumber: 9
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/world/world-canvas.tsx",
        lineNumber: 132,
        columnNumber: 5
    }, this);
}
_s(WorldCanvas, "+yS6NOb04rdmMkhsfTaNZzLZUsM=");
_c = WorldCanvas;
var _c;
__turbopack_context__.k.register(_c, "WorldCanvas");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/components/world/world-canvas.tsx [app-client] (ecmascript, next/dynamic entry)", ((__turbopack_context__) => {

__turbopack_context__.n(__turbopack_context__.i("[project]/components/world/world-canvas.tsx [app-client] (ecmascript)"));
}),
]);

//# sourceMappingURL=components_world_world-canvas_tsx_1xt_hcq._.js.map