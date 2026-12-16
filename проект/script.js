document.addEventListener("DOMContentLoaded", function() {
    var bulbs = parseInt(localStorage.getItem("es_bulbs") || "100", 10);
    var currentLvl = null;
    var wires = new Array();
    var selectedPort = null;
    var mainPowerOn = false;
    var breakerStates = {};
    var testerMode = false;
    var blitzTimer = null;
    var blitzTimeLeft = 90;
    var isLevelCompleted = false;

    var audioCtx = null;
    function playTone(type) {
        try {
            if (!audioCtx) {
                var AC = window.AudioContext || window.webkitAudioContext;
                audioCtx = new AC();
            }
            if (audioCtx.state === "suspended") audioCtx.resume();
            var osc = audioCtx.createOscillator();
            var gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            var now = audioCtx.currentTime;

            if (type === "select") {
                osc.type = "sine";
                osc.frequency.setValueAtTime(520, now);
                gain.gain.setValueAtTime(0.08, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
                osc.start(now);
                osc.stop(now + 0.06);
            } else if (type === "wire") {
                osc.type = "triangle";
                osc.frequency.setValueAtTime(680, now);
                osc.frequency.exponentialRampToValueAtTime(980, now + 0.09);
                gain.gain.setValueAtTime(0.1, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
                osc.start(now);
                osc.stop(now + 0.09);
            } else if (type === "switch") {
                osc.type = "square";
                osc.frequency.setValueAtTime(160, now);
                osc.frequency.exponentialRampToValueAtTime(75, now + 0.07);
                gain.gain.setValueAtTime(0.12, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
                osc.start(now);
                osc.stop(now + 0.07);
            } else if (type === "boom") {
                osc.type = "sawtooth";
                osc.frequency.setValueAtTime(140, now);
                osc.frequency.exponentialRampToValueAtTime(32, now + 0.45);
                gain.gain.setValueAtTime(0.25, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
                osc.start(now);
                osc.stop(now + 0.45);
            } else if (type === "win") {
                var notes = new Array(523.25, 659.25, 783.99, 1046.5);
                notes.forEach(function(freq, idx) {
                    var o = audioCtx.createOscillator();
                    var g = audioCtx.createGain();
                    o.type = "triangle";
                    o.connect(g);
                    g.connect(audioCtx.destination);
                    var t0 = now + idx * 0.1;
                    o.frequency.setValueAtTime(freq, t0);
                    g.gain.setValueAtTime(0.12, t0);
                    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.25);
                    o.start(t0);
                    o.stop(t0 + 0.25);
                });
            }
        } catch (e) {}
    }

    function el(id) {
        return document.getElementById(id);
    }

    function updateWalletUI() {
        if (el("wal-disp")) el("wal-disp").textContent = "💡 " + bulbs + " лампочок";
        if (el("sim-wal")) el("sim-wal").textContent = "💡 " + bulbs;
        localStorage.setItem("es_bulbs", bulbs);
    }
    updateWalletUI();

    if (el("bonus-btn")) {
        el("bonus-btn").addEventListener("click", function() {
            bulbs += 100;
            updateWalletUI();
            el("bonus-btn").disabled = true;
            el("bonus-btn").textContent = "Отримано!";
            playTone("win");
        });
    }

    document.querySelectorAll(".tab-btn").forEach(function(btn) {
        btn.addEventListener("click", function() {
            document.querySelectorAll(".tab-btn").forEach(function(b) { b.classList.remove("active"); });
            document.querySelectorAll(".tab-content").forEach(function(c) { c.classList.add("hidden"); });
            btn.classList.add("active");
            el(btn.dataset.tab).classList.remove("hidden");
            playTone("select");
        });
    });

    document.querySelectorAll(".sub-tab-btn").forEach(function(btn) {
        btn.addEventListener("click", function() {
            document.querySelectorAll(".sub-tab-btn").forEach(function(b) { b.classList.remove("active"); });
            document.querySelectorAll(".sub-box").forEach(function(c) { c.classList.add("hidden"); });
            btn.classList.add("active");
            el(btn.dataset.sub).classList.remove("hidden");
            playTone("select");
        });
    });

    if (el("c-kw")) {
        el("c-kw").addEventListener("input", function() {
            var kw = parseFloat(el("c-kw").value) || 0;
            var amp = (kw * 1000) / 220;
            var br = "C10 (10A)", cab = "ВВГнг 3×1.5 мм²", cls = "cg";
            if (amp > 10 && amp <= 16) { br = "C16 (16A)"; cab = "ВВГнг 3×2.5 мм²"; cls = "cb"; }
            else if (amp > 16 && amp <= 25) { br = "C25 (25A)"; cab = "ВВГнг 3×4.0 мм²"; cls = "cy"; }
            else if (amp > 25) { br = "C32 (32A)"; cab = "ВВГнг 3×6.0 мм²"; cls = "cr"; }
            el("c-out").innerHTML = "Струм: <strong>" + amp.toFixed(1) + " A</strong> ➔ Автомат: <strong class='" + cls + "'>" + br + "</strong> ➔ Кабель: <strong class='cg'>" + cab + "</strong>";
        });
    }

    var LOAD_VARIANTS = {
        10: new Array(
            { title: "LED Освітлення", pwr: "0.3 кВт (1.4A)", amp: 1.4, ico: "💡" },
            { title: "Люстра + Бра", pwr: "0.6 кВт (2.7A)", amp: 2.7, ico: "🛋️" },
            { title: "Трекове світло", pwr: "0.9 кВт (4.1A)", amp: 4.1, ico: "🔦" },
            { title: "Вуличні ліхтарі", pwr: "1.5 кВт (6.8A)", amp: 6.8, ico: "🏮" }
        ),
        16: new Array(
            { title: "Бойлер 80л", pwr: "2.2 кВт (10.0A)", amp: 10.0, ico: "🚿" },
            { title: "Пральна машина", pwr: "2.5 кВт (11.4A)", amp: 11.4, ico: "🧺" },
            { title: "Посудомийка", pwr: "2.4 кВт (10.9A)", amp: 10.9, ico: "🍽️" },
            { title: "Мікрохвильовка + Чайник", pwr: "3.1 кВт (14.1A)", amp: 14.1, ico: "🫖" }
        ),
        20: new Array(
            { title: "Духова шафа", pwr: "3.8 кВт (17.3A)", amp: 17.3, ico: "♨️" },
            { title: "Тепла підлога", pwr: "3.9 кВт (17.7A)", amp: 17.7, ico: "🌡️" },
            { title: "Кондиціонер інверт.", pwr: "4.0 кВт (18.2A)", amp: 18.2, ico: "❄️" }
        ),
        25: new Array(
            { title: "Варильна поверхня", pwr: "4.6 кВт (20.9A)", amp: 20.9, ico: "🍳" },
            { title: "Сауна / Камʼянка", pwr: "5.0 кВт (22.7A)", amp: 22.7, ico: "🧖" },
            { title: "Проточний нагрівач", pwr: "4.8 кВт (21.8A)", amp: 21.8, ico: "🔥" }
        ),
        32: new Array(
            { title: "Електроплита 4 конфорки", pwr: "6.4 кВт (29.1A)", amp: 29.1, ico: "🍳" },
            { title: "Електрокотел 6.5 кВт", pwr: "6.5 кВт (29.5A)", amp: 29.5, ico: "🔥" },
            { title: "Зарядка електрокара", pwr: "6.2 кВт (28.2A)", amp: 28.2, ico: "⚡" }
        )
    };

    function pickVariant(ampClass, usedTitles) {
        var pool = LOAD_VARIANTS[ampClass] || LOAD_VARIANTS[16];
        var free = pool.filter(function(item) { return usedTitles.indexOf(item.title) === -1; });
        var list = free.length > 0 ? free : pool;
        var chosen = list[Math.floor(Math.random() * list.length)];
        usedTitles.push(chosen.title);
        return chosen;
    }

    function randomizeLevelLoads(lvl) {
        if (!lvl.randomLoads) return;
        var usedTitles = new Array();
        lvl.loads.forEach(function(ld) {
            var v = pickVariant(ld.ampClass, usedTitles);
            ld.title = v.title;
            ld.pwr = v.pwr;
            ld.amp = v.amp;
            ld.ico = v.ico;
        });
    }

    var LEVELS = {
        tutorial: {
            title: "🎓 Навчання (220В)", reward: 15, cost: 0, mode: "220",
            task: "Зʼєднайте Ввід L через ввідний автомат на вхід автомата Світло C10, вихід на лампу. Ввід N на шину N, а звідти на лампу. Увімкніть живлення!",
            hintWires: new Array(
                { a: "IN-L", b: "MAIN-IN" }, { a: "MAIN-OUT", b: "B1-IN" }, { a: "B1-OUT", b: "L1-L" },
                { a: "IN-N", b: "BUS-N1" }, { a: "BUS-N2", b: "L1-N" }
            ),
            inputs: new Array({ id: "IN-L", label: "L (220В)" }, { id: "IN-N", label: "N (Нуль)" }),
            mainSwitch: { id: "MAIN", title: "Ввідний автомат C25", in: "MAIN-IN", out: "MAIN-OUT" },
            buses: new Array({ title: "Шина N (Нульова)", ports: new Array("BUS-N1", "BUS-N2") }),
            breakers: new Array({ id: "B1", name: "Світло C10", amp: 10, in: "B1-IN", out: "B1-OUT" }),
            loads: new Array({ id: "L1", title: "Люстра (LED)", pwr: "0.1 кВт (0.5A)", amp: 0.5, ico: "💡", l: "L1-L", n: "L1-N" }),
            checkWin: function(s) { return s.loadsOn.indexOf("L1") !== -1; }
        },
        easy: {
            title: "🏠 Квартира (2 лінії)", reward: 25, cost: 0, mode: "220", randomLoads: true,
            task: "Підберіть правильні автомати (C10 та C16) під потужність споживачів у перемішаному щитку!",
            hintWires: new Array(
                { a: "IN-L", b: "MAIN-IN" }, { a: "MAIN-OUT", b: "B1-IN" }, { a: "MAIN-OUT", b: "B2-IN" },
                { a: "B1-OUT", b: "L1-L" }, { a: "B2-OUT", b: "L2-L" },
                { a: "IN-N", b: "BUS-N1" }, { a: "BUS-N2", b: "L1-N" }, { a: "BUS-N3", b: "L2-N" }
            ),
            inputs: new Array({ id: "IN-L", label: "L (Фаза)" }, { id: "IN-N", label: "N (Нуль)" }),
            mainSwitch: { id: "MAIN", title: "Ввідний C32", in: "MAIN-IN", out: "MAIN-OUT" },
buses: new Array({ title: "Шина N", ports: new Array("BUS-N1", "BUS-N2", "BUS-N3") }),
breakers: new Array(
{ id: "B1", name: "Автомат C10", amp: 10, in: "B1-IN", out: "B1-OUT" },
{ id: "B2", name: "Автомат C16", amp: 16, in: "B2-IN", out: "B2-OUT" }
),
loads: new Array(
{ id: "L1", ampClass: 10, title: "Світло", pwr: "0.3 кВт (1.4A)", amp: 1.4, ico: "💡", l: "L1-L", n: "L1-N" },
{ id: "L2", ampClass: 16, title: "Бойлер", pwr: "2.2 кВт (10A)", amp: 10, ico: "🔌", l: "L2-L", n: "L2-N" }
),
checkWin: function(s) { return s.loadsOn.indexOf("L1") !== -1 && s.loadsOn.indexOf("L2") !== -1; }
},
blitz: {
title: "⏱️ Бліц-монтаж (90с)", reward: 60, cost: 0, mode: "220", timer: 90, randomLoads: true,
task: "Швидко зберіть 3 випадкові лінії відповідно до номіналів автоматів до кінця таймера!",
hintWires: new Array(
{ a: "IN-L", b: "MAIN-IN" }, { a: "MAIN-OUT", b: "B1-IN" }, { a: "MAIN-OUT", b: "B2-IN" }, { a: "MAIN-OUT", b: "B3-IN" },
{ a: "B1-OUT", b: "L1-L" }, { a: "B2-OUT", b: "L2-L" }, { a: "B3-OUT", b: "L3-L" },
{ a: "IN-N", b: "BUS-N1" }, { a: "BUS-N2", b: "L1-N" }, { a: "BUS-N3", b: "L2-N" }, { a: "BUS-N4", b: "L3-N" }
),
inputs: new Array({ id: "IN-L", label: "L" }, { id: "IN-N", label: "N" }),
mainSwitch: { id: "MAIN", title: "Ввідний C40", in: "MAIN-IN", out: "MAIN-OUT" },
buses: new Array({ title: "Шина N", ports: new Array("BUS-N1", "BUS-N2", "BUS-N3", "BUS-N4") }),
breakers: new Array(
{ id: "B1", name: "Автомат C10", amp: 10, in: "B1-IN", out: "B1-OUT" },
{ id: "B2", name: "Автомат C16", amp: 16, in: "B2-IN", out: "B2-OUT" },
{ id: "B3", name: "Автомат C25", amp: 25, in: "B3-IN", out: "B3-OUT" }
),
loads: new Array(
{ id: "L1", ampClass: 10, title: "Освітлення", pwr: "0.5 кВт (2.3A)", amp: 2.3, ico: "💡", l: "L1-L", n: "L1-N" },
{ id: "L2", ampClass: 16, title: "Бойлер", pwr: "2.5 кВт (11.4A)", amp: 11.4, ico: "🚿", l: "L2-L", n: "L2-N" },
{ id: "L3", ampClass: 25, title: "Варильна", pwr: "4.5 кВт (20.5A)", amp: 20.5, ico: "🍳", l: "L3-L", n: "L3-N" }
),
checkWin: function(s) { return s.loadsOn.length === 3; }
},
hard: {
title: "🏡 Котедж (4 лінії)", reward: 50, cost: 0, mode: "220", randomLoads: true,
task: "Усі автомати та прилади перемішані! Зіставте струм кожного споживача з номіналом автомата (C10, C16, C20, C32).",
hintWires: new Array(
{ a: "IN-L", b: "MAIN-IN" }, { a: "MAIN-OUT", b: "B1-IN" }, { a: "MAIN-OUT", b: "B2-IN" }, { a: "MAIN-OUT", b: "B3-IN" }, { a: "MAIN-OUT", b: "B4-IN" },
{ a: "B1-OUT", b: "L1-L" }, { a: "B2-OUT", b: "L2-L" }, { a: "B3-OUT", b: "L3-L" }, { a: "B4-OUT", b: "L4-L" },
{ a: "IN-N", b: "BUS-N1" }, { a: "BUS-N2", b: "L1-N" }, { a: "BUS-N3", b: "L2-N" }, { a: "BUS-N4", b: "L3-N" }, { a: "BUS-N5", b: "L4-N" }
),
inputs: new Array({ id: "IN-L", label: "L (220В)" }, { id: "IN-N", label: "N (Нуль)" }),
mainSwitch: { id: "MAIN", title: "Ввідний C50", in: "MAIN-IN", out: "MAIN-OUT" },
buses: new Array({ title: "Шина N", ports: new Array("BUS-N1", "BUS-N2", "BUS-N3", "BUS-N4", "BUS-N5") }),
breakers: new Array(
{ id: "B1", name: "Автомат C10", amp: 10, in: "B1-IN", out: "B1-OUT" },
{ id: "B2", name: "Автомат C16", amp: 16, in: "B2-IN", out: "B2-OUT" },
{ id: "B3", name: "Автомат C20", amp: 20, in: "B3-IN", out: "B3-OUT" },
{ id: "B4", name: "Автомат C32", amp: 32, in: "B4-IN", out: "B4-OUT" }
),
loads: new Array(
{ id: "L1", ampClass: 10, title: "Світло", pwr: "0.4 кВт (1.8A)", amp: 1.8, ico: "💡", l: "L1-L", n: "L1-N" },
{ id: "L2", ampClass: 16, title: "Бойлер", pwr: "2.2 кВт (10A)", amp: 10, ico: "🚿", l: "L2-L", n: "L2-N" },
{ id: "L3", ampClass: 20, title: "Духовка", pwr: "3.8 кВт (17.3A)", amp: 17.3, ico: "♨️", l: "L3-L", n: "L3-N" },
{ id: "L4", ampClass: 32, title: "Електроплита", pwr: "6.5 кВт (29.5A)", amp: 29.5, ico: "🍳", l: "L4-L", n: "L4-N" }
),
checkWin: function(s) { return s.loadsOn.length === 4; }
},
rcd: {
title: "🛡️ Реле напруги + УЗО", reward: 90, cost: 0, mode: "220",
task: "Підключіть Ввід ➔ Реле напруги (Зубр) ➔ УЗО 30мА ➔ Автомати. Увага: нуль після УЗО йде на окрему шину N-УЗО!",
hintWires: new Array(
{ a: "IN-L", b: "MAIN-IN" }, { a: "MAIN-OUT", b: "RN-LIN" }, { a: "IN-N", b: "RN-NIN" },
{ a: "RN-LOUT", b: "RCD-LIN" }, { a: "RN-NOUT", b: "RCD-NIN" },
{ a: "RCD-LOUT", b: "B1-IN" }, { a: "RCD-LOUT", b: "B2-IN" },
{ a: "RCD-NOUT", b: "BUS-RCD1" }, { a: "BUS-RCD2", b: "L1-N" }, { a: "BUS-RCD3", b: "L2-N" },
{ a: "B1-OUT", b: "L1-L" }, { a: "B2-OUT", b: "L2-L" }
),
inputs: new Array({ id: "IN-L", label: "Ввід L" }, { id: "IN-N", label: "Ввід N" }),
mainSwitch: { id: "MAIN", title: "Ввідний C40", in: "MAIN-IN", out: "MAIN-OUT" },
buses: new Array({ title: "Шина N (після УЗО)", ports: new Array("BUS-RCD1", "BUS-RCD2", "BUS-RCD3") }),
extraModules: new Array(
{ title: "Реле напруги 40A", ports: new Array({ id: "RN-LIN", lbl: "L вх" }, { id: "RN-NIN", lbl: "N вх" }, { id: "RN-LOUT", lbl: "L вих" }, { id: "RN-NOUT", lbl: "N вих" }) },
{ title: "УЗО 40A / 30mA", ports: new Array({ id: "RCD-LIN", lbl: "1 (L)" }, { id: "RCD-NIN", lbl: "N вх" }, { id: "RCD-LOUT", lbl: "2 (L)" }, { id: "RCD-NOUT", lbl: "N вих" }) }
),
breakers: new Array(
{ id: "B1", name: "Автомат C16", amp: 16, in: "B1-IN", out: "B1-OUT" },
{ id: "B2", name: "Автомат C10", amp: 10, in: "B2-IN", out: "B2-OUT" }
),
loads: new Array(
{ id: "L1", title: "Пральна машина", pwr: "2.4 кВт (11A)", amp: 11, ico: "🧺", l: "L1-L", n: "L1-N" },
{ id: "L2", title: "Світло ванної", pwr: "0.2 кВт (0.9A)", amp: 0.9, ico: "💡", l: "L2-L", n: "L2-N" }
),
checkWin: function(s) { return s.loadsOn.length === 2; }
},
gen: {
title: "🔋 Генератор (Рубильник I-0-II)", reward: 100, cost: 0, mode: "220",
task: "У мережі блекаут (Місто L знеструмлений)! Підключіть Генератор (L та N) на вхід II перекидного рубильника, а його вихід — на споживачів.",
hintWires: new Array(
{ a: "GEN-L", b: "SW-L2" }, { a: "GEN-N", b: "SW-N2" },
{ a: "SW-LOUT", b: "B1-IN" }, { a: "SW-LOUT", b: "B2-IN" },
{ a: "SW-NOUT", b: "BUS-N1" }, { a: "BUS-N2", b: "L1-N" }, { a: "BUS-N3", b: "L2-N" },
{ a: "B1-OUT", b: "L1-L" }, { a: "B2-OUT", b: "L2-L" }
),
inputs: new Array({ id: "IN-L", label: "Місто L (0В)", dead: true }, { id: "GEN-L", label: "Генератор L" }, { id: "GEN-N", label: "Генератор N" }),
mainSwitch: { id: "MAIN", title: "Рубильник I-0-II (ГЕН)", in: "SW-L2", out: "SW-LOUT" },
buses: new Array({ title: "Шина N будинку", ports: new Array("BUS-N1", "BUS-N2", "BUS-N3") }),
extraModules: new Array({ title: "Нульові клеми рубильника", ports: new Array({ id: "SW-N2", lbl: "N Ген" }, { id: "SW-NOUT", lbl: "N Вих" }) }),
breakers: new Array(
{ id: "B1", name: "Автомат C10", amp: 10, in: "B1-IN", out: "B1-OUT" },
{ id: "B2", name: "Автомат C16", amp: 16, in: "B2-IN", out: "B2-OUT" }
),
loads: new Array(
{ id: "L1", title: "Газовий котел", pwr: "0.3 кВт (1.4A)", amp: 1.4, ico: "🔥", l: "L1-L", n: "L1-N" },
{ id: "L2", title: "Холодильник + WiFi", pwr: "0.8 кВт (3.6A)", amp: 3.6, ico: "❄️", l: "L2-L", n: "L2-N" }
),
checkWin: function(s) { return s.loadsOn.length === 2; }
},
office: {
title: "🏢 Офіс та Серверна", reward: 80, cost: 0, mode: "220", randomLoads: true,
task: "Автомати та обладнання офісу перемішані! Підключіть кожну лінію до відповідного автомата.",
hintWires: new Array(
{ a: "IN-L", b: "MAIN-IN" }, { a: "MAIN-OUT", b: "B1-IN" }, { a: "MAIN-OUT", b: "B2-IN" }, { a: "MAIN-OUT", b: "B3-IN" }, { a: "MAIN-OUT", b: "B4-IN" }, { a: "MAIN-OUT", b: "B5-IN" },
{ a: "B1-OUT", b: "L1-L" }, { a: "B2-OUT", b: "L2-L" }, { a: "B3-OUT", b: "L3-L" }, { a: "B4-OUT", b: "L4-L" }, { a: "B5-OUT", b: "L5-L" },
{ a: "IN-N", b: "BUS-N1" }, { a: "BUS-N2", b: "L1-N" }, { a: "BUS-N3", b: "L2-N" }, { a: "BUS-N4", b: "L3-N" }, { a: "BUS-N5", b: "L4-N" }, { a: "BUS-N6", b: "L5-N" }
),
inputs: new Array({ id: "IN-L", label: "Ввід L" }, { id: "IN-N", label: "Ввід N" }),
mainSwitch: { id: "MAIN", title: "Ввідний C63", in: "MAIN-IN", out: "MAIN-OUT" },
buses: new Array({ title: "Шина N", ports: new Array("BUS-N1", "BUS-N2", "BUS-N3", "BUS-N4", "BUS-N5", "BUS-N6") }),
breakers: new Array(
{ id: "B1", name: "Автомат C10", amp: 10, in: "B1-IN", out: "B1-OUT" },
{ id: "B2", name: "Автомат C16", amp: 16, in: "B2-IN", out: "B2-OUT" },
{ id: "B3", name: "Автомат C16", amp: 16, in: "B3-IN", out: "B3-OUT" },
{ id: "B4", name: "Автомат C20", amp: 20, in: "B4-IN", out: "B4-OUT" },
{ id: "B5", name: "Автомат C25", amp: 25, in: "B5-IN", out: "B5-OUT" }
),
loads: new Array(
{ id: "L1", ampClass: 10, title: "LED Офіс", pwr: "0.8 кВт (3.6A)", amp: 3.6, ico: "💡", l: "L1-L", n: "L1-N" },
{ id: "L2", ampClass: 16, title: "Серверна стійка", pwr: "2.5 кВт (11.4A)", amp: 11.4, ico: "🖥️", l: "L2-L", n: "L2-N" },
{ id: "L3", ampClass: 16, title: "Компʼютери", pwr: "2.2 кВт (10A)", amp: 10, ico: "💻", l: "L3-L", n: "L3-N" },
{ id: "L4", ampClass: 20, title: "Кавомашина проф.", pwr: "3.8 кВт (17.3A)", amp: 17.3, ico: "☕", l: "L4-L", n: "L4-N" },
{ id: "L5", ampClass: 25, title: "Кондиціонер", pwr: "4.6 кВт (20.9A)", amp: 20.9, ico: "❄️", l: "L5-L", n: "L5-N" }
),
checkWin: function(s) { return s.loadsOn.length === 5; }
},
hardcore: {
title: "💀 Хардкор (4 лінії)", reward: 120, cost: 0, mode: "220", hardcore: true, randomLoads: true,
task: "Режим Хардкор: випадковий набір навантажень та перемішані автомати! Без підказок і пробника.",
inputs: new Array({ id: "IN-L", label: "L" }, { id: "IN-N", label: "N" }),
mainSwitch: { id: "MAIN", title: "Ввідний C50", in: "MAIN-IN", out: "MAIN-OUT" },
buses: new Array({ title: "Шина N", ports: new Array("BUS-N1", "BUS-N2", "BUS-N3", "BUS-N4", "BUS-N5") }),
breakers: new Array(
{ id: "B1", name: "C10", amp: 10, in: "B1-IN", out: "B1-OUT" },
{ id: "B2", name: "C16", amp: 16, in: "B2-IN", out: "B2-OUT" },
{ id: "B3", name: "C25", amp: 25, in: "B3-IN", out: "B3-OUT" },
{ id: "B4", name: "C32", amp: 32, in: "B4-IN", out: "B4-OUT" }
),
loads: new Array(
{ id: "L1", ampClass: 10, title: "Світло", pwr: "1.1 кВт (5A)", amp: 5, ico: "💡", l: "L1-L", n: "L1-N" },
{ id: "L2", ampClass: 16, title: "Пральна", pwr: "2.6 кВт (12A)", amp: 12, ico: "🧺", l: "L2-L", n: "L2-N" },
{ id: "L3", ampClass: 25, title: "Духовка", pwr: "4.6 кВт (20.9A)", amp: 20.9, ico: "♨️", l: "L3-L", n: "L3-N" },
{ id: "L4", ampClass: 32, title: "Електрокотел", pwr: "6.4 кВт (29.1A)", amp: 29.1, ico: "🔥", l: "L4-L", n: "L4-N" }
),
checkWin: function(s) { return s.loadsOn.length === 4; }
},
a_relay: {
title: "🔦 ПТФ / LED-балка через Реле", reward: 75, cost: 0, mode: "12v",
task: "Підключіть LED-балку через 4-контактне реле: АКБ(+) ➔ Запобіжник 15A ➔ Клема 30. Клема 87 ➔ LED(+). Кнопка(+) ➔ Клема 86. Клема 85 та LED(-) ➔ Кузов(-).",
hintWires: new Array(
{ a: "BAT-P", b: "F1-IN" }, { a: "F1-OUT", b: "REL-30" }, { a: "REL-87", b: "LED-P" },
{ a: "BTN-P", b: "REL-86" }, { a: "REL-85", b: "GND-1" }, { a: "LED-M", b: "GND-2" }
),
inputs: new Array({ id: "BAT-P", label: "АКБ +12В" }, { id: "BTN-P", label: "Кнопка (+)" }),
mainSwitch: { id: "MAIN", title: "Замок запалювання (ВКЛ)", in: "IGN-IN", out: "IGN-OUT" },
buses: new Array({ title: "Маса кузова (-12V)", ports: new Array("GND-1", "GND-2") }),
extraModules: new Array({ title: "4-контактне реле 12V", ports: new Array({ id: "REL-30", lbl: "30 (Сил+)" }, { id: "REL-87", lbl: "87 (Вих+)" }, { id: "REL-86", lbl: "86 (Упр+)" }, { id: "REL-85", lbl: "85 (Маса)" }) }),
breakers: new Array({ id: "F1", name: "Запобіжник 15A", amp: 15, in: "F1-IN", out: "F1-OUT" }),
loads: new Array({ id: "LED", title: "LED-балка 120W", pwr: "12V / 10A", amp: 10, ico: "🔦", l: "LED-P", n: "LED-M" }),
customEval: function(hasPath) {
var coilOk = hasPath("BTN-P", "REL-86") && hasPath("REL-85", "GND-1");
var powerOk = hasPath("BAT-P", "F1-IN") && hasPath("F1-OUT", "REL-30") && hasPath("REL-87", "LED-P");
var gndOk = hasPath("LED-M", "GND-2");
return (mainPowerOn && breakerStates["F1"] && coilOk && powerOk && gndOk) ? new Array("LED") : new Array();
},
checkWin: function(s) { return s.loadsOn.indexOf("LED") !== -1; }
},
a_sub: {
title: "🔊 Сабвуфер та Підсилювач", reward: 85, cost: 0, mode: "12v",
task: "Підключіть підсилювач: АКБ(+) ➔ Запобіжник 30A ➔ Клема +12V. Магнітола REM ➔ Клема REM. Кузов(-) ➔ Клема GND. Вихід SUB(+/-) ➔ Сабвуфер.",
hintWires: new Array(
{ a: "BAT-P", b: "F1-IN" }, { a: "F1-OUT", b: "AMP-12" }, { a: "HU-REM", b: "AMP-REM" },
{ a: "GND-1", b: "AMP-GND" }, { a: "AMP-SP", b: "SUB-P" }, { a: "AMP-SM", b: "SUB-M" }
),
inputs: new Array({ id: "BAT-P", label: "АКБ +12В" }, { id: "HU-REM", label: "Магнітола REM" }),
mainSwitch: { id: "MAIN", title: "Магнітола (Живлення)", in: "IGN-IN", out: "IGN-OUT" },
buses: new Array({ title: "Кузов авто (-)", ports: new Array("GND-1") }),
extraModules: new Array({ title: "Підсилювач (Amplifier)", ports: new Array({ id: "AMP-12", lbl: "+12V" }, { id: "AMP-REM", lbl: "REM" }, { id: "AMP-GND", lbl: "GND" }, { id: "AMP-SP", lbl: "SUB+" }, { id: "AMP-SM", lbl: "SUB-" }) }),
breakers: new Array({ id: "F1", name: "Колба 30A", amp: 30, in: "F1-IN", out: "F1-OUT" }),
loads: new Array({ id: "SUB", title: "Сабвуфер 300W", pwr: "12V / 25A", amp: 25, ico: "🔊", l: "SUB-P", n: "SUB-M" }),
customEval: function(hasPath) {
var ampOn = mainPowerOn && breakerStates["F1"] && hasPath("BAT-P", "F1-IN") && hasPath("F1-OUT", "AMP-12") && hasPath("HU-REM", "AMP-REM") && hasPath("GND-1", "AMP-GND");
var subOk = hasPath("AMP-SP", "SUB-P") && hasPath("AMP-SM", "SUB-M");
return (ampOn && subOk) ? new Array("SUB") : new Array();
},
checkWin: function(s) { return s.loadsOn.indexOf("SUB") !== -1; }
},
a_leak: {
title: "🪫 Витік струму (Сідає АКБ)", reward: 80, cost: 25, mode: "12v",
task: "Акумулятор сідає за ніч (витік 1.8A)! Увімкніть вимірювання та вимикайте запобіжники в блоці, щоб відключити несправний плафон.",
presetWires: new Array(
{ a: "BAT-P", b: "F1-IN" }, { a: "BAT-P", b: "F2-IN" }, { a: "BAT-P", b: "F3-IN" },
{ a: "F1-OUT", b: "L1-P" }, { a: "F2-OUT", b: "L2-P" }, { a: "F3-OUT", b: "L3-P" },
{ a: "GND-1", b: "L1-M" }, { a: "GND-2", b: "L2-M" }, { a: "GND-3", b: "L3-M" }
),
inputs: new Array({ id: "BAT-P", label: "АКБ +12В" }),
mainSwitch: { id: "MAIN", title: "Амперметр витоку (АКБ)", in: "IGN-IN", out: "IGN-OUT" },
buses: new Array({ title: "Маса кузова (-)", ports: new Array("GND-1", "GND-2", "GND-3") }),
breakers: new Array(
{ id: "F1", name: "F1: Сигналізація 5A", amp: 5, in: "F1-IN", out: "F1-OUT" },
{ id: "F2", name: "F2: Плафон багаж. 7.5A", amp: 7.5, in: "F2-IN", out: "F2-OUT" },
{ id: "F3", name: "F3: Памʼять ЕБУ 10A", amp: 10, in: "F3-IN", out: "F3-OUT" }
),
loads: new Array(
{ id: "L1", title: "Охорона (Норма 0.03A)", pwr: "0.03A", amp: 0.03, ico: "📡", l: "L1-P", n: "L1-M" },
{ id: "L2", title: "Замкнутий плафон (1.8A!)", pwr: "1.80A ВИТІК!", amp: 1.8, ico: "🚨", l: "L2-P", n: "L2-M" },
{ id: "L3", title: "Блок ЕБУ (Норма 0.02A)", pwr: "0.02A", amp: 0.02, ico: "🧠", l: "L3-P", n: "L3-M" }
),
checkWin: function(s) { return mainPowerOn && s.loadsOn.indexOf("L1") !== -1 && s.loadsOn.indexOf("L3") !== -1 && s.loadsOn.indexOf("L2") === -1; }
},
a_fuse: {
title: "🚨 Аварія в дорозі (Блок авто)", reward: 75, cost: 25, mode: "12v",
task: "Машина заглохла вночі: обірвані дроти бензонасоса та ближнього світла. Відновіть живлення обох кіл!",
hintWires: new Array(
{ a: "BAT-P", b: "F1-IN" }, { a: "BAT-P", b: "F2-IN" },
{ a: "F1-OUT", b: "L1-P" }, { a: "F2-OUT", b: "L2-P" },
{ a: "GND-1", b: "L1-M" }, { a: "GND-2", b: "L2-M" }
),
presetWires: new Array({ a: "GND-1", b: "L1-M" }, { a: "BAT-P", b: "F1-IN" }),
inputs: new Array({ id: "BAT-P", label: "АКБ +12В" }),
mainSwitch: { id: "MAIN", title: "Запалювання (ВКЛ)", in: "IGN-IN", out: "IGN-OUT" },
buses: new Array({ title: "Маса кузова (-)", ports: new Array("GND-1", "GND-2") }),
breakers: new Array(
{ id: "F1", name: "F1: Бензонасос 15A", amp: 15, in: "F1-IN", out: "F1-OUT" },
{ id: "F2", name: "F2: Ближнє світло 10A", amp: 10, in: "F2-IN", out: "F2-OUT" }
),
loads: new Array(
{ id: "L1", title: "Бензонасос", pwr: "12V / 8A", amp: 8, ico: "⛽", l: "L1-P", n: "L1-M" },
{ id: "L2", title: "Ближнє світло фар", pwr: "12V / 9A", amp: 9, ico: "🚘", l: "L2-P", n: "L2-M" }
),
checkWin: function(s) { return s.loadsOn.indexOf("L1") !== -1 && s.loadsOn.indexOf("L2") !== -1; }
},
rep1: {
title: "🛠️ Виклик майстра №1", reward: 70, cost: 30, mode: "220",
task: "У квартирі вибиває світло! Хтось кинув перемичку між фазою і нулем на розетці (КЗ) та повісив плиту на автомат C10. Видаліть КЗ та перекиньте плиту на C32!",
presetWires: new Array(
{ a: "IN-L", b: "MAIN-IN" }, { a: "MAIN-OUT", b: "B1-IN" }, { a: "MAIN-OUT", b: "B2-IN" },
{ a: "B1-OUT", b: "L1-L" }, { a: "B2-OUT", b: "L2-L" },
{ a: "IN-N", b: "BUS-N1" }, { a: "BUS-N2", b: "L1-N" }, { a: "BUS-N3", b: "L2-N" },
{ a: "L1-L", b: "BUS-N2" }
),
inputs: new Array({ id: "IN-L", label: "Ввід L" }, { id: "IN-N", label: "Ввід N" }),
mainSwitch: { id: "MAIN", title: "Ввідний C40", in: "MAIN-IN", out: "MAIN-OUT" },
buses: new Array({ title: "Шина N", ports: new Array("BUS-N1", "BUS-N2", "BUS-N3") }),
breakers: new Array(
{ id: "B1", name: "Розетки C16", amp: 16, in: "B1-IN", out: "B1-OUT" },
{ id: "B2", name: "Слабкий C10", amp: 10, in: "B2-IN", out: "B2-OUT" },
{ id: "B3", name: "Силовий C32", amp: 32, in: "B3-IN", out: "B3-OUT" }
),
loads: new Array(
{ id: "L1", title: "Розетки кімнати", pwr: "2.0 кВт (9.1A)", amp: 9.1, ico: "🔌", l: "L1-L", n: "L1-N" },
{ id: "L2", title: "Електроплита", pwr: "5.5 кВт (25A)", amp: 25, ico: "🍳", l: "L2-L", n: "L2-N" }
),
checkWin: function(s) { return s.loadsOn.indexOf("L1") !== -1 && s.loadsOn.indexOf("L2") !== -1; }
},
rep2: {
title: "🚨 Виклик майстра №2", reward: 95, cost: 40, mode: "220",
task: "Аварія в підʼїзді: відгорів ввідний нуль N від шини, а на квартирі №2 переплутані фаза і нуль. Виправте схему та увімкніть обидві квартири!",
presetWires: new Array(
{ a: "IN-L", b: "MAIN-IN" }, { a: "MAIN-OUT", b: "B1-IN" }, { a: "MAIN-OUT", b: "B2-IN" },
{ a: "B1-OUT", b: "L1-L" }, { a: "BUS-N2", b: "L1-N" },
{ a: "B2-OUT", b: "L2-N" }, { a: "BUS-N3", b: "L2-L" }
),
inputs: new Array({ id: "IN-L", label: "Стояк L" }, { id: "IN-N", label: "Стояк N (Відгорів)" }),
mainSwitch: { id: "MAIN", title: "Рубильник поверху", in: "MAIN-IN", out: "MAIN-OUT" },
buses: new Array({ title: "Шина N поверху", ports: new Array("BUS-N1", "BUS-N2", "BUS-N3") }),
breakers: new Array(
{ id: "B1", name: "Кв. №1 (C25)", amp: 25, in: "B1-IN", out: "B1-OUT" },
{ id: "B2", name: "Кв. №2 (C25)", amp: 25, in: "B2-IN", out: "B2-OUT" }
),
loads: new Array(
{ id: "L1", title: "Квартира №1", pwr: "3.5 кВт (16A)", amp: 16, ico: "🏠", l: "L1-L", n: "L1-N" },
{ id: "L2", title: "Квартира №2", pwr: "4.0 кВт (18.2A)", amp: 18.2, ico: "🏠", l: "L2-L", n: "L2-N" }
),
checkWin: function(s) { return s.loadsOn.indexOf("L1") !== -1 && s.loadsOn.indexOf("L2") !== -1; }
}
};
document.querySelectorAll(".btn-level").forEach(function(btn) {
btn.addEventListener("click", function() {
var lvlKey = btn.dataset.lvl;
var cfg = LEVELS[lvlKey];
if (!cfg) return;
if (cfg.cost > 0 && bulbs < cfg.cost) {
alert("Недостатньо лампочок! Потрібно " + cfg.cost + " 💡. Натисніть +100 (Новий день) у меню.");
return;
}
if (cfg.cost > 0) { bulbs -= cfg.cost; updateWalletUI(); }
playTone("select");
startLevel(lvlKey);
});
});
function startLevel(lvlKey) {
currentLvl = LEVELS[lvlKey];
randomizeLevelLoads(currentLvl);
wires = new Array();
selectedPort = null;
mainPowerOn = false;
breakerStates = {};
testerMode = false;
isLevelCompleted = false;
clearInterval(blitzTimer);
el("main-menu").classList.add("hidden");
el("sim-screen").classList.remove("hidden");
el("lvl-title").textContent = currentLvl.title;
el("task-text").textContent = currentLvl.task;
el("btn-tester").disabled = !!currentLvl.hardcore;
el("btn-hint").disabled = !!currentLvl.hardcore || !currentLvl.hintWires;
el("btn-tester").classList.remove("active");
el("btn-tester").textContent = "🪛 Пробник (ВИМК)";
el("workspace").classList.remove("t-mode");
if (currentLvl.timer) {
blitzTimeLeft = currentLvl.timer;
el("timer-box").classList.remove("hidden");
el("timer-box").textContent = "⏱️ " + blitzTimeLeft + "с";
blitzTimer = setInterval(function() {
blitzTimeLeft--;
el("timer-box").textContent = "⏱️ " + blitzTimeLeft + "с";
if (blitzTimeLeft <= 0) {
clearInterval(blitzTimer);
playTone("boom");
logMsg("⏰ Час вийшов! Спробуйте ще раз.", "m-err");
mainPowerOn = false;
renderBoard();
}
}, 1000);
} else {
el("timer-box").classList.add("hidden");
}
currentLvl.breakers.forEach(function(b) { breakerStates[b.id] = true; });
renderBoard();
if (currentLvl.presetWires) {
currentLvl.presetWires.forEach(function(pair) { addWire(pair.a, pair.b, true); });
}
if (lvlKey === "tutorial") highlightNextTutorialStep();
logMsg("Зберіть схему, зʼєднуючи клеми кліками (ПКМ по клемі — зняти дріт).", "m-info");
}
el("btn-back").addEventListener("click", function() {
clearInterval(blitzTimer);
playTone("select");
el("sim-screen").classList.add("hidden");
el("main-menu").classList.remove("hidden");
});
el("btn-clear").addEventListener("click", function() {
wires = new Array();
selectedPort = null;
mainPowerOn = false;
playTone("switch");
updateSwitchUI();
drawWires();
evaluateCircuit();
logMsg("Всі дроти очищено.", "m-info");
});
el("btn-tester").addEventListener("click", function() {
testerMode = !testerMode;
playTone("select");
el("btn-tester").classList.toggle("active", testerMode);
el("btn-tester").textContent = testerMode ? "🪛 Пробник (АКТИВНИЙ)" : "🪛 Пробник (ВИМК)";
el("workspace").classList.toggle("t-mode", testerMode);
if (testerMode) {
selectedPort = null;
document.querySelectorAll(".port").forEach(function(p) { p.classList.remove("tut-hl"); });
logMsg("Режим пробника: торкніться будь-якої клеми, щоб перевірити наявність напруги.", "m-info");
}
});
el("btn-hint").addEventListener("click", function() {
if (!currentLvl.hintWires) return;
if (bulbs < 10) { logMsg("Недостатньо лампочок для підказки (потрібно 10 💡)!", "m-err"); return; }
var missing = currentLvl.hintWires.find(function(pair) {
return !wires.some(function(w) { return (w.from === pair.a && w.to === pair.b) || (w.from === pair.b && w.to === pair.a); });
});
if (!missing) { logMsg("Усі дроти вже підключені! Перевірте положення автоматів та ввідного рубильника.", "m-ok"); return; }
bulbs -= 10;
updateWalletUI();
playTone("select");
document.querySelectorAll(".port").forEach(function(p) { p.classList.remove("tut-hl"); });
var p1 = document.querySelector(".port[data-id='" + missing.a + "']");
var p2 = document.querySelector(".port[data-id='" + missing.b + "']");
if (p1) p1.classList.add("tut-hl");
if (p2) p2.classList.add("tut-hl");
logMsg("💡 Підказка (-10 💡): зʼєднайте підсвічені клеми (" + missing.a + " ➔ " + missing.b + ").", "m-info");
});
function highlightNextTutorialStep() {
if (!currentLvl.hintWires) return;
document.querySelectorAll(".port").forEach(function(p) { p.classList.remove("tut-hl"); });
var missing = currentLvl.hintWires.find(function(pair) {
return !wires.some(function(w) { return (w.from === pair.a && w.to === pair.b) || (w.from === pair.b && w.to === pair.a); });
});
if (missing) {
var p1 = document.querySelector(".port[data-id='" + missing.a + "']");
var p2 = document.querySelector(".port[data-id='" + missing.b + "']");
if (p1) p1.classList.add("tut-hl");
if (p2) p2.classList.add("tut-hl");
}
}
function makeTitleDiv(text) {
var d = document.createElement("div");
d.className = "mod-t";
d.textContent = text;
return d;
}
function shuffleArray(arr) {
var copy = arr.slice();
for (var i = copy.length - 1; i > 0; i--) {
var j = Math.floor(Math.random() * (i + 1));
var tmp = copy.slice(i, i + 1).pop();
var swap = copy.slice(j, j + 1).pop();
copy.splice(i, 1, swap);
copy.splice(j, 1, tmp);
}
return copy;
}
function renderBoard() {
var colL = el("col-left"), colM = el("col-mid"), colR = el("col-right");
colL.innerHTML = ""; colM.innerHTML = ""; colR.innerHTML = "";
var inMod = document.createElement("div");
inMod.className = "mod";
inMod.appendChild(makeTitleDiv(currentLvl.mode === "12v" ? "Джерело 12V DC" : "Ввід живлення 220В"));
var inRow = document.createElement("div");
inRow.className = "p-row";
currentLvl.inputs.forEach(function(inp) { inRow.appendChild(createPortWrap(inp.id, inp.label)); });
inMod.appendChild(inRow);
colL.appendChild(inMod);
if (currentLvl.mainSwitch) {
var ms = currentLvl.mainSwitch;
var swMod = document.createElement("div");
swMod.className = "mod";
swMod.appendChild(makeTitleDiv(ms.title));
var swBtn = document.createElement("button");
swBtn.type = "button";
swBtn.id = "main-sw-btn";
swBtn.className = "m-sw " + (mainPowerOn ? "on" : "off");
swBtn.textContent = mainPowerOn ? "⚡ ЖИВЛЕННЯ УВІМКНЕНО (ВИМК)" : "⏻ ПОДАТИ НАПРУГУ (УВІМК)";
swBtn.addEventListener("click", function() {
mainPowerOn = !mainPowerOn;
playTone("switch");
updateSwitchUI();
evaluateCircuit();
});
swMod.appendChild(swBtn);
if (currentLvl.mode === "220" || ms.in === "SW-L2") {
var pRow = document.createElement("div");
pRow.className = "p-row";
pRow.appendChild(createPortWrap(ms.in, "Вхід"));
pRow.appendChild(createPortWrap(ms.out, "Вихід"));
swMod.appendChild(pRow);
}
colL.appendChild(swMod);
}
if (currentLvl.buses) {
currentLvl.buses.forEach(function(bus) {
var bMod = document.createElement("div");
bMod.className = "mod";
bMod.appendChild(makeTitleDiv(bus.title));
var pGrid = document.createElement("div");
pGrid.className = "p-grid";
bus.ports.forEach(function(pid, idx) { pGrid.appendChild(createPortWrap(pid, "#" + (idx + 1))); });
bMod.appendChild(pGrid);
colL.appendChild(bMod);
});
}
if (currentLvl.extraModules) {
currentLvl.extraModules.forEach(function(em) {
var eMod = document.createElement("div");
eMod.className = "mod";
eMod.appendChild(makeTitleDiv(em.title));
var pGrid = document.createElement("div");
pGrid.className = "p-grid";
em.ports.forEach(function(pt) { pGrid.appendChild(createPortWrap(pt.id, pt.lbl)); });
eMod.appendChild(pGrid);
colM.appendChild(eMod);
});
}
var brMod = document.createElement("div");
brMod.className = "mod";
brMod.appendChild(makeTitleDiv(currentLvl.mode === "12v" ? "Блок запобіжників" : "Автоматичні вимикачі"));
var bList = document.createElement("div");
bList.className = "b-list";
var shouldShuffle = currentLvl.title.indexOf("Навчання") === -1;
var breakersToRender = shouldShuffle ? shuffleArray(currentLvl.breakers) : currentLvl.breakers;
breakersToRender.forEach(function(br) {
var item = document.createElement("div");
item.className = "g-br";
item.id = "br-box-" + br.id;
item.appendChild(createPortWrap(br.in, "Вхід"));
var inf = document.createElement("div");
inf.className = "gb-inf";
var nm = document.createElement("span");
nm.className = "gb-nm";
nm.textContent = br.name;
inf.appendChild(nm);
var sw = document.createElement("button");
sw.type = "button";
sw.id = "br-btn-" + br.id;
sw.className = "gb-sw " + (breakerStates[br.id] ? "on" : "off");
sw.textContent = breakerStates[br.id] ? "I (ВКЛ)" : "0 (ВИКЛ)";
sw.addEventListener("click", function() {
breakerStates[br.id] = !breakerStates[br.id];
playTone("switch");
item.classList.remove("hot");
updateSwitchUI();
evaluateCircuit();
});
inf.appendChild(sw);
item.appendChild(inf);
item.appendChild(createPortWrap(br.out, "Вихід"));
bList.appendChild(item);
});
brMod.appendChild(bList);
colM.appendChild(brMod);
var ldMod = document.createElement("div");
ldMod.className = "mod";
ldMod.appendChild(makeTitleDiv("Споживачі / Навантаження"));
var lList = document.createElement("div");
lList.className = "l-list";
var loadsToRender = shouldShuffle ? shuffleArray(currentLvl.loads) : currentLvl.loads;
loadsToRender.forEach(function(ld) {
var card = document.createElement("div");
card.className = "l-card";
card.id = "ld-card-" + ld.id;
var terms = document.createElement("div");
terms.className = "l-terms";
terms.appendChild(createPortWrap(ld.l, currentLvl.mode === "12v" ? "+" : "L"));
terms.appendChild(createPortWrap(ld.n, currentLvl.mode === "12v" ? "-" : "N"));
if (ld.pe) terms.appendChild(createPortWrap(ld.pe, "PE"));
card.appendChild(terms);
var stat = document.createElement("div");
stat.className = "l-stat";
var meta = document.createElement("div");
meta.className = "l-meta";
var tit = document.createElement("div");
tit.className = "l-tit";
tit.textContent = ld.title;
var pwr = document.createElement("div");
pwr.className = "l-pwr";
pwr.textContent = ld.pwr;
var ind = document.createElement("span");
ind.className = "ind";
ind.id = "ld-ind-" + ld.id;
ind.textContent = "ВИМК";
meta.appendChild(tit); meta.appendChild(pwr); meta.appendChild(ind);
var ico = document.createElement("div");
ico.className = "l-ico";
ico.textContent = ld.ico;
stat.appendChild(meta); stat.appendChild(ico);
card.appendChild(stat);
lList.appendChild(card);
});
ldMod.appendChild(lList);
colR.appendChild(ldMod);
setTimeout(drawWires, 40);
}
function createPortWrap(id, label) {
var wrap = document.createElement("div");
wrap.className = "p-wrap";
var btn = document.createElement("button");
btn.type = "button";
btn.className = "port";
btn.dataset.id = id;
btn.title = id;
btn.addEventListener("click", function() { onPortClick(id, btn); });
btn.addEventListener("contextmenu", function(e) {
e.preventDefault();
var prevLen = wires.length;
wires = wires.filter(function(w) { return w.from !== id && w.to !== id; });
if (wires.length < prevLen) {
playTone("switch");
drawWires();
evaluateCircuit();
logMsg("✂️ Дроти від клеми " + id + " відʼєднано.", "m-info");
}
});
var sp = document.createElement("span");
sp.textContent = label;
wrap.appendChild(btn);
wrap.appendChild(sp);
return wrap;
}
function updateSwitchUI() {
var mBtn = el("main-sw-btn");
if (mBtn) {
mBtn.className = "m-sw " + (mainPowerOn ? "on" : "off");
mBtn.textContent = mainPowerOn ? "⚡ ЖИВЛЕННЯ УВІМКНЕНО (ВИМК)" : "⏻ ПОДАТИ НАПРУГУ (УВІМК)";
}
currentLvl.breakers.forEach(function(br) {
var bBtn = el("br-btn-" + br.id);
if (bBtn) {
bBtn.className = "gb-sw " + (breakerStates[br.id] ? "on" : "off");
bBtn.textContent = breakerStates[br.id] ? "I (ВКЛ)" : "0 (ВИКЛ)";
}
});
}
function onPortClick(portId, btnEl) {
if (testerMode) {
var hotSet = getEnergizedPorts();
document.querySelectorAll(".port").forEach(function(p) { p.classList.remove("t-hot"); });
if (hotSet.has(portId)) {
btnEl.classList.add("t-hot");
playTone("wire");
logMsg("🪛 Пробник (" + portId + "): Є НАПРУГА (+)!", "m-err");
} else {
playTone("select");
logMsg("🪛 Пробник (" + portId + "): Напруги немає (0В / Маса).", "m-info");
}
return;
}
if (!selectedPort) {
selectedPort = portId;
btnEl.style.transform = "scale(1.3)";
btnEl.style.boxShadow = "0 0 12px #ffd700";
playTone("select");
logMsg("Обрано клему " + portId + ". Натисніть другу клему (ПКМ по клемі — зняти дріт).", "m-info");
} else {
document.querySelectorAll(".port").forEach(function(p) { p.style.transform = ""; p.style.boxShadow = ""; });
if (selectedPort !== portId) addWire(selectedPort, portId, false);
selectedPort = null;
}
}
function isNeutralOrMinus(id) {
if (!id) return false;
return id === "IN-N" || id === "GEN-N" || id.indexOf("BUS-N") !== -1 || id.indexOf("BUS-RCD") !== -1 ||
id.indexOf("-NIN") !== -1 || id.indexOf("-NOUT") !== -1 || id.indexOf("SW-N") !== -1 ||
id.slice(-2) === "-N" || id.indexOf("GND") !== -1 || id.slice(-2) === "-M" ||
id.slice(-3) === "-SM" || id.indexOf("85") !== -1;
}
function addWire(from, to, silent) {
var exists = wires.some(function(w) { return (w.from === from && w.to === to) || (w.from === to && w.to === from); });
if (exists) { logMsg("Ці клеми вже зʼєднані!", "m-info"); return; }
var color = "#ff3b30";
if (from.indexOf("PE") !== -1 || to.indexOf("PE") !== -1) color = "#2ecc71";
else if (isNeutralOrMinus(from) || isNeutralOrMinus(to)) color = "#111317";
wires.push({ from: from, to: to, color: color });
if (!silent) playTone("wire");
drawWires();
if (currentLvl.title.indexOf("Навчання") !== -1) highlightNextTutorialStep();
evaluateCircuit();
}
function getWirePoints(w, wsRect) {
var p1 = document.querySelector(".port[data-id='" + w.from + "']");
var p2 = document.querySelector(".port[data-id='" + w.to + "']");
if (!p1 || !p2) return null;
var r1 = p1.getBoundingClientRect(), r2 = p2.getBoundingClientRect();
var x1 = r1.left + r1.width / 2 - wsRect.left, y1 = r1.top + r1.height / 2 - wsRect.top;
var x2 = r2.left + r2.width / 2 - wsRect.left, y2 = r2.top + r2.height / 2 - wsRect.top;
var sag = Math.min(60, Math.abs(x2 - x1) * 0.25 + 20);
return { x1: x1, y1: y1, cx1: x1 + (x2 - x1) * 0.25, cy1: Math.max(y1, y2) + sag, cx2: x1 + (x2 - x1) * 0.75, cy2: Math.max(y1, y2) + sag, x2: x2, y2: y2 };
}
function drawWires() {
var canvas = el("wire-canvas"), ws = el("workspace");
if (!canvas || !ws) return;
document.querySelectorAll(".port").forEach(function(p) { p.classList.remove("connected", "wire-l", "wire-n", "wire-pe"); });
var wsRect = ws.getBoundingClientRect();
canvas.width = wsRect.width;
canvas.height = wsRect.height;
var ctx = canvas.getContext("2d");
ctx.clearRect(0, 0, canvas.width, canvas.height);
wires.forEach(function(w) {
var wireCls = "wire-l";
if (w.color === "#111317") wireCls = "wire-n";
else if (w.color === "#2ecc71") wireCls = "wire-pe";
var pFrom = document.querySelector(".port[data-id='" + w.from + "']");
var pTo = document.querySelector(".port[data-id='" + w.to + "']");
if (pFrom) pFrom.classList.add("connected", wireCls);
if (pTo) pTo.classList.add("connected", wireCls);
var pt = getWirePoints(w, wsRect);
if (!pt) return;
if (w.color === "#111317") {
ctx.beginPath(); ctx.moveTo(pt.x1, pt.y1);
ctx.bezierCurveTo(pt.cx1, pt.cy1, pt.cx2, pt.cy2, pt.x2, pt.y2);
ctx.strokeStyle = "#828997"; ctx.lineWidth = 6.5; ctx.lineCap = "round"; ctx.stroke();
}
ctx.beginPath(); ctx.moveTo(pt.x1, pt.y1);
ctx.bezierCurveTo(pt.cx1, pt.cy1, pt.cx2, pt.cy2, pt.x2, pt.y2);
ctx.strokeStyle = w.color; ctx.lineWidth = 4.5; ctx.lineCap = "round"; ctx.setLineDash(new Array()); ctx.stroke();
if (w.color === "#2ecc71") {
ctx.beginPath(); ctx.moveTo(pt.x1, pt.y1);
ctx.bezierCurveTo(pt.cx1, pt.cy1, pt.cx2, pt.cy2, pt.x2, pt.y2);
ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4.5; ctx.lineCap = "butt"; ctx.setLineDash(new Array(8, 8)); ctx.stroke(); ctx.setLineDash(new Array());
}
});
}
window.addEventListener("resize", drawWires);
function buildAdjacency(skipBreakerId) {
var adj = {};
function addEdge(a, b) {
if (!adj[a]) adj[a] = {};
if (!adj[b]) adj[b] = {};
adj[a][b] = true;
adj[b][a] = true;
}
wires.forEach(function(w) { addEdge(w.from, w.to); });
if (currentLvl.buses) {
currentLvl.buses.forEach(function(bus) {
for (var i = 0; i < bus.ports.length - 1; i++) {
var pA = bus.ports.slice(i, i + 1).pop();
var pB = bus.ports.slice(i + 1, i + 2).pop();
addEdge(pA, pB);
}
});
}
if (mainPowerOn && currentLvl.mainSwitch && (currentLvl.mode === "220" || currentLvl.mainSwitch.in === "SW-L2")) {
addEdge(currentLvl.mainSwitch.in, currentLvl.mainSwitch.out);
}
currentLvl.breakers.forEach(function(br) {
if (breakerStates[br.id] && br.id !== skipBreakerId) {
addEdge(br.in, br.out);
}
});
if (currentLvl.extraModules) {
currentLvl.extraModules.forEach(function(em) {
if (em.title.indexOf("Реле напруги") !== -1) { addEdge("RN-LIN", "RN-LOUT"); addEdge("RN-NIN", "RN-NOUT"); }
if (em.title.indexOf("УЗО") !== -1) { addEdge("RCD-LIN", "RCD-LOUT"); addEdge("RCD-NIN", "RCD-NOUT"); }
});
}
return adj;
}
function hasPath(start, target, adj) {
if (!adj) adj = buildAdjacency(null);
if (!adj[start]) return false;
var visited = {};
visited[start] = true;
var queue = new Array(start);
while (queue.length > 0) {
var curr = queue.shift();
if (curr === target) return true;
var neighbors = adj[curr] ? Object.keys(adj[curr]) : new Array();
for (var i = 0; i < neighbors.length; i++) {
var nxt = neighbors.slice(i, i + 1).pop();
if (!visited[nxt]) { visited[nxt] = true; queue.push(nxt); }
}
}
return false;
}
function getEnergizedPorts() {
var adj = buildAdjacency(null);
var hot = new Set();
if (!mainPowerOn) return hot;
var sources = currentLvl.inputs.filter(function(i) {
return !i.dead && (i.id.indexOf("-L") !== -1 || i.id.indexOf("-P") !== -1 || i.id.indexOf("REM") !== -1);
}).map(function(i) { return i.id; });
sources.forEach(function(src) {
hot.add(src);
if (!adj[src]) return;
var q = new Array(src);
while (q.length > 0) {
var c = q.shift();
var neighbors = adj[c] ? Object.keys(adj[c]) : new Array();
for (var i = 0; i < neighbors.length; i++) {
var nxt = neighbors.slice(i, i + 1).pop();
if (!hot.has(nxt)) { hot.add(nxt); q.push(nxt); }
}
}
});
return hot;
}
function evaluateCircuit() {
currentLvl.loads.forEach(function(ld) {
var card = el("ld-card-" + ld.id), ind = el("ld-ind-" + ld.id);
if (card) card.classList.remove("on");
if (ind) ind.textContent = "ВИМК";
});
if (!mainPowerOn) {
logMsg("Живлення вимкнено. Натисніть ПОДАТИ НАПРУГУ для перевірки роботи.", "m-info");
return;
}
var adj = buildAdjacency(null);
var liveSources = currentLvl.inputs.filter(function(i) { return !i.dead && (i.id.indexOf("-L") !== -1 || i.id.indexOf("-P") !== -1); }).map(function(i) { return i.id; });
var neutralSources = currentLvl.inputs.filter(function(i) { return i.id.indexOf("-N") !== -1; }).map(function(i) { return i.id; });
if (currentLvl.buses) {
currentLvl.buses.forEach(function(b) {
if (b.title.indexOf("Маса") !== -1 || b.title.indexOf("Кузов") !== -1) {
neutralSources.push(b.ports.slice(0, 1).pop());
}
});
}
for (var i = 0; i < liveSources.length; i++) {
var lSrc = liveSources.slice(i, i + 1).pop();
for (var j = 0; j < neutralSources.length; j++) {
var nSrc = neutralSources.slice(j, j + 1).pop();
if (hasPath(lSrc, nSrc, adj)) {
triggerShortCircuit("💥 КОРОТКЕ ЗАМИКАННЯ (КЗ)! Фаза (" + lSrc + ") зʼєднана з нулем (" + nSrc + ")!");
return;
}
}
if (adj["IN-PE"] && hasPath(lSrc, "IN-PE", adj)) {
triggerShortCircuit("⚡ НЕБЕЗПЕКА! Фаза потрапила на захисне заземлення PE!");
return;
}
}
var loadsOn = new Array();
var peConnected = new Array();
if (currentLvl.customEval) {
loadsOn = currentLvl.customEval(function(a, b) { return hasPath(a, b, adj); });
} else {
for (var k = 0; k < currentLvl.breakers.length; k++) {
var br = currentLvl.breakers.slice(k, k + 1).pop();
if (!breakerStates[br.id]) continue;
var totalAmp = 0;
var adjIsolated = buildAdjacency(br.id);
var brPowered = liveSources.some(function(src) { return hasPath(src, br.in, adj); });
if (brPowered) {
currentLvl.loads.forEach(function(ld) {
var hasL = hasPath(br.out, ld.l, adjIsolated);
var hasN = neutralSources.some(function(nsrc) { return hasPath(nsrc, ld.n, adj); });
if (hasL && hasN) totalAmp += ld.amp;
});
}
if (totalAmp > br.amp) {
breakerStates[br.id] = false;
var brBox = el("br-box-" + br.id);
if (brBox) brBox.classList.add("hot");
playTone("boom");
updateSwitchUI();
logMsg("🔥 ПЕРЕВАНТАЖЕННЯ! Струм " + totalAmp.toFixed(1) + "A перевищує номінал " + br.name + "! Автомат вибило.", "m-err");
return;
}
}
currentLvl.loads.forEach(function(ld) {
var hasL = liveSources.some(function(src) { return hasPath(src, ld.l, adj); });
var hasN = neutralSources.some(function(nsrc) { return hasPath(nsrc, ld.n, adj); });
if (hasL && hasN) loadsOn.push(ld.id);
if (ld.pe && hasPath("IN-PE", ld.pe, adj)) peConnected.push(ld.id);
});
}
loadsOn.forEach(function(id) {
var card = el("ld-card-" + id), ind = el("ld-ind-" + id);
if (card) card.classList.add("on");
if (ind) ind.textContent = "ПРАЦЮЄ";
});
if (!isLevelCompleted && currentLvl.checkWin({ loadsOn: loadsOn, peConnected: peConnected })) {
isLevelCompleted = true;
clearInterval(blitzTimer);
bulbs += currentLvl.reward;
updateWalletUI();
playTone("win");
logMsg("🎉 ЧУДОВА РОБОТА! Схема зібрана бездоганно. Нагорода: +" + currentLvl.reward + " 💡!", "m-ok");
} else if (loadsOn.length > 0) {
logMsg("Працює приладів: " + loadsOn.length + " із " + currentLvl.loads.length + ". Перевірте решту ліній та умову завдання.", "m-info");
} else {
logMsg("Напругу подано, але споживачі не ввімкнулися. Перевірте цілісність фази (L) та нуля (N).", "m-info");
}
}
function triggerShortCircuit(msg) {
mainPowerOn = false;
playTone("boom");
updateSwitchUI();
logMsg(msg, "m-err");
}
function logMsg(text, cls) {
var c = el("console-log");
if (c) { c.textContent = text; c.className = "clog " + (cls || "m-info"); }
}
});