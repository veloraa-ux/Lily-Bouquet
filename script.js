const canvas = document.getElementById("garden");
const ctx = canvas.getContext("2d");

const BASE_W = 700;
const BASE_H = 850;

let W, H, S, dpr, offsetX, offsetY;
let startTime = null;

function resize() {
    dpr = window.devicePixelRatio || 1;
    W = window.innerWidth;
    H = window.innerHeight;

    canvas.width = W * dpr;
    canvas.height = H * dpr;

    canvas.style.width = W + "px";
    canvas.style.height = H + "px";

    S = Math.min(W / BASE_W, H / BASE_H);
    offsetX = (W - BASE_W * S) / 2;
    offsetY = (H - BASE_H * S) / 2;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resize);
resize();

// ========================================
// أدوات الحركة
// ========================================

function easeOut(t) {
    t = Math.max(0, Math.min(1, t));
    return 1 - Math.pow(1 - t, 3);
}

function smoothStep(t) {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
}

// ========================================
// الألوان
// ========================================

function shadeColor(hex, amount) {
    const n = parseInt(hex.slice(1), 16);

    let r = (n >> 16) + amount;
    let g = ((n >> 8) & 255) + amount;
    let b = (n & 255) + amount;

    r = Math.max(0, Math.min(255, r));
    g = Math.max(0, Math.min(255, g));
    b = Math.max(0, Math.min(255, b));

    return "#" + [r, g, b]
        .map(v => v.toString(16).padStart(2, "0"))
        .join("");
}

// ========================================
// الأوراق الطبيعية
// ========================================

function drawLeaf(x, y, angle, length, width, bend = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    const L = length;
    const B = width;

    ctx.beginPath();
    ctx.moveTo(0, 0);

    ctx.bezierCurveTo(
        B * 0.85, -L * 0.2,
        B * 0.9 + bend, -L * 0.7,
        B * 0.05, -L
    );

    ctx.bezierCurveTo(
        -B * 0.35, -L * 0.83,
        -B * 1.05, -L * 0.38,
        0, 0
    );

    const grad = ctx.createLinearGradient(-B, 0, B, 0);
    grad.addColorStop(0, "#102c19");
    grad.addColorStop(0.35, "#285d2b");
    grad.addColorStop(0.58, "#72aa4d");
    grad.addColorStop(0.8, "#39783a");
    grad.addColorStop(1, "#15351e");

    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = "rgba(150,190,110,.4)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(
        B * 0.15, -L * 0.3,
        -B * 0.12, -L * 0.7,
        B * 0.05, -L
    );

    ctx.strokeStyle = "rgba(205,230,155,.8)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    for (let i = 1; i <= 7; i++) {
        const t = i / 8;

        for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(0, -L * t);

            ctx.quadraticCurveTo(
                side * B * 0.35,
                -L * (t + 0.05),
                side * B * 0.7,
                -L * (t + 0.12)
            );

            ctx.strokeStyle = "rgba(205,230,155,.35)";
            ctx.lineWidth = 0.8;
            ctx.stroke();
        }
    }

    ctx.restore();
}

// ========================================
// السيقان مع حركة النمو
// ========================================

function drawStem(x1, y1, x2, y2, bend, thickness = 4, growth = 1) {
    if (growth <= 0) return;

    const p0 = { x: x1, y: y1 };
    const p1 = { x: x1 + bend, y: y1 - 160 };
    const p2 = { x: x2 - bend, y: y2 + 130 };
    const p3 = { x: x2, y: y2 };

    const a = {
        x: p0.x + (p1.x - p0.x) * growth,
        y: p0.y + (p1.y - p0.y) * growth
    };

    const b = {
        x: p1.x + (p2.x - p1.x) * growth,
        y: p1.y + (p2.y - p1.y) * growth
    };

    const c = {
        x: p2.x + (p3.x - p2.x) * growth,
        y: p2.y + (p3.y - p2.y) * growth
    };

    const d = {
        x: a.x + (b.x - a.x) * growth,
        y: a.y + (b.y - a.y) * growth
    };

    const e = {
        x: b.x + (c.x - b.x) * growth,
        y: b.y + (c.y - b.y) * growth
    };

    const end = {
        x: d.x + (e.x - d.x) * growth,
        y: d.y + (e.y - d.y) * growth
    };

    ctx.save();

    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);

    ctx.bezierCurveTo(
        d.x, d.y,
        e.x, e.y,
        end.x, end.y
    );

    ctx.strokeStyle = "#17351e";
    ctx.lineWidth = thickness;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(p0.x - 1, p0.y);

    ctx.bezierCurveTo(
        d.x, d.y,
        e.x, e.y,
        end.x, end.y
    );

    ctx.strokeStyle = "rgba(125,175,85,.5)";
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.restore();
}

