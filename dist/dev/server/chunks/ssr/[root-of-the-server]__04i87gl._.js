module.exports = [
"[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/action-async-storage.external.js [external] (next/dist/server/app-render/action-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/action-async-storage.external.js", () => require("next/dist/server/app-render/action-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-unit-async-storage.external.js [external] (next/dist/server/app-render/work-unit-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/work-unit-async-storage.external.js", () => require("next/dist/server/app-render/work-unit-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-async-storage.external.js [external] (next/dist/server/app-render/work-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/work-async-storage.external.js", () => require("next/dist/server/app-render/work-async-storage.external.js"));

module.exports = mod;
}),
"[project]/lib/i18n.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "I18nProvider",
    ()=>I18nProvider,
    "translations",
    ()=>translations,
    "useI18n",
    ()=>useI18n
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
'use client';
;
;
const translations = {
    en: {
        /* nav */ nav: {
            links: [
                {
                    id: 'problem',
                    label: 'Problem'
                },
                {
                    id: 'shift',
                    label: 'Approach'
                },
                {
                    id: 'engine',
                    label: 'Services'
                },
                {
                    id: 'work',
                    label: 'Work'
                },
                {
                    id: 'command',
                    label: 'Infrastructure'
                }
            ],
            contact: 'Contact',
            brand: 'Afkar Al Barmajah'
        },
        /* scene 0 — awakening */ awakening: {
            eyebrow: 'Afkar Al Barmajah',
            line1: 'We build the systems behind',
            line2: 'modern businesses',
            body: 'Software, infrastructure, automation and AI-assisted operations — engineered into one system that runs your business.',
            scroll: 'Scroll to enter'
        },
        /* scene 1 — chaos */ chaos: {
            eyebrow: 'The Problem',
            line1: "Most businesses don't have a",
            line2: 'website problem.',
            line3: 'They have an operations problem.',
            body: 'Growth hides in the gaps between tools. Work gets re-typed, data drifts, and teams hold the business together by hand. The bottleneck was never the website.',
            chips: [
                'Spreadsheets',
                'WhatsApp threads',
                'Email chains',
                'Manual data entry',
                'Paper processes',
                'Disconnected tools'
            ]
        },
        /* scene 2 — modernization */ modernization: {
            eyebrow: 'The Shift',
            line1: 'Modernize.',
            line2: 'Automate.',
            line3: 'Scale.',
            body: 'We connect the disconnected. Every tool, process and team becomes one synchronized system — designed to compound as you grow.',
            systems: [
                'CRM',
                'ERP',
                'Automation',
                'Internal Portals',
                'Dashboards',
                'APIs',
                'Infrastructure',
                'AI Workflows'
            ]
        },
        /* scene 3 — engine */ engine: {
            eyebrow: 'The Afkar Engine',
            heading: 'Five disciplines. One operating system for your business.',
            services: [
                {
                    n: '01',
                    title: 'Custom Software',
                    desc: 'Bespoke web platforms and internal systems built on Laravel, React and Next.js — engineered around how your business actually works.'
                },
                {
                    n: '02',
                    title: 'Automation',
                    desc: 'Workflows, integrations and pipelines that remove manual work and let operations run themselves, reliably, around the clock.'
                },
                {
                    n: '03',
                    title: 'Infrastructure',
                    desc: 'Servers, IIS, Active Directory, SQL, NAS and networking — the foundation your systems stand on, hardened and observable.'
                },
                {
                    n: '04',
                    title: 'AI Systems',
                    desc: 'AI-assisted workflows that classify, summarize and decide — embedded directly into the operations your teams run every day.'
                },
                {
                    n: '05',
                    title: 'Business Platforms',
                    desc: 'ERP, POS and operations platforms that unify finance, inventory, media and people into a single source of truth.'
                }
            ]
        },
        /* scene 4 — projects */ projects: {
            eyebrow: 'The Work',
            heading: 'Real systems. Real operations.',
            items: [
                {
                    tag: 'Operations Platform',
                    title: 'ATCC',
                    desc: 'A unified operations system replacing fragmented manual workflows with synchronized data, dashboards and automated processes.',
                    metrics: [
                        'Manual work removed',
                        'Real-time visibility',
                        'Single source of truth'
                    ]
                },
                {
                    tag: 'Enterprise System',
                    title: 'Enterprise Platform',
                    desc: 'A modular internal platform integrating finance, inventory and people across departments on a hardened infrastructure stack.',
                    metrics: [
                        'Role-based access',
                        'ERP modules',
                        'Audit-ready'
                    ]
                },
                {
                    tag: 'Automation',
                    title: 'Automation Suite',
                    desc: 'Event-driven pipelines connecting tools and services so operations run continuously without human handoffs.',
                    metrics: [
                        '24/7 pipelines',
                        'Zero re-keying',
                        'Fault tolerant'
                    ]
                }
            ]
        },
        /* scene 5 — command */ command: {
            eyebrow: 'The Command Center',
            heading1: "We don't build websites. We build",
            heading2: 'business infrastructure.',
            engineeredOn: 'Engineered on',
            stats: [
                {
                    value: 12,
                    suffix: '+',
                    decimals: 0,
                    label: 'Enterprise platforms built'
                },
                {
                    value: 2500,
                    suffix: '+',
                    decimals: 0,
                    label: 'Manual hours saved monthly'
                },
                {
                    value: 85,
                    suffix: '%',
                    decimals: 0,
                    label: 'Reduction in human error'
                },
                {
                    value: 50,
                    suffix: '+',
                    decimals: 0,
                    label: 'Systems integrated'
                }
            ]
        },
        /* scene 6 — future */ future: {
            eyebrow: "What's Next",
            line1: "Let's build",
            line2: "what's next.",
            body: "Tell us where your operations break. We'll show you the system that fixes it.",
            cta: 'Start a conversation',
            footer1: 'Afkar Al Barmajah',
            footer2: 'Code · Solutions · Future'
        }
    },
    /* ══════════════════════════ Arabic ══════════════════════════ */ ar: {
        /* nav */ nav: {
            links: [
                {
                    id: 'problem',
                    label: 'المشكلة'
                },
                {
                    id: 'shift',
                    label: 'المنهجية'
                },
                {
                    id: 'engine',
                    label: 'الخدمات'
                },
                {
                    id: 'work',
                    label: 'أعمالنا'
                },
                {
                    id: 'command',
                    label: 'البنية التحتية'
                }
            ],
            contact: 'تواصل معنا',
            brand: 'أفكار البرمجة'
        },
        /* scene 0 — awakening */ awakening: {
            eyebrow: 'أفكار البرمجة',
            line1: 'نبني الأنظمة التي تُحرّك',
            line2: 'الأعمال الحديثة',
            body: 'برمجيات، بنية تحتية، أتمتة، وعمليات مدعومة بالذكاء الاصطناعي — مهندَسة في نظام واحد متكامل يُدير أعمالك.',
            scroll: 'مرّر للمتابعة'
        },
        /* scene 1 — chaos */ chaos: {
            eyebrow: 'المشكلة',
            line1: 'معظم الأعمال لا تعاني من',
            line2: 'مشكلة في الموقع الإلكتروني.',
            line3: 'بل تعاني من مشكلة في العمليات.',
            body: 'النمو مختبئ في الفجوات بين الأدوات. تُعاد كتابة البيانات، وتتشتت المعلومات، ويُمسك الفريق بزمام الأمور يدوياً. العائق لم يكن الموقع الإلكتروني قط.',
            chips: [
                'جداول البيانات',
                'مجموعات واتساب',
                'سلاسل البريد الإلكتروني',
                'إدخال البيانات اليدوي',
                'العمليات الورقية',
                'أدوات غير مترابطة'
            ]
        },
        /* scene 2 — modernization */ modernization: {
            eyebrow: 'التحوّل',
            line1: 'حدّث.',
            line2: 'أتمت.',
            line3: 'وسّع.',
            body: 'نربط المتفرق. كل أداة وعملية وفريق يصبحون نظاماً واحداً متزامناً — مصمماً للنمو معك.',
            systems: [
                'CRM',
                'ERP',
                'أتمتة',
                'بوابات داخلية',
                'لوحات تحكم',
                'واجهات برمجية',
                'بنية تحتية',
                'سير عمل بالذكاء الاصطناعي'
            ]
        },
        /* scene 3 — engine */ engine: {
            eyebrow: 'محرّك أفكار',
            heading: 'خمسة تخصصات. نظام تشغيل واحد لأعمالك.',
            services: [
                {
                    n: '01',
                    title: 'برمجيات مخصصة',
                    desc: 'منصات ويب وأنظمة داخلية مصمَّمة خصيصاً باستخدام Laravel وReact وNext.js — مهندَسة حول طريقة عمل أعمالك الفعلية.'
                },
                {
                    n: '02',
                    title: 'الأتمتة',
                    desc: 'سير عمل وتكاملات وأنابيب بيانات تُزيل العمل اليدوي وتُتيح للعمليات أن تدير نفسها بشكل موثوق على مدار الساعة.'
                },
                {
                    n: '03',
                    title: 'البنية التحتية',
                    desc: 'خوادم، IIS، Active Directory، SQL، NAS وشبكات — الأساس الذي تقوم عليه أنظمتك، محصَّن وقابل للمراقبة.'
                },
                {
                    n: '04',
                    title: 'أنظمة الذكاء الاصطناعي',
                    desc: 'سير عمل مدعوم بالذكاء الاصطناعي يُصنّف ويُلخّص ويتخذ القرارات — مدمج مباشرةً في العمليات اليومية لفرقك.'
                },
                {
                    n: '05',
                    title: 'منصات الأعمال',
                    desc: 'منصات ERP ونقاط البيع والعمليات التي توحّد المالية والمخزون والموارد والأفراد في مصدر حقيقة واحد.'
                }
            ]
        },
        /* scene 4 — projects */ projects: {
            eyebrow: 'أعمالنا',
            heading: 'أنظمة حقيقية. عمليات حقيقية.',
            items: [
                {
                    tag: 'منصة عمليات',
                    title: 'ATCC',
                    desc: 'نظام عمليات موحّد يستبدل سير العمل اليدوي المتشتت ببيانات متزامنة ولوحات تحكم وعمليات آلية.',
                    metrics: [
                        'إزالة العمل اليدوي',
                        'رؤية فورية',
                        'مصدر حقيقة واحد'
                    ]
                },
                {
                    tag: 'نظام مؤسسي',
                    title: 'المنصة المؤسسية',
                    desc: 'منصة داخلية معيارية تدمج المالية والمخزون والأفراد عبر الأقسام على بنية تحتية محصّنة.',
                    metrics: [
                        'وصول قائم على الأدوار',
                        'وحدات ERP',
                        'جاهز للتدقيق'
                    ]
                },
                {
                    tag: 'أتمتة',
                    title: 'مجموعة الأتمتة',
                    desc: 'أنابيب مدفوعة بالأحداث تربط الأدوات والخدمات لتستمر العمليات بلا توقف وبلا تسليمات بشرية.',
                    metrics: [
                        'أنابيب 24/7',
                        'صفر إعادة إدخال',
                        'متحمّل للأعطال'
                    ]
                }
            ]
        },
        /* scene 5 — command */ command: {
            eyebrow: 'مركز القيادة',
            heading1: 'نحن لا نبني مواقع. نحن نبني',
            heading2: 'بنية تحتية رقمية.',
            engineeredOn: 'مبني على',
            stats: [
                {
                    value: 12,
                    suffix: '+',
                    decimals: 0,
                    label: 'منصة مؤسسية مبنية'
                },
                {
                    value: 2500,
                    suffix: '+',
                    decimals: 0,
                    label: 'ساعة عمل يدوي موفَّرة شهرياً'
                },
                {
                    value: 85,
                    suffix: '%',
                    decimals: 0,
                    label: 'تقليل في الأخطاء البشرية'
                },
                {
                    value: 50,
                    suffix: '+',
                    decimals: 0,
                    label: 'نظام متكامل'
                }
            ]
        },
        /* scene 6 — future */ future: {
            eyebrow: 'ما التالي',
            line1: 'لنبني',
            line2: 'ما هو قادم.',
            body: 'أخبرنا أين تتعطل عملياتك. سنريك النظام الذي يُصلحها.',
            cta: 'ابدأ محادثة',
            footer1: 'أفكار البرمجة',
            footer2: 'كود · حلول · مستقبل'
        }
    }
};
const I18nContext = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["createContext"])(null);
function I18nProvider({ children }) {
    const [lang, setLang] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])('en');
    // Persist choice & update document direction
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        const stored = localStorage.getItem('lang');
        if (stored === 'ar' || stored === 'en') setLang(stored);
    }, []);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        document.documentElement.lang = lang;
        document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
        localStorage.setItem('lang', lang);
    }, [
        lang
    ]);
    const toggleLang = ()=>setLang((l)=>l === 'en' ? 'ar' : 'en');
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(I18nContext.Provider, {
        value: {
            lang,
            t: translations[lang],
            toggleLang
        },
        children: children
    }, void 0, false, {
        fileName: "[project]/lib/i18n.tsx",
        lineNumber: 333,
        columnNumber: 5
    }, this);
}
function useI18n() {
    const ctx = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useContext"])(I18nContext);
    if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
    return ctx;
}
}),
"[externals]/next/dist/server/app-render/after-task-async-storage.external.js [external] (next/dist/server/app-render/after-task-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/after-task-async-storage.external.js", () => require("next/dist/server/app-render/after-task-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/dynamic-access-async-storage.external.js [external] (next/dist/server/app-render/dynamic-access-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/dynamic-access-async-storage.external.js", () => require("next/dist/server/app-render/dynamic-access-async-storage.external.js"));

module.exports = mod;
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__04i87gl._.js.map