// ========================================
// بتلات ليليوم بانحناءات وتجويف أوضح
// ========================================

function drawPetal(length, width, color, angle, options = {}) {
    ctx.save();
    ctx.rotate(angle);

    const L = length;
    const B = width;

    const depth = options.depth ?? 1;
    const curl = options.curl ?? 0.12;
    const bend = options.bend ?? 0;

    ctx.scale(1, depth);

    ctx.beginPath();
    ctx.moveTo(-B * 0.10, 0);

    ctx.bezierCurveTo(
        -B * 0.75, -L * 0.20,
        -B * 1.12, -L * 0.57,
        -B * 0.48 + bend, -L * 0.91
    );

    ctx.bezierCurveTo(
        -B * 0.28, -L * (1.02 + curl),
        B * 0.22, -L * (1.08 + curl),
        B * 0.43, -L * 0.91
    );

    ctx.bezierCurveTo(
        B * 1.10, -L * 0.58,
        B * 0.76, -L * 0.18,
        B * 0.10, 0
    );

    ctx.closePath();

    const grad = ctx.createLinearGradient(
        -B, -L * 0.4,
        B, -L * 0.4
    );

    grad.addColorStop(0, shadeColor(color, -75));
    grad.addColorStop(0.22, shadeColor(color, -25));
    grad.addColorStop(0.48, shadeColor(color, 35));
    grad.addColorStop(0.7, color);
    grad.addColorStop(0.88, shadeColor(color, -15));
    grad.addColorStop(1, shadeColor(color, -75));

    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = shadeColor(color, -65);
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.save();
    ctx.clip();

    const innerLight = ctx.createRadialGradient(
        0, -L * 0.48, 2,
        0, -L * 0.48, B * 1.3
    );

    innerLight.addColorStop(0, "rgba(255,255,240,.28)");
    innerLight.addColorStop(0.65, "rgba(255,255,255,.06)");
    innerLight.addColorStop(1, "rgba(40,0,20,.2)");

    ctx.fillStyle = innerLight;
    ctx.fillRect(-B * 1.3, -L * 1.4, B * 2.6, L * 1.5);

    ctx.beginPath();
    ctx.moveTo(-B * 0.1, -L * 0.08);

    ctx.bezierCurveTo(
        -B * 0.55, -L * 0.35,
        -B * 0.78, -L * 0.68,
        -B * 0.48 + bend, -L * 0.91
    );

    ctx.strokeStyle = "rgba(35,0,15,.32)";
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 0);

    ctx.bezierCurveTo(
        B * 0.10, -L * 0.28,
        -B * 0.10, -L * 0.66,
        B * 0.08, -L * 0.99
    );

    ctx.strokeStyle = "rgba(255,245,225,.7)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    for (let i = 1; i <= 6; i++) {
        const t = i / 7;

        for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(0, -L * t);

            ctx.quadraticCurveTo(
                s * B * 0.35,
                -L * (t + 0.035),
                s * B * 0.7,
                -L * (t + 0.11)
            );

            ctx.strokeStyle = "rgba(255,245,225,.3)";
            ctx.lineWidth = 0.9;
            ctx.stroke();
        }
    }

    ctx.beginPath();
    ctx.moveTo(-B * 0.48 + bend, -L * 0.91);

    ctx.quadraticCurveTo(
        0,
        -L * (1.08 + curl),
        B * 0.43,
        -L * 0.91
    );

    ctx.strokeStyle = "rgba(255,250,230,.8)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(B * 0.78, -L * 0.3);

    ctx.quadraticCurveTo(
        B * 0.92,
        -L * 0.65,
        B * 0.43,
        -L * 0.91
    );

    ctx.strokeStyle = "rgba(255,255,240,.4)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
    ctx.restore();
}

// ========================================
// مركز الزهرة والأسدية
// ========================================

function drawCenter(scale = 1) {
    ctx.save();
    ctx.scale(scale, scale);

    for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + 0.2;

        const x = Math.cos(a) * 25;
        const y = Math.sin(a) * 25;

        ctx.beginPath();
        ctx.moveTo(0, 0);

        ctx.quadraticCurveTo(
            x * 0.45,
            y * 0.45 - 5,
            x,
            y
        );

        ctx.strokeStyle = "#c99a35";
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(x, y, 3.5, 6, a, 0, Math.PI * 2);

        ctx.fillStyle = "#d9a53c";
        ctx.fill();
    }

    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#75472c";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(-2, -2, 3, 0, Math.PI * 2);
    ctx.fillStyle = "#d6ad61";
    ctx.fill();

    ctx.restore();
}

// ========================================
// الزهرة مع حركة التفتح
// ========================================

function drawLily(flower, time, bloom) {
    if (bloom <= 0) return;

    ctx.save();

    ctx.translate(flower.x, flower.y);

    const sway = Math.sin(
        time * 0.0008 + flower.phase
    ) * 0.012;

    ctx.rotate(flower.rotation + sway);

    ctx.scale(
        flower.size * flower.faceX,
        flower.size * flower.faceY
    );

    // مرحلة البرعم قبل التفتح
    if (bloom < 0.28) {
        const budProgress = smoothStep(bloom / 0.28);

        ctx.globalAlpha = 1 - budProgress * 0.35;

        drawBud(
            0,
            0,
            13 + budProgress * 7,
            shadeColor(flower.color, -15),
            0
        );
    }

    // مرحلة انفتاح البتلات
    if (bloom > 0.12) {
        const opening = easeOut((bloom - 0.12) / 0.88);

        ctx.save();

        // البتلات تبدأ متقاربة ثم تتمدد وتنفتح
        ctx.translate(0, 0);
        ctx.scale(
            0.18 + opening * 0.82,
            0.2 + opening * 0.8
        );

        ctx.globalAlpha = opening;

        flower.petals.forEach(p => {
            drawPetal(
                p.length,
                p.width,
                flower.color,
                p.angle,
                {
                    depth: p.depth,
                    curl: p.curl,
                    bend: p.bend
                }
            );
        });

        flower.frontPetals.forEach(p => {
            drawPetal(
                p.length,
                p.width,
                flower.color,
                p.angle,
                {
                    depth: p.depth,
                    curl: p.curl,
                    bend: p.bend
                }
            );
        });

        ctx.restore();

        // الأسدية تظهر بعد انفتاح البتلات
        const centerProgress = smoothStep((bloom - 0.65) / 0.3);

        ctx.save();
        ctx.globalAlpha = centerProgress;
        drawCenter(flower.centerScale * (0.65 + centerProgress * 0.35));
        ctx.restore();
    }

    ctx.restore();
}

// ========================================
// إنشاء البتلات الخلفية
// ========================================

function makePetals(length, width, offset = 0) {
    const angles = [
        -Math.PI / 2,
        -Math.PI / 2 + 1.05,
        -Math.PI / 2 + 2.12
    ];

    return angles.map((angle, i) => ({
        angle: angle + offset + (i - 1) * 0.09,
        length: length * [1.35, 1.22, 1.4][i],
        width: width * [0.88, 1.02, 0.84][i],
        depth: [0.88, 0.72, 0.96][i],
        curl: [0.17, 0.24, 0.14][i],
        bend: [3, -5, 6][i]
    }));
}

// ========================================
// إنشاء البتلات الأمامية
// ========================================

function makeFrontPetals(length, width, offset = 0) {
    const angles = [
        -Math.PI / 2 + Math.PI / 3,
        -Math.PI / 2 + Math.PI,
        -Math.PI / 2 + Math.PI * 5 / 3
    ];

    return angles.map((angle, i) => ({
        angle: angle + offset + (i - 1) * 0.08,
        length: length * [1.18, 1.3, 1.16][i],
        width: width * [1.02, 0.88, 0.98][i],
        depth: [0.76, 0.9, 0.7][i],
        curl: [0.24, 0.16, 0.22][i],
        bend: [-5, 4, -3][i]
    }));
}

// ========================================
// الزهور العشر
// ========================================

const flowers = [
    {
        x: 345, y: 570,
        size: 1.12,
        length: 112, width: 43,
        color: "#e9d7b2",
        rotation: 0.1,
        faceX: 0.94, faceY: 1,
        phase: 1, centerScale: 1,
        petals: makePetals(112, 43, 0.05),
        frontPetals: makeFrontPetals(112, 43, 0.05)
    },
    {
        x: 325, y: 340,
        size: 0.95,
        length: 103, width: 40,
        color: "#d91e39",
        rotation: -0.12,
        faceX: 0.92, faceY: 1,
        phase: 2, centerScale: 0.9,
        petals: makePetals(103, 40, -0.1),
        frontPetals: makeFrontPetals(103, 40, -0.1)
    },
    {
        x: 225, y: 480,
        size: 0.82,
        length: 94, width: 38,
        color: "#9b4bd0",
        rotation: 0.22,
        faceX: 0.86, faceY: 0.94,
        phase: 3, centerScale: 0.85,
        petals: makePetals(94, 38, 0.15),
        frontPetals: makeFrontPetals(94, 38, 0.15)
    },
    {
        x: 475, y: 455,
        size: 0.78,
        length: 90, width: 36,
        color: "#d64aa7",
        rotation: -0.18,
        faceX: 0.9, faceY: 0.95,
        phase: 4, centerScale: 0.8,
        petals: makePetals(90, 36, -0.2),
        frontPetals: makeFrontPetals(90, 36, -0.2)
    },
    {
        x: 195, y: 345,
        size: 0.72,
        length: 86, width: 34,
        color: "#e9c83f",
        rotation: 0.18,
        faceX: 0.85, faceY: 0.9,
        phase: 5, centerScale: 0.8,
        petals: makePetals(86, 34, 0.2),
        frontPetals: makeFrontPetals(86, 34, 0.2)
    },
    {
        x: 245, y: 245,
        size: 0.65,
        length: 80, width: 33,
        color: "#e8dfcc",
        rotation: -0.2,
        faceX: 0.9, faceY: 0.86,
        phase: 6, centerScale: 0.75,
        petals: makePetals(80, 33, -0.15),
        frontPetals: makeFrontPetals(80, 33, -0.15)
    },
    {
        x: 455, y: 255,
        size: 0.67,
        length: 82, width: 33,
        color: "#e5c844",
        rotation: 0.2,
        faceX: 0.86, faceY: 0.9,
        phase: 7, centerScale: 0.75,
        petals: makePetals(82, 33, 0.18),
        frontPetals: makeFrontPetals(82, 33, 0.18)
    },
    {
        x: 525, y: 610,
        size: 0.58,
        length: 76, width: 31,
        color: "#d92143",
        rotation: -0.25,
        faceX: 0.85, faceY: 0.9,
        phase: 8, centerScale: 0.7,
        petals: makePetals(76, 31, -0.2),
        frontPetals: makeFrontPetals(76, 31, -0.2)
    },
    {
        x: 155, y: 570,
        size: 0.56,
        length: 75, width: 30,
        color: "#e5c73c",
        rotation: 0.3,
        faceX: 0.82, faceY: 0.9,
        phase: 9, centerScale: 0.7,
        petals: makePetals(75, 30, 0.25),
        frontPetals: makeFrontPetals(75, 30, 0.25)
    },
    {
        x: 445, y: 570,
        size: 0.56,
        length: 74, width: 30,
        color: "#a94bc2",
        rotation: -0.15,
        faceX: 0.88, faceY: 0.84,
        phase: 10, centerScale: 0.7,
        petals: makePetals(74, 30, -0.12),
        frontPetals: makeFrontPetals(74, 30, -0.12)
    }
];
// ========================================
// الزهور الثلاث العلوية
// ========================================

const topFlowers = [
    {
        x: 315, y: 145,
        stemX: 350, stemY: 480,
        bend: -15,
        size: 0.43,
        color: "#b4a06b",
        phase: 1,
        centerScale: 0.55,
        petals: makePetals(42, 16, -0.1),
        frontPetals: makeFrontPetals(42, 16, -0.1),
        bloomDelay: 500
    },
    {
        x: 390, y: 155,
        stemX: 370, stemY: 460,
        bend: 20,
        size: 0.43,
        color: "#81504b",
        phase: 2,
        centerScale: 0.55,
        petals: makePetals(42, 16, 0.12),
        frontPetals: makeFrontPetals(42, 16, 0.12),
        bloomDelay: 1100
    },
    {
        x: 430, y: 170,
        stemX: 390, stemY: 480,
        bend: 35,
        size: 0.43,
        color: "#a52e48",
        phase: 3,
        centerScale: 0.55,
        petals: makePetals(42, 16, 0.2),
        frontPetals: makeFrontPetals(42, 16, 0.2),
        bloomDelay: 1700
    }
];

// ========================================
// البراعم
// ========================================

function drawBud(x, y, size, color, angle = 0) {
    ctx.save();

    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.beginPath();
    ctx.moveTo(0, 0);

    ctx.bezierCurveTo(
        -size * 0.6, -size * 0.5,
        -size * 0.5, -size * 1.3,
        0, -size * 1.7
    );

    ctx.bezierCurveTo(
        size * 0.5, -size * 1.3,
        size * 0.6, -size * 0.5,
        0, 0
    );

    const grad = ctx.createLinearGradient(-size, 0, size, 0);
    grad.addColorStop(0, "#31502b");
    grad.addColorStop(0.5, color);
    grad.addColorStop(1, "#31502b");

    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = "rgba(180,190,115,.5)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
}

// ========================================
// توزيع الأوراق
// ========================================

function drawLeaves() {
    drawLeaf(350, 810, -0.95, 175, 30, -5);
    drawLeaf(355, 810, 0.85, 195, 33, 5);
    drawLeaf(340, 810, -0.45, 220, 34, 8);
    drawLeaf(375, 810, 0.4, 205, 35, -5);
    drawLeaf(320, 810, -1.3, 145, 28, 4);
    drawLeaf(390, 810, 1.25, 145, 28, -4);
    drawLeaf(355, 810, 0.08, 150, 25, 3);
    drawLeaf(335, 810, -1.7, 115, 23, 2);
    drawLeaf(380, 810, 1.75, 115, 23, -2);
}

// ========================================
// رسم الباقة مع مراحل النمو
// ========================================

function drawBouquet(time) {
    const elapsed = time - startTime;

    const sorted = [...flowers].sort((a, b) => a.y - b.y);

    // السيقان الرئيسية
    sorted.forEach(flower => {
        const delay = (flower.phase - 1) * 450;
        const flowerTime = elapsed - delay;

        const stemProgress = easeOut(flowerTime / 1800);

        drawStem(
            350, 820,
            flower.x, flower.y,
            (flower.x - 350) * 0.28,
            4,
            stemProgress
        );
    });

    drawLeaves();

    // السيقان الثلاث العلوية تنمو تدريجياً
    topFlowers.forEach(flower => {
        const flowerTime = elapsed - flower.bloomDelay;

        const stemProgress = easeOut(flowerTime / 1800);

        drawStem(
            flower.stemX,
            flower.stemY,
            flower.x,
            flower.y,
            flower.bend,
            3,
            stemProgress
        );
    });

    // تفتح الزهور العلوية
    topFlowers.forEach(flower => {
        const flowerTime = elapsed - flower.bloomDelay;

        const bloom = easeOut(
            (flowerTime - 900) / 2200
        );

        drawLily(flower, time, bloom);
    });

    // تفتح الزهور العشر الأساسية
    sorted.forEach(flower => {
        const delay = (flower.phase - 1) * 450;
        const flowerTime = elapsed - delay;

        const bloom = easeOut(
            (flowerTime - 1100) / 2600
        );

        drawLily(flower, time, bloom);
    });
}

// ========================================
// الحركة الرئيسية
// ========================================

function animate(time) {
    if (startTime === null) {
        startTime = time;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    ctx.save();

    ctx.translate(offsetX, offsetY);
    ctx.scale(S, S);

    drawBouquet(time);

    ctx.restore();

    requestAnimationFrame(animate);
}

requestAnimationFrame(animate);