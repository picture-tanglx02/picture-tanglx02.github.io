/* ==========================================================
   PICTURES · app.js — v4 Studio
   浏览 / 搜索 / 多选 / 收藏 / 灯箱 / 复制双域名链接 /
   上传（可选压缩算法，WebP + 目标体积自适应）/ 删除
   ========================================================== */
(function () {
  "use strict";

  /* ================= 配置 ================= */
  var OWNER = "picture-tanglx02";
  var REPO = "picture-tanglx02.github.io";
  var BRANCH = "main";
  var ROOT = "web/";
  var FILE_ROOT = "files/";
  var HOST_CUSTOM = "picture.tanglx.cn";
  var HOST_PAGES = "picture-tanglx02.github.io";
  var API_REPO = "https://api.github.com/repos/" + OWNER + "/" + REPO;
  var API_TREE = API_REPO + "/git/trees/" + BRANCH + "?recursive=1";
  var API_USER = "https://api.github.com/user";
  var IMG_RE = /\.(png|jpe?g|gif|webp|avif|svg|bmp)$/i;

  var CACHE_KEY = "tanglx-pictures-v6";
  var CACHE_TTL = 3 * 60 * 60 * 1000;
  var TOK_KEY = "tanglx-gh-token";
  var THEME_KEY = "tanglx-theme";
  var FAV_KEY = "tanglx-favs";
  var GATE_KEY = "tanglx-pictures-session";
  var GATE_USER = "admin";
  var GATE_PASS = "1234@abcd";

  var SEED = [
    ["web/2024/1710146299692.png", 64610],
    ["web/2024/1710146368786.png", 79819],
    ["web/2024/1711477455487.png", 35009],
    ["web/2024/1713964521863.png", 228430],
    ["web/2024/1713964524565.png", 228430],
    ["web/2024/1713965393012.png", 10835],
    ["web/2024/1713970603396.png", 10414],
    ["web/2024/1718695755122.png", 156239],
    ["web/2024/1718696511508.png", 119938],
    ["web/2025/1750662255565.png", 68279],
    ["web/2025/1764775552814.png", 13443],
    ["web/2025/信息收集.png", 27569],
    ["web/2025/微信图片_20250323210604.png", 208729],
    ["web/2026/avatar.jpg", 824934],
    ["web/logo/alipay.jpg", 88738],
    ["web/logo/avatar.jpg", 9046],
    ["web/logo/wall/wallhaven-3lmrev.jpg", 235774],
    ["web/logo/wall/wallhaven-wq7vep.png", 2285279],
    ["web/logo/weixin.jpg", 101451]
  ];

  /* ================= 工具 ================= */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function encPath(p) { return p.split("/").map(encodeURIComponent).join("/"); }
  function rawUrl(path) { return "https://raw.githubusercontent.com/" + OWNER + "/" + REPO + "/" + BRANCH + "/" + encPath(path); }
  function baseName(p) { return p.slice(p.lastIndexOf("/") + 1); }
  function extOf(p) { var i = p.lastIndexOf("."); return i > 0 ? p.slice(i + 1).toUpperCase() : ""; }
  function sizeText(b) {
    if (!b && b !== 0) return "—";
    if (b < 1024) return b + " B";
    if (b < 1048576) return Math.round(b / 1024) + " KB";
    return (b / 1048576).toFixed(1) + " MB";
  }
  function pad2(n) { return n < 10 ? "0" + n : String(n); }
  function dateText(ms) {
    if (!ms) return "—";
    var d = new Date(ms);
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }
  function stampOf(s) {
    if (!s) return 0;
    if (s.length === 13 && s.charAt(0) === "1") {
      var ms = Number(s);
      if (ms > 1e12 && ms < 4e12) return ms;
    }
    if (s.length >= 8) {
      var y = +s.slice(0, 4), mo = +s.slice(4, 6), d = +s.slice(6, 8);
      var h = s.length >= 10 ? +s.slice(8, 10) : 0;
      var mi = s.length >= 12 ? +s.slice(10, 12) : 0;
      var se = s.length >= 14 ? +s.slice(12, 14) : 0;
      if (y >= 2000 && y <= 2100 && mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && h < 24 && mi < 60 && se < 60) {
        return new Date(y, mo - 1, d, h, mi, se).getTime();
      }
    }
    return 0;
  }
  function timeOf(path) {
    var name = baseName(path).replace(/\.[^.]+$/, "");
    var runs = name.match(/\d{8,17}/g) || [];
    runs.sort(function (a, b) { return b.length - a.length; });
    for (var i = 0; i < runs.length; i++) { var t = stampOf(runs[i]); if (t) return t; }
    return 0;
  }
  function dirOf(path) {
    var rest = path.slice(path.indexOf("/") + 1);
    var i = rest.indexOf("/");
    return i > 0 ? rest.slice(0, i) : "未分类";
  }
  function fileCat(name) {
    var e = ((name.split(".").pop() || "")).toLowerCase();
    var map = {
      pdf: ["PDF", "文档", "#e5484d"],
      doc: ["DOC", "文档", "#2563eb"], docx: ["DOCX", "文档", "#2563eb"],
      txt: ["TXT", "文本", "#64748b"], md: ["MD", "文本", "#64748b"], rtf: ["RTF", "文档", "#2563eb"],
      xls: ["XLS", "表格", "#16a34a"], xlsx: ["XLSX", "表格", "#16a34a"], csv: ["CSV", "表格", "#16a34a"],
      ppt: ["PPT", "演示", "#ea580c"], pptx: ["PPTX", "演示", "#ea580c"],
      zip: ["ZIP", "压缩包", "#d97706"], rar: ["RAR", "压缩包", "#d97706"], "7z": ["7Z", "压缩包", "#d97706"],
      tar: ["TAR", "压缩包", "#d97706"], gz: ["GZ", "压缩包", "#d97706"],
      mp3: ["MP3", "音频", "#8b5cf6"], wav: ["WAV", "音频", "#8b5cf6"], flac: ["FLAC", "音频", "#8b5cf6"], m4a: ["M4A", "音频", "#8b5cf6"],
      mp4: ["MP4", "视频", "#0ea5e9"], mov: ["MOV", "视频", "#0ea5e9"], mkv: ["MKV", "视频", "#0ea5e9"], webm: ["WEBM", "视频", "#0ea5e9"],
      json: ["JSON", "代码", "#475569"], js: ["JS", "代码", "#ca8a04"], ts: ["TS", "代码", "#2563eb"],
      py: ["PY", "代码", "#0ea5e9"], html: ["HTML", "代码", "#ea580c"], css: ["CSS", "代码", "#2563eb"],
      xml: ["XML", "代码", "#64748b"], yml: ["YML", "代码", "#64748b"], yaml: ["YAML", "代码", "#64748b"],
      exe: ["EXE", "程序", "#334155"], apk: ["APK", "安装包", "#16a34a"], dmg: ["DMG", "安装包", "#334155"], iso: ["ISO", "镜像", "#334155"], ttf: ["TTF", "字体", "#7c3aed"], otf: ["OTF", "字体", "#7c3aed"], woff: ["WOFF", "字体", "#7c3aed"], woff2: ["WOFF2", "字体", "#7c3aed"], psd: ["PSD", "设计", "#2563eb"], ai: ["AI", "设计", "#ea580c"]
    };
    var hit = map[e];
    if (hit) return { short: hit[0], label: hit[1], color: hit[2] };
    return { short: (e ? e.slice(0, 4) : "FILE").toUpperCase(), label: "文件", color: "#64748b" };
  }
  function isImageFile(f) { return /^image\//.test(f.type || "") || IMG_RE.test(f.name || ""); }
  function dirOrder(a, b) {
    var na = /^\d+$/.test(a), nb = /^\d+$/.test(b);
    if (na && nb) return Number(b) - Number(a);
    if (na) return -1;
    if (nb) return 1;
    return a < b ? -1 : 1;
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  var ICON = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8-4.2-4.1 5.8-.8z"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12"/><path d="M10 11v6M14 11v6"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };

  /* ================= 状态 ================= */
  var state = {
    all: [],
    markers: [],
    unlocked: false,
    flat: [],
    lib: "img",
    dir: "全部",
    kw: "",
    sort: "newest",
    view: "masonry",
    favOnly: false,
    favs: {},
    selecting: false,
    selected: {},
    lb: -1,
    play: false,
    info: false,
    zoomed: false,
    token: "",
    user: null,
    canPush: false
  };

  var IO = null;
  var PLAY_T = null;
  var PLAY_MS = 3600;
  var tTimer = null;
  var SYNCING = false;
  var MANIFEST_DIRTY = false;
  var UPLOADING = false;
  var QUEUE = [];
  var cmpGen = 0;
  var QID = 0;

  /* ================= 认证 ================= */
  function ghHeaders() {
    var h = { "Accept": "application/vnd.github+json" };
    if (state.token) h["Authorization"] = "Bearer " + state.token;
    return h;
  }
  function loadToken() {
    try { state.token = localStorage.getItem(TOK_KEY) || ""; } catch (e) { state.token = ""; }
  }
  function saveToken(t) { state.token = t; try { localStorage.setItem(TOK_KEY, t); } catch (e) {} }
  function dropToken() { state.token = ""; state.user = null; state.canPush = false; try { localStorage.removeItem(TOK_KEY); } catch (e) {} }

  function verifyToken(t) {
    return fetch(API_USER, { headers: { "Authorization": "Bearer " + t, "Accept": "application/vnd.github+json" } })
      .then(function (r) {
        if (r.status === 401) throw new Error("令牌无效或已过期");
        if (!r.ok) throw new Error("验证失败（HTTP " + r.status + "）");
        return r.json();
      })
      .then(function (u) {
        return fetch(API_REPO, { headers: { "Authorization": "Bearer " + t, "Accept": "application/vnd.github+json" } })
          .then(function (r) { return r.ok ? r.json() : {}; })
          .then(function (repo) {
            state.user = u.login;
            state.canPush = !!(repo.permissions && repo.permissions.push);
            return { login: u.login, canPush: state.canPush };
          });
      });
  }

  /* ================= 数据 ================= */
  function normalize(rows) {
    return rows.map(function (it) {
      var p = it[0];
      var isFile = p.indexOf(FILE_ROOT) === 0;
      return { path: p, size: it[1] || 0, name: baseName(p), dir: dirOf(p), time: timeOf(p), kind: isFile ? "file" : "image", isImg: !isFile };
    });
  }
  function sortList(list) {
    var a = list.slice();
    if (state.sort === "oldest") {
      a.sort(function (x, y) {
        if (x.time && y.time) return x.time - y.time;
        if (x.time) return -1; if (y.time) return 1;
        return x.path < y.path ? -1 : 1;
      });
    } else if (state.sort === "name") {
      a.sort(function (x, y) { return x.name.localeCompare(y.name, "zh"); });
    } else if (state.sort === "size") {
      a.sort(function (x, y) { return (y.size || 0) - (x.size || 0); });
    } else {
      a.sort(function (x, y) {
        if (x.time && y.time) return y.time - x.time;
        if (x.time) return -1; if (y.time) return 1;
        return x.path < y.path ? -1 : 1;
      });
    }
    return a;
  }
  function groupsOf(list) {
    var map = {}, order = [];
    list.forEach(function (it) {
      if (!map[it.dir]) { map[it.dir] = []; order.push(it.dir); }
      map[it.dir].push(it);
    });
    order.sort(dirOrder);
    return order.map(function (k) { return { dir: k, items: sortList(map[k]) }; });
  }
  function filtered() {
    var kw = state.kw.trim().toLowerCase();
    if (kw) return state.all.filter(function (it) { return it.path.toLowerCase().indexOf(kw) !== -1; });
    if (state.favOnly) return state.all.filter(function (it) { return !!state.favs[it.path]; });
    var kind = state.lib === "img" ? "image" : "file";
    return state.all.filter(function (it) {
      return it.kind === kind && (state.dir === "全部" || it.dir === state.dir);
    });
  }

  function readCache() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !o.items || (!o.items.length && !(o.markers && o.markers.length))) return null;
      if (Date.now() - o.t > CACHE_TTL) return null;
      return { items: o.items || [], markers: o.markers || [] };
    } catch (e) { return null; }
  }
  function writeCache(items, markers) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), items: items, markers: markers || [] })); } catch (e) {}
  }
  function rowsFromTree(tree) {
    var rows = [], markers = [], seen = {};
    (tree || []).forEach(function (n) {
      if (n.type !== "blob") return;
      var p = n.path;
      if (p.indexOf(FILE_ROOT) === 0) {
        var fm = /^files\/([^\/]+)\/\.gitkeep$/.exec(p);
        if (fm) {
          if (!seen["file:" + fm[1]]) { seen["file:" + fm[1]] = 1; markers.push({ lib: "file", dir: fm[1] }); }
          return;
        }
        if (/\/\.[^\/]+$/.test(p)) return;
        rows.push([p, n.size || 0]);
        return;
      }
      var wm = /^web\/([^\/]+)\/\.gitkeep$/.exec(p);
      if (wm) {
        if (!seen["img:" + wm[1]]) { seen["img:" + wm[1]] = 1; markers.push({ lib: "img", dir: wm[1] }); }
        return;
      }
      if (p.indexOf(ROOT) === 0 && IMG_RE.test(p)) rows.push([p, n.size || 0]);
    });
    return { rows: rows, markers: markers };
  }
  function readManifest() {
    return fetch("manifest.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) { return { rows: j.items || [], markers: j.markers || [] }; });
  }
  function pushManifest() {
    if (!state.token) return Promise.resolve();
    var payload = { updated: new Date().toISOString(), items: state.all.map(function (it) { return [it.path, it.size || 0]; }), markers: state.markers || [] };
    var content = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
    var path = "manifest.json";
    return fetch(API_REPO + "/contents/" + path + "?ref=" + BRANCH, { headers: ghHeaders(), cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (meta) {
        var body = { message: "更新文件清单 manifest.json", content: content, branch: BRANCH };
        if (meta && meta.sha) body.sha = meta.sha;
        return fetch(API_REPO + "/contents/" + path, {
          method: "PUT",
          headers: Object.assign({ "Content-Type": "application/json" }, ghHeaders()),
          body: JSON.stringify(body)
        });
      }).catch(function () {});
  }
  function sync(manual) {
    if (SYNCING) return Promise.resolve();
    SYNCING = true;
    var btn = $("btn-sync");
    btn.classList.add("busy");
    function apply(rows, markers) {
      if (!rows.length && !markers.length) throw new Error("空索引");
      writeCache(rows, markers);
      state.markers = markers;
      state.all = normalize(rows);
      renderDirs();
      renderAll();
      btn.title = "最后同步 " + new Date().toLocaleString("zh-CN");
      if (MANIFEST_DIRTY && state.token) { MANIFEST_DIRTY = false; pushManifest(); }
      if (manual) toast("已同步 · 共 " + state.all.length + " 项");
    }
    // 优先 GitHub API（已保存令牌时用认证请求，额度 5000 次/时）；
    // 匿名请求被限流或失败时，改用同域静态清单 manifest.json，保证索引始终与仓库一致
    return fetch(API_TREE, { headers: ghHeaders(), cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) { var res = rowsFromTree(j.tree); apply(res.rows, res.markers); })
      .catch(function () {
        return readManifest().then(function (m) { apply(m.rows, m.markers); });
      })
      .catch(function (err) {
        btn.title = "同步失败：" + err.message;
        if (manual) toast("同步失败，先显示本地清单");
      })
      .then(function () { SYNCING = false; btn.classList.remove("busy"); });
  }

  /* ================= 渲染：侧栏 ================= */
  function renderDirs() {
    var imgCounts = {}, imgOrder = [], fileCounts = {}, fileOrder = [];
    state.all.forEach(function (it) {
      if (it.kind === "image") {
        if (imgCounts[it.dir] === undefined) { imgCounts[it.dir] = 0; imgOrder.push(it.dir); }
        imgCounts[it.dir]++;
      } else {
        if (fileCounts[it.dir] === undefined) { fileCounts[it.dir] = 0; fileOrder.push(it.dir); }
        fileCounts[it.dir]++;
      }
    });
    (state.markers || []).forEach(function (m) {
      if (m.lib === "file") { if (fileCounts[m.dir] === undefined) { fileCounts[m.dir] = 0; fileOrder.push(m.dir); } }
      else { if (imgCounts[m.dir] === undefined) { imgCounts[m.dir] = 0; imgOrder.push(m.dir); } }
    });
    imgOrder.sort(dirOrder); fileOrder.sort(dirOrder);
    var totalImg = state.all.filter(function (it) { return it.kind === "image"; }).length;
    var totalFile = state.all.length - totalImg;

    function fill(box, lib, total, order, counts, allLabel, addLabel) {
      box.innerHTML = "";
      function add(dir, label, n) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "dir" + (state.lib === lib && !state.favOnly && !state.kw.trim() && state.dir === dir ? " on" : "");
        b.innerHTML = '<span class="dir-n">' + esc(label) + '</span><span class="dir-c">' + (dir === "全部" || n ? n : "") + '</span>';
        b.addEventListener("click", function () {
          state.lib = lib; state.dir = dir; state.favOnly = false; state.kw = ""; $("q").value = "";
          if (state.selecting) exitSelect();
          renderDirs(); renderAll();
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
        var row = document.createElement("div");
        row.className = "dir-row";
        row.appendChild(b);
        if (dir !== "全部") {
          var del = document.createElement("button");
          del.type = "button";
          del.className = "dir-del";
          del.title = "删除目录";
          del.setAttribute("aria-label", "删除目录 " + dir);
          del.innerHTML = ICON.trash;
          del.addEventListener("click", function (e) { e.stopPropagation(); askDeleteDir(lib, dir); });
          row.appendChild(del);
        }
        box.appendChild(row);
      }
      add("全部", allLabel, total);
      order.forEach(function (d) { add(d, d, counts[d]); });
      var addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "dir add-dir";
      addBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg><span>' + addLabel + '</span>';
      addBtn.addEventListener("click", function () { openMkdir(lib); });
      box.appendChild(addBtn);
    }
    fill($("dirs"), "img", totalImg, imgOrder, imgCounts, "全部图片", "新建目录");
    fill($("fdirs"), "file", totalFile, fileOrder, fileCounts, "全部文件", "新建目录");

    $("fav-count").textContent = Object.keys(state.favs).length;
    $("fav-filter").classList.toggle("on", state.favOnly && !state.kw.trim());
  }

  function paintStats() {
    var total = state.all.reduce(function (s, it) { return s + (it.size || 0); }, 0);
    var newest = state.all.reduce(function (m, it) { return it.time > m ? it.time : m; }, 0);
    var dirs = {};
    state.all.forEach(function (it) { dirs[(it.kind === "image" ? "img" : "file") + ":" + it.dir] = 1; });
    (state.markers || []).forEach(function (m) { dirs[m.lib + ":" + m.dir] = 1; });

    $("st-size").textContent = sizeText(total);
    $("st-count").textContent = state.all.length;
    $("st-dirs").textContent = Object.keys(dirs).length;
    $("st-latest").textContent = newest ? dateText(newest) : "—";
    $("foot-meta").textContent = newest ? "LATEST " + dateText(newest) : "";
    var pct = Math.min(100, (total / (1024 * 1024 * 1024)) * 100);
    $("st-usage").style.width = Math.max(total ? 2 : 0, pct).toFixed(2) + "%";
    $("st-usage").parentNode.title = "仓库建议上限约 1 GB，当前 " + sizeText(total);
  }

  /* ================= 渲染：主区 ================= */
  function renderAll() {
    var list = filtered();
    var kw = state.kw.trim();
    var isFileLib = state.lib === "file";
    var groups = kw
      ? (list.length ? [{ dir: "搜索 · " + kw, items: sortList(list) }] : [])
      : (state.favOnly ? (list.length ? [{ dir: "我的收藏", items: sortList(list) }] : []) : groupsOf(list));

    var grid = $("grid");
    grid.innerHTML = "";
    state.flat = [];

    // 标题区
    var title, sub;
    if (kw) { title = "搜索 “" + kw + "”"; sub = "找到 " + list.length + " 项"; }
    else if (state.favOnly) { title = "我的收藏"; sub = "共 " + list.length + " 项 · 收藏保存在这台设备上"; }
    else if (isFileLib) {
      title = state.dir === "全部" ? "全部文件" : state.dir;
      sub = state.dir === "全部" ? "文档、压缩包、音视频……不止是图片。" : "该目录下共 " + list.length + " 个文件";
    } else {
      title = state.dir === "全部" ? "全部图片" : state.dir;
      sub = state.dir === "全部" ? "截屏、壁纸，和一些想再看一眼的东西。" : "该目录下共 " + list.length + " 张图片";
    }
    $("page-title").textContent = title;
    $("crumb-dir").textContent = kw ? "搜索" : (state.favOnly ? "收藏" : state.dir);
    $("crumb-lib").textContent = (kw || state.favOnly) ? "图库" : (isFileLib ? "文件" : "图库");
    $("page-sub").textContent = sub;

    if (!list.length) {
      $("empty").hidden = false;
      var inDir = !kw && !state.favOnly && state.dir !== "全部";
      $("empty-text").textContent = state.favOnly && !kw
        ? "还没有收藏，鼠标移到卡片上点星标即可收藏"
        : (inDir ? "这个目录还是空的，上传时把「保存到」选成它即可"
          : (isFileLib && !kw ? "还没有文件，点右上角「上传」，拖入任意文件即可" : "没有匹配的内容，换个关键词或目录看看"));
      paintStats();
      paintSelbar();
      return;
    }
    $("empty").hidden = true;

    groups.forEach(function (g) {
      var sec = document.createElement("section");
      sec.className = "group";

      var head = document.createElement("div");
      head.className = "group-h";
      var newest = g.items.reduce(function (m, it) { return it.time > m ? it.time : m; }, 0);
      var unit = g.items[0].kind === "file" ? " 个" : " 张";
      head.innerHTML =
        '<h2 class="group-t"><span>' + esc(g.dir) + '</span><em>' + g.items.length + unit + '</em></h2>' +
        '<span class="group-rule"></span>' +
        '<span class="group-d">' + (newest ? dateText(newest) : "") + '</span>';
      sec.appendChild(head);

      var wrap = document.createElement("div");
      wrap.className = "cards";
      g.items.forEach(function (it) { state.flat.push(it); wrap.appendChild(card(it)); });
      sec.appendChild(wrap);
      grid.appendChild(sec);
    });

    observeCards();
    paintStats();
    paintSelbar();
    paintFavs();
  }

  function paintCount() {
    $("count") && ($("count").textContent = "");
  }

  function card(it) {
    var el = document.createElement("article");
    el.className = "card" + (state.selected[it.path] ? " sel" : "");
    el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", it.name);
    el.dataset.path = it.path;

    var ph = document.createElement("div");
    var chk = document.createElement("span");
    chk.className = "check";
    chk.innerHTML = ICON.check;

    var tools = document.createElement("div");
    tools.className = "tools";
    tools.innerHTML =
      '<button class="tool fav' + (state.favs[it.path] ? " on" : "") + '" type="button" title="收藏" aria-label="收藏">' + ICON.star + '</button>' +
      '<button class="tool copy" type="button" title="复制主域名链接" aria-label="复制链接">' + ICON.copy + '</button>' +
      '<button class="tool danger" type="button" title="删除" aria-label="删除">' + ICON.trash + '</button>';

    var meta = document.createElement("div");
    meta.className = "meta";
    meta.innerHTML =
      '<span class="nm" title="' + esc(it.name) + '">' + esc(it.name) + '</span>' +
      '<span class="sub"><span class="tag">' + esc(it.dir) + '</span><span class="sz">' + sizeText(it.size) + '</span></span>';

    if (it.kind === "file") {
      var cat = fileCat(it.name);
      el.classList.add("done", "isfile");
      ph.className = "ph file-ph";
      ph.style.setProperty("--fac", cat.color);
      ph.innerHTML = '<span class="fi">' + esc(cat.short) + '</span><span class="fx">' + esc(cat.label) + '</span>';
    } else {
      ph.className = "ph";
      ph.innerHTML = '<span class="sk"></span>';
      var img = document.createElement("img");
      img.dataset.src = "https://" + HOST_CUSTOM + "/" + encPath(it.path);
      img.alt = it.name;
      img.decoding = "async";
      img.loading = "lazy";
      img.addEventListener("load", function () {
        img.classList.add("ready");
        el.classList.add("done");
        el.dataset.wh = img.naturalWidth + "×" + img.naturalHeight;
      });
      img.addEventListener("error", function () {
        if (!img.dataset.fb) { img.dataset.fb = "1"; img.src = rawUrl(it.path); return; }
        el.classList.add("bad");
        var err = document.createElement("span");
        err.className = "err";
        err.innerHTML = "<b>无法加载</b>" + esc(it.name);
        ph.appendChild(err);
      });
      ph.appendChild(img);
    }

    el.appendChild(ph);
    el.appendChild(chk);
    el.appendChild(tools);
    el.appendChild(meta);

    el.addEventListener("click", function (e) {
      if (e.target.closest(".tool")) return;
      if (state.selecting) { toggleSelect(it.path, el); return; }
      openLb(it);
    });
    el.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (state.selecting) toggleSelect(it.path, el); else openLb(it);
      }
    });

    tools.querySelector(".fav").addEventListener("click", function (e) { e.stopPropagation(); toggleFav(it.path); });
    tools.querySelector(".copy").addEventListener("click", function (e) {
      e.stopPropagation();
      copy("https://" + HOST_CUSTOM + "/" + encPath(it.path), "已复制主域名链接");
    });
    tools.querySelector(".danger").addEventListener("click", function (e) { e.stopPropagation(); askDelete([it]); });

    return el;
  }

  function reveal(cardEl) {
    var im = cardEl.querySelector("img");
    if (im && !im.getAttribute("src") && im.dataset.src) im.src = im.dataset.src;
  }
  function observeCards() {
    if (IO) IO.disconnect();
    var all = Array.prototype.slice.call(document.querySelectorAll(".card"));
    if (!("IntersectionObserver" in window)) { all.forEach(reveal); return; }
    IO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { reveal(en.target); IO.unobserve(en.target); }
      });
    }, { rootMargin: "800px 0px" });
    all.forEach(function (c) { IO.observe(c); });
  }

  /* ================= 收藏 ================= */
  function loadFavs() {
    try {
      var a = JSON.parse(localStorage.getItem(FAV_KEY) || "[]");
      if (Array.isArray(a)) a.forEach(function (p) { state.favs[p] = true; });
    } catch (e) {}
  }
  function saveFavs() {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(Object.keys(state.favs))); } catch (e) {}
  }
  function toggleFav(path) {
    if (state.favs[path]) delete state.favs[path]; else state.favs[path] = true;
    saveFavs();
    paintFavs();
    toast(state.favs[path] ? "已加入收藏" : "已取消收藏");
    if (state.favOnly) renderAll(); else renderDirs();
  }
  function paintFavs() {
    Object.keys(state.favs).forEach(function (p) { if (!state.all.some(function (it) { return it.path === p; })) delete state.favs[p]; });
    $("fav-count").textContent = Object.keys(state.favs).length;
    Array.prototype.forEach.call(document.querySelectorAll(".card"), function (c) {
      var b = c.querySelector(".tool.fav");
      if (b) b.classList.toggle("on", !!state.favs[c.dataset.path]);
    });
    $("lb-fav").classList.toggle("on", state.lb >= 0 && !!state.favs[state.flat[state.lb] && state.flat[state.lb].path]);
  }

  /* ================= 多选 ================= */
  function enterSelect() {
    state.selecting = true;
    document.body.classList.add("selecting");
    $("btn-select").classList.add("on");
    paintSelbar();
  }
  function exitSelect() {
    state.selecting = false;
    state.selected = {};
    document.body.classList.remove("selecting");
    $("btn-select").classList.remove("on");
    Array.prototype.forEach.call(document.querySelectorAll(".card.sel"), function (c) { c.classList.remove("sel"); });
    paintSelbar();
  }
  function toggleSelect(path, el) {
    if (state.selected[path]) delete state.selected[path]; else state.selected[path] = true;
    if (el) el.classList.toggle("sel", !!state.selected[path]);
    paintSelbar();
  }
  function selectedItems() {
    return state.all.filter(function (it) { return state.selected[it.path]; });
  }
  function paintSelbar() {
    var n = Object.keys(state.selected).length;
    var bar = $("selbar");
    var show = state.selecting && state.flat.length > 0;
    bar.hidden = !show;
    if (!show) return;
    $("sel-count").textContent = n;
    $("sel-del").disabled = !n;
    $("sel-copy").disabled = !n;
  }

  /* ================= 灯箱 ================= */
  function openLb(it) {
    state.lb = state.flat.indexOf(it);
    if (state.lb < 0) state.lb = 0;
    state.info = false;
    $("lb").classList.remove("with-info");
    $("lb-info").hidden = true;
    $("lb-info-btn").classList.remove("on");
    paintLb();
    $("lb").hidden = false;
    document.documentElement.classList.add("lb-open");
    hideMenu();
  }
  function closeLb() {
    stopPlay();
    $("lb").hidden = true;
    var img = $("lb-img");
    img.removeAttribute("src");
    img.classList.remove("zoomed");
    img.style.removeProperty("--px");
    img.style.removeProperty("--py");
    state.zoomed = false;
    document.documentElement.classList.remove("lb-open");
    state.lb = -1;
    hideMenu();
  }
  function stepLb(d) {
    if (!state.flat.length) return;
    state.lb = (state.lb + d + state.flat.length) % state.flat.length;
    paintLb();
    if (state.play) restartPlay();
  }
  function paintLb() {
    var it = state.flat[state.lb];
    if (!it) return;

    var img = $("lb-img");
    var isFile = it.kind === "file";
    img.classList.remove("zoomed");
    img.style.removeProperty("--px");
    img.style.removeProperty("--py");
    state.zoomed = false;
    delete img.dataset.fb;
    img.onload = null; img.onerror = null;

    $("lb-stage").classList.toggle("is-file", isFile);
    $("lb-file").hidden = !isFile;
    img.hidden = isFile;

    if (isFile) {
      img.removeAttribute("src");
      var cat = fileCat(it.name);
      var box = $("lb-file");
      box.style.setProperty("--fac", cat.color);
      box.innerHTML = '<span class="lbf-ic">' + esc(cat.short) + '</span>' +
        '<span class="lbf-name">' + esc(it.name) + '</span>' +
        '<span class="lbf-meta">' + esc(cat.label) + ' · ' + sizeText(it.size) + ' · ' + esc(extOf(it.path)) + '</span>';
      $("lb-info-title").textContent = "文件信息";
      $("lb-dl").title = "下载文件";
      $("lb-del").title = "删除这个文件（Delete）";
    } else {
      img.onload = function () { paintFacts(it); };
      img.onerror = function () {
        if (!img.dataset.fb) { img.dataset.fb = "1"; img.src = rawUrl(it.path); }
      };
      img.src = "https://" + HOST_CUSTOM + "/" + encPath(it.path);
      img.alt = it.name;
      $("lb-info-title").textContent = "图片信息";
      $("lb-dl").title = "下载原图";
      $("lb-del").title = "删除这张图片（Delete）";
    }

    $("lb-pos").textContent = state.lb + 1;
    $("lb-total").textContent = state.flat.length;
    $("lb-name").textContent = it.name;
    $("lb-dir").textContent = it.dir;
    $("lb-dl").href = "https://" + HOST_CUSTOM + "/" + encPath(it.path);
    $("lb-dl").setAttribute("download", it.name);
    $("lb-fav").classList.toggle("on", !!state.favs[it.path]);
    hideMenu();
    paintFacts(it);
    paintRail();

    [-1, 1].forEach(function (d) {
      var n = state.flat[(state.lb + d + state.flat.length) % state.flat.length];
      if (n && n.kind === "image") { var p = new Image(); p.src = "https://" + HOST_CUSTOM + "/" + encPath(n.path); }
    });
  }
  function paintFacts(it) {
    var img = $("lb-img");
    var rows = [];
    rows.push(["文件名", it.name]);
    if (it.kind === "image") {
      var dims = img.naturalWidth ? img.naturalWidth + " × " + img.naturalHeight + " px" : "—";
      rows.push(["尺寸", dims]);
    } else {
      rows.push(["类型", fileCat(it.name).label]);
    }
    rows.push(["体积", sizeText(it.size)]);
    rows.push(["格式", extOf(it.path)]);
    rows.push(["目录", it.dir]);
    rows.push(["日期", dateText(it.time)]);
    rows.push(["仓库路径", it.path]);
    $("lb-facts").innerHTML = rows.map(function (r) {
      return '<div class="fact"><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>';
    }).join("");
  }
  function paintRail() {
    var rail = $("lb-rail");
    rail.innerHTML = "";
    state.flat.forEach(function (it, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "rail-i" + (i === state.lb ? " on" : "");
      b.title = it.name;
      if (it.kind === "file") {
        var cat = fileCat(it.name);
        b.classList.add("file");
        b.innerHTML = '<span class="rf" style="background:' + cat.color + '">' + esc(cat.short) + '</span>';
      } else {
        b.innerHTML = '<img src="https://' + HOST_CUSTOM + "/" + encPath(it.path) + '" alt="" loading="lazy">';
      }
      b.addEventListener("click", function () { state.lb = i; paintLb(); if (state.play) restartPlay(); });
      rail.appendChild(b);
    });
    var on = rail.querySelector(".rail-i.on");
    if (on && on.scrollIntoView) { try { on.scrollIntoView({ block: "nearest", inline: "center" }); } catch (e) {} }
  }
  function toggleInfo() {
    state.info = !state.info;
    $("lb-info").hidden = !state.info;
    $("lb").classList.toggle("with-info", state.info);
    $("lb-info-btn").classList.toggle("on", state.info);
  }

  /* 幻灯片 */
  function startPlay() {
    if (!state.flat.length) return;
    if ($("lb").hidden) {
      state.lb = Math.max(0, state.lb < 0 ? 0 : state.lb);
      paintLb();
      $("lb").hidden = false;
      document.documentElement.classList.add("lb-open");
    }
    state.play = true;
    $("lb-play").classList.add("on");
    restartPlay();
  }
  function stopPlay() {
    state.play = false;
    clearTimeout(PLAY_T); PLAY_T = null;
    $("lb-progress").classList.remove("run");
    $("lb-play").classList.remove("on");
  }
  function restartPlay() {
    clearTimeout(PLAY_T);
    var bar = $("lb-progress");
    bar.classList.remove("run");
    void bar.offsetWidth;
    bar.classList.add("run");
    PLAY_T = setTimeout(function () {
      if (!state.play) return;
      state.lb = (state.lb + 1) % state.flat.length;
      paintLb();
      restartPlay();
    }, PLAY_MS);
  }

  /* 缩放 / 拖动 */
  function bindZoom() {
    var img = $("lb-img");
    var drag = null, moved = false;
    function applyPan(dx, dy) {
      img.style.setProperty("--px", dx + "px");
      img.style.setProperty("--py", dy + "px");
    }
    img.addEventListener("click", function () {
      if (moved) { moved = false; return; }
      state.zoomed = !state.zoomed;
      img.classList.toggle("zoomed", state.zoomed);
      if (!state.zoomed) applyPan(0, 0);
    });
    img.addEventListener("pointerdown", function (e) {
      if (!state.zoomed) return;
      drag = { x: e.clientX, y: e.clientY, px: parseFloat(img.style.getPropertyValue("--px")) || 0, py: parseFloat(img.style.getPropertyValue("--py")) || 0 };
      moved = false;
      img.setPointerCapture && img.setPointerCapture(e.pointerId);
    });
    img.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = (e.clientX - drag.x) / 2, dy = (e.clientY - drag.y) / 2;
      if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
      applyPan(drag.px + dx, drag.py + dy);
    });
    img.addEventListener("pointerup", function () { drag = null; });
    img.addEventListener("pointercancel", function () { drag = null; });
  }

  /* ================= 复制链接 ================= */
  function linkOf(it, kind) {
    var url = "https://" + HOST_CUSTOM + "/" + encPath(it.path);
    if (kind === "custom") return url;
    if (kind === "pages") return "https://" + HOST_PAGES + "/" + encPath(it.path);
    if (kind === "raw") return rawUrl(it.path);
    if (kind === "md") return it.kind === "file" ? "[" + it.name + "](" + url + ")" : "![" + it.name + "](" + url + ")";
    if (kind === "html") {
      return it.kind === "file"
        ? '<a href="' + url + '" target="_blank" rel="noopener">' + it.name + '</a>'
        : '<img src="' + url + '" alt="' + it.name + '">';
    }
    return url;
  }
  function copyText(text, msg) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { toast(msg || "已复制"); }, function () { legacyCopy(text, msg); });
    } else legacyCopy(text, msg);
  }
  function legacyCopy(text, msg) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    toast(ok ? (msg || "已复制") : "复制失败");
  }
  function showMenu() { $("lb-menu").hidden = false; $("lb-copy").setAttribute("aria-expanded", "true"); }
  function hideMenu() { $("lb-menu").hidden = true; $("lb-copy").setAttribute("aria-expanded", "false"); }

  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(tTimer);
    tTimer = setTimeout(function () { t.classList.remove("on"); }, 2200);
  }

  /* ================= 删除 ================= */
  var dlgResolve = null;
  function askConfirm(opt) {
    return new Promise(function (resolve) {
      dlgResolve = resolve;
      $("dlg-title").textContent = opt.title;
      $("dlg-text").innerHTML = opt.html;
      $("dlg-ok").textContent = opt.ok || "确认删除";
      $("dlg-ok").disabled = false;
      $("dlg").hidden = false;
    });
  }
  function closeDlg(v) {
    $("dlg").hidden = true;
    if (dlgResolve) { var r = dlgResolve; dlgResolve = null; r(v); }
  }

  function ensureAuth() {
    if (state.token) return true;
    openUp();
    toast("请先登录 GitHub 令牌");
    return false;
  }

  /* ================= 目录管理 ================= */
  var mkdirLib = "img";
  function openMkdir(lib) {
    if (!ensureAuth()) return;
    mkdirLib = lib;
    var root = lib === "img" ? ROOT : FILE_ROOT;
    $("mkdir-title").textContent = lib === "img" ? "新建图片目录" : "新建文件目录";
    $("mkdir-sub").textContent = "将在仓库创建 " + root + "目录名/ · 空目录用 .gitkeep 占位";
    $("mkdir-name").value = "";
    $("mkdir-err").hidden = true;
    $("mkdir-ok").disabled = false;
    $("mkdir-ok").textContent = "创建";
    $("mkdir").hidden = false;
    setTimeout(function () { $("mkdir-name").focus(); }, 60);
  }
  function closeMkdir() { $("mkdir").hidden = true; }
  function submitMkdir() {
    var lib = mkdirLib;
    var root = lib === "img" ? ROOT : FILE_ROOT;
    var raw = $("mkdir-name").value.trim();
    var name = raw.replace(/[\\/:*?"<>|\s]+/g, "-").replace(/^-+|-+$/g, "");
    var err = $("mkdir-err");
    if (!name) { err.textContent = "请输入目录名（不能包含 / \\ : * ? \" < > | 等字符）"; err.hidden = false; return; }
    if (/^\./.test(name)) { err.textContent = "目录名不能以 . 开头"; err.hidden = false; return; }
    var exists = state.all.some(function (it) { return (it.kind === "image" ? "img" : "file") === lib && it.dir === name; })
      || state.markers.some(function (m) { return m.lib === lib && m.dir === name; });
    if (exists) { err.textContent = "目录「" + name + "」已经存在"; err.hidden = false; return; }
    if (state.user && !state.canPush) { err.textContent = "当前令牌没有该仓库的写权限"; err.hidden = false; return; }
    var path = root + name + "/.gitkeep";
    var btn = $("mkdir-ok");
    btn.disabled = true; btn.textContent = "创建中…";
    err.hidden = true;
    fetch(API_REPO + "/contents/" + encPath(path), {
      method: "PUT",
      headers: Object.assign({ "Content-Type": "application/json" }, ghHeaders()),
      body: JSON.stringify({ message: "新建目录 " + root + name, content: "", branch: BRANCH })
    }).then(function (r) {
      if (r.ok) return;
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.status === 401) throw new Error("令牌无效或已过期");
        if (r.status === 403) throw new Error("令牌没有写权限");
        if (r.status === 422) throw new Error("目录已存在或名称不被允许");
        throw new Error(j.message || ("HTTP " + r.status));
      });
    }).then(function () {
      if (state.markers.every(function (m) { return !(m.lib === lib && m.dir === name); })) state.markers.push({ lib: lib, dir: name });
      closeMkdir();
      toast("已创建目录 " + root + name + "/");
      renderDirs();
      renderAll();
      MANIFEST_DIRTY = true;
      sync(false);
    }).catch(function (e) {
      btn.disabled = false; btn.textContent = "创建";
      err.textContent = e.message;
      err.hidden = false;
    });
  }

  function askDeleteDir(lib, dir) {
    if (!ensureAuth()) return;
    var root = lib === "img" ? ROOT : FILE_ROOT;
    var prefix = root + dir + "/";
    var items = state.all.filter(function (it) { return it.path.indexOf(prefix) === 0; });
    var totalSize = items.reduce(function (s, it) { return s + (it.size || 0); }, 0);
    askConfirm({
      title: "删除目录 " + dir + "？",
      html: items.length
        ? "将永久删除 <b>" + esc(root + dir + "/") + "</b> 下的全部 <b>" + items.length + " 项</b>（约 " + sizeText(totalSize) + "），操作不可撤销。"
        : "将删除空目录 <b>" + esc(root + dir + "/") + "</b>，操作不可撤销。",
      ok: "删除目录"
    }).then(function (ok) { if (ok) runDeleteDir(lib, dir, items); });
  }

  function runDeleteDir(lib, dir, items) {
    var root = lib === "img" ? ROOT : FILE_ROOT;
    var prefix = root + dir + "/";
    var paths = items.map(function (it) { return it.path; });
    paths.push(prefix + ".gitkeep");
    toast("正在删除目录 " + dir + " …");
    var okPaths = [], failed = [];
    (function next(i) {
      if (i >= paths.length) {
        if (okPaths.length || !failed.length) {
          removeFromState(okPaths);
          state.markers = state.markers.filter(function (m) { return !(m.lib === lib && m.dir === dir); });
          if (state.lib === lib && state.dir === dir) state.dir = "全部";
          renderDirs(); renderAll();
          if (!$("lb").hidden) { if (!state.flat.length) closeLb(); else { state.lb = Math.min(state.lb, state.flat.length - 1); paintLb(); } }
        }
        if (failed.length) toast("目录删除未完成：" + failed.length + " 项失败（" + failed[0].msg + "）");
        else toast("已删除目录 " + root + dir + "/");
        MANIFEST_DIRTY = true;
        sync(false);
        return;
      }
      var p = paths[i];
      deleteRemote(p).then(function () {
        okPaths.push(p);
      }).catch(function (err) {
        if (/\.gitkeep$/.test(p) && /不存在|找不到/.test(err.message)) return;
        failed.push({ path: p, msg: err.message });
      }).then(function () { next(i + 1); });
    })(0);
  }

  function deleteRemote(path) {
    return fetch(API_REPO + "/contents/" + encPath(path) + "?ref=" + BRANCH, { headers: ghHeaders(), cache: "no-store" })
      .then(function (r) {
        if (r.status === 401) throw new Error("令牌无效或已过期");
        if (r.status === 404) throw new Error("仓库里找不到这个文件");
        if (!r.ok) throw new Error("读取文件信息失败（HTTP " + r.status + "）");
        return r.json();
      })
      .then(function (meta) {
        return fetch(API_REPO + "/contents/" + encPath(path), {
          method: "DELETE",
          headers: Object.assign({ "Content-Type": "application/json" }, ghHeaders()),
          body: JSON.stringify({ message: "删除图片 " + baseName(path), sha: meta.sha, branch: BRANCH })
        });
      })
      .then(function (r) {
        if (r.status === 401) throw new Error("令牌无效或已过期");
        if (r.status === 403) throw new Error("令牌没有写权限");
        if (r.status === 404) throw new Error("文件不存在或已被删除");
        if (!r.ok) return r.json().catch(function () { return {}; }).then(function (j) { throw new Error(j.message || ("HTTP " + r.status)); });
      });
  }

  function removeFromState(paths) {
    state.all = state.all.filter(function (it) { return paths.indexOf(it.path) === -1; });
    paths.forEach(function (p) { delete state.selected[p]; delete state.favs[p]; });
    saveFavs();
  }

  function askDelete(items) {
    if (!items.length) return;
    if (!ensureAuth()) return;
    var one = items.length === 1;
    var isFile = one && items[0].kind === "file";
    askConfirm({
      title: one ? (isFile ? "删除这个文件？" : "删除这张图片？") : "删除这 " + items.length + " 项？",
      html: one
        ? "将从仓库永久删除 <b>" + esc(items[0].name) + "</b>，操作不可撤销。"
        : "将从仓库永久删除选中的 <b>" + items.length + " 项</b>（约 " + sizeText(items.reduce(function (s, it) { return s + (it.size || 0); }, 0)) + "），操作不可撤销。",
      ok: one ? "确认删除" : "删除 " + items.length + " 项"
    }).then(function (ok) {
      if (!ok) return;
      doDelete(items);
    });
  }

  function doDelete(items) {
    var paths = items.map(function (it) { return it.path; });
    toast("正在删除 " + paths.length + " 项…");
    var okPaths = [], failed = [];
    (function next(i) {
      if (i >= paths.length) {
        if (okPaths.length) {
          removeFromState(okPaths);
          renderDirs(); renderAll();
          if (!$("lb").hidden) {
            if (!state.flat.length) closeLb();
            else { state.lb = Math.min(state.lb, state.flat.length - 1); paintLb(); }
          }
          if (state.selecting) { state.selected = {}; paintSelbar(); Array.prototype.forEach.call(document.querySelectorAll(".card.sel"), function (c) { c.classList.remove("sel"); }); }
        }
        if (failed.length) toast("删除完成 " + okPaths.length + " 项，" + failed.length + " 项失败：" + failed[0].msg);
        else toast("已删除 " + okPaths.length + " 项");
        if (okPaths.length) { MANIFEST_DIRTY = true; sync(false); }
        return;
      }
      deleteRemote(paths[i]).then(function () {
        okPaths.push(paths[i]);
      }).catch(function (err) {
        failed.push({ path: paths[i], msg: err.message });
      }).then(function () { next(i + 1); });
    })(0);
  }

  /* ================= 压缩 ================= */
  var WEBP_OK = (function () {
    try { return document.createElement("canvas").toDataURL("image/webp").indexOf("data:image/webp") === 0; }
    catch (e) { return false; }
  })();

  function getCmpConfig() {
    var mode = document.querySelector("#cmp-mode button.on").dataset.mode;
    if (mode === "none") return { mode: mode, max: 0, q: 1, target: 0, fmt: "keep" };
    if (mode === "smart") return { mode: mode, max: 2560, q: 0.82, target: 520, fmt: "auto" };
    if (mode === "extreme") return { mode: mode, max: 1500, q: 0.62, target: 130, fmt: "auto" };
    return {
      mode: mode,
      max: Number($("cmp-max").value) || 0,
      q: Number($("cmp-q").value) / 100,
      target: 0,
      fmt: $("cmp-fmt").value
    };
  }
  function cmpSummary(cfg) {
    if (cfg.mode === "none") return "不压缩，按原始文件上传";
    if (cfg.mode === "smart") return "最长边 2560px · WebP 质量自适应 · 目标 ≤ 520 KB · 原图更小时保留原图";
    if (cfg.mode === "extreme") return "最长边 1500px · 低质量 WebP · 目标 ≤ 130 KB · 适合壁纸和大图";
    var fmtName = { auto: WEBP_OK ? "WebP" : "JPEG", "image/webp": "WebP", "image/jpeg": "JPEG", "image/png": "PNG" }[cfg.fmt];
    return (cfg.max ? "最长边 " + cfg.max + "px" : "保持原尺寸") + " · " + fmtName + (cfg.fmt === "image/png" ? "" : " · 质量 " + Math.round(cfg.q * 100));
  }

  function encodeCanvas(cv, type, quality) {
    return new Promise(function (res) {
      cv.toBlob(function (b) { res(b); }, type, quality);
    });
  }

  function compressOne(file, cfg) {
    if (!isImageFile(file)) return Promise.resolve({ blob: file, kept: true, ext: extFromType(file.type, file.name), note: "原样上传" });
    if (cfg.fmt === "keep" || cfg.mode === "none") return Promise.resolve({ blob: file, kept: true, ext: extFromType(file.type, file.name), w: 0, h: 0 });
    if (/^image\/(gif|svg\+xml)$/.test(file.type)) return Promise.resolve({ blob: file, kept: true, ext: extFromType(file.type, file.name), note: "GIF/SVG 原样上传" });
    if (!window.createImageBitmap) return Promise.resolve({ blob: file, kept: true, ext: extFromType(file.type, file.name) });

    return createImageBitmap(file).then(function (bmp) {
      var sw = bmp.width, sh = bmp.height;
      var scale = 1;
      if (cfg.max && Math.max(sw, sh) > cfg.max) scale = cfg.max / Math.max(sw, sh);
      var W = Math.max(1, Math.round(sw * scale)), H = Math.max(1, Math.round(sh * scale));

      var cv = document.createElement("canvas");
      cv.width = W; cv.height = H;
      var cx = cv.getContext("2d");
      cx.imageSmoothingEnabled = true;
      cx.imageSmoothingQuality = "high";
      cx.drawImage(bmp, 0, 0, W, H);
      if (bmp.close) bmp.close();

      var type = cfg.fmt;
      if (type === "auto") type = WEBP_OK ? "image/webp" : "image/jpeg";
      var ext = type === "image/webp" ? "webp" : type === "image/jpeg" ? "jpg" : "png";

      if (type === "image/jpeg") {
        // JPEG 不支持透明：先铺白底
        var c2 = document.createElement("canvas");
        c2.width = W; c2.height = H;
        var x2 = c2.getContext("2d");
        x2.fillStyle = "#ffffff";
        x2.fillRect(0, 0, W, H);
        x2.drawImage(cv, 0, 0);
        cv = c2;
      }

      if (type === "image/png") {
        return encodeCanvas(cv, type).then(function (blob) {
          if (!blob || blob.size >= file.size) return { blob: file, kept: true, ext: extFromType(file.type, file.name) };
          return { blob: blob, w: W, h: H, ext: "png", type: type };
        });
      }

      var q = Math.max(0.3, Math.min(0.95, cfg.q));
      return encodeCanvas(cv, type, q).then(function (blob) {
        if (!blob) return { blob: file, kept: true, ext: extFromType(file.type, file.name) };
        if (!cfg.target) return finish(blob, cv, type, ext, W, H, file, scale);

        var targetBytes = cfg.target * 1024;
        if (blob.size <= targetBytes) return finish(blob, cv, type, ext, W, H, file, scale);

        // 质量二分：在 [0.35, q] 里找不超过目标体积的最高质量
        var lo = 0.35, hi = q, best = null, steps = 0;
        function step() {
          if (steps++ >= 5) return Promise.resolve(best);
          var mid = (lo + hi) / 2;
          return encodeCanvas(cv, type, mid).then(function (b) {
            if (!b) return best;
            if (b.size > targetBytes) { hi = mid; }
            else { best = b; lo = mid; }
            return step();
          });
        }
        return step().then(function (b) {
          if (b) return finish(b, cv, type, ext, W, H, file, scale);
          // 质量降到底还超标 → 按体积比例再缩一次尺寸
          var k = Math.sqrt(targetBytes / blob.size) * 0.92;
          var W2 = Math.max(1, Math.round(W * k)), H2 = Math.max(1, Math.round(H * k));
          var c3 = document.createElement("canvas");
          c3.width = W2; c3.height = H2;
          var x3 = c3.getContext("2d");
          x3.imageSmoothingQuality = "high";
          if (type === "image/jpeg") { x3.fillStyle = "#fff"; x3.fillRect(0, 0, W2, H2); }
          x3.drawImage(cv, 0, 0, W2, H2);
          return encodeCanvas(c3, type, 0.76).then(function (b3) {
            if (!b3) return finish(blob, cv, type, ext, W, H, file, scale);
            return finish(b3, c3, type, ext, W2, H2, file, scale);
          });
        });
      });

      function finish(outBlob, _cv, _type, _ext, w, h, original, sc) {
        if (sc === 1 && outBlob.size >= original.size) {
          return { blob: original, kept: true, ext: extFromType(original.type, original.name) };
        }
        return { blob: outBlob, w: w, h: h, ext: _ext, type: _type };
      }
    }).catch(function () {
      return { blob: file, kept: true, ext: extFromType(file.type, file.name), note: "浏览器无法解码，已保留原图" };
    });
  }

  function extFromType(type, name) {
    if (type === "image/webp") return "webp";
    if (type === "image/jpeg") return "jpg";
    if (type === "image/png") return "png";
    if (type === "image/gif") return "gif";
    if (type === "image/svg+xml") return "svg";
    var m = /\.([a-z0-9]+)$/i.exec(name || "");
    return m ? m[1].toLowerCase() : "bin";
  }

  /* ================= 上传队列 ================= */
  function addFiles(files) {
    var added = 0, tooBig = 0;
    Array.prototype.forEach.call(files, function (f) {
      if (!f || (!f.name && !f.type)) return;
      var img = isImageFile(f);
      var limit = (img ? 25 : 50) * 1024 * 1024;
      if (f.size > limit) { tooBig++; return; }
      if (QUEUE.some(function (q) { return q.name === f.name && q.file.size === f.size; })) return;
      QUEUE.push({
        id: ++QID, file: f, name: f.name || ("未命名." + extFromType(f.type, "")), orig: f.size, isImg: img,
        thumb: img ? URL.createObjectURL(f) : "",
        out: null, state: "wait", msg: ""
      });
      added++;
    });
    if (tooBig) toast("跳过 " + tooBig + " 个：图片上限 25 MB，其他文件上限 50 MB");
    else if (added) toast("已加入 " + added + " 项，正在处理…");
    if (added) recompressAll(); else paintQueue();
  }

  function recompressAll() {
    cmpGen++;
    var gen = cmpGen;
    var cfg = getCmpConfig();
    $("cmp-summary").textContent = cmpSummary(cfg);
    $("cmp-note").textContent = cmpSummary(cfg);

    var todo = QUEUE.filter(function (q) { return q.state !== "done" && q.state !== "uploading"; });
    todo.forEach(function (q) { q.state = "working"; q.out = null; q.msg = ""; });
    paintQueue();

    var idx = 0;
    function worker() {
      if (idx >= todo.length) return Promise.resolve();
      var q = todo[idx++];
      return compressOne(q.file, cfg).then(function (r) {
        if (gen !== cmpGen) return;
        q.out = r;
        q.state = "ready";
        paintQueue();
        return worker();
      });
    }
    // 两个并发压缩
    Promise.all([worker(), worker()]).then(function () {
      if (gen === cmpGen) paintQueue();
    });
  }

  function paintQueue() {
    var ul = $("up-queue");
    ul.innerHTML = "";
    QUEUE.forEach(function (q) {
      var li = document.createElement("li");
      li.className = q.state === "done" ? "ok" : q.state === "error" ? "err" : q.state === "uploading" ? "run" : "";

      var kept = q.out && q.out.kept;
      var outSize = q.out ? q.out.blob.size : q.orig;
      var pct = q.orig && outSize && q.isImg ? Math.round((1 - outSize / q.orig) * 100) : 0;

      var sizes;
      if (q.state === "working") sizes = q.isImg ? "正在压缩…" : "正在处理…";
      else if (q.state === "wait") sizes = sizeText(q.orig);
      else if (kept) sizes = sizeText(q.orig) + " · " + (q.isImg ? "保留原图" : "原样上传");
      else sizes = "<s>" + sizeText(q.orig) + "</s> → " + sizeText(outSize) +
              (q.out && q.out.w ? " · " + q.out.w + "×" + q.out.h : "");

      var badge = "";
      if (q.state !== "working" && q.out) {
        if (!kept) badge = '<span class="q-badge' + (pct > 0 ? "" : " warn") + '">' + (pct > 0 ? "-" + pct + "%" : "0%") + '</span>';
        else if (q.isImg) badge = '<span class="q-badge warn">原图</span>';
        else badge = '<span class="q-badge warn">文件</span>';
      }

      var stateText = q.state === "ready" ? "待上传"
        : q.state === "uploading" ? "上传中…"
        : q.state === "done" ? "已完成"
        : q.state === "error" ? (q.msg || "失败")
        : q.state === "working" ? (q.isImg ? "压缩中" : "处理中") : "";

      var thumbHtml;
      if (q.isImg) thumbHtml = '<img class="q-thumb" src="' + q.thumb + '" alt="">';
      else { var c = fileCat(q.name); thumbHtml = '<span class="q-thumb q-file" style="background:' + c.color + '">' + esc(c.short) + '</span>'; }

      li.innerHTML =
        thumbHtml +
        '<div class="q-info"><span class="q-name" title="' + esc(q.name) + '">' + esc(q.name) + '</span>' +
        '<span class="q-sizes">' + sizes + '</span></div>' +
        badge +
        '<span class="q-state">' + esc(stateText) + '</span>' +
        '<button class="q-rm" type="button" title="移除" aria-label="移除">' + ICON.x + '</button>';
      li.querySelector(".q-rm").addEventListener("click", function () {
        if (UPLOADING) return;
        QUEUE = QUEUE.filter(function (x) { return x !== q; });
        if (q.thumb) { try { URL.revokeObjectURL(q.thumb); } catch (e) {} }
        paintQueue();
      });
      ul.appendChild(li);
    });

    var ready = QUEUE.filter(function (q) { return q.state === "ready"; });
    var working = QUEUE.filter(function (q) { return q.state === "working"; });
    var totalOrig = QUEUE.reduce(function (s, q) { return s + q.orig; }, 0);
    var totalOut = QUEUE.reduce(function (s, q) { return s + (q.out ? q.out.blob.size : 0); }, 0);
    var saved = totalOrig ? Math.round((1 - totalOut / totalOrig) * 100) : 0;

    if (!QUEUE.length) $("up-total").textContent = "";
    else if (working.length) $("up-total").innerHTML = "正在处理 " + working.length + " 项…";
    else $("up-total").innerHTML = "共 <b>" + QUEUE.length + "</b> 项 · <b>" + sizeText(totalOut) + "</b>" + (saved > 0 ? " · 省 <b>" + saved + "%</b>" : "");

    $("up-go").disabled = UPLOADING || !ready.length;
    $("up-go").textContent = ready.length ? "上传 " + ready.length + " 项" : "开始上传";
  }

  function blobToBase64(blob) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(String(fr.result).split(",")[1] || ""); };
      fr.onerror = function () { rej(new Error("读取文件失败")); };
      fr.readAsDataURL(blob);
    });
  }
  function slugOf(name) {
    var base = name.replace(/\.[^.]+$/, "");
    base = base.replace(/[\\/:*?"<>|\s]+/g, "-").replace(/^-+|-+$/g, "");
    return (base || "image").slice(0, 40);
  }
  function targetDir() {
    var v = $("up-dir").value;
    if (v === "__custom__") {
      var c = ($("up-dir-custom").value || "").trim().replace(/[^\w\u4e00-\u9fa5.-]+/g, "-").replace(/^-+|-+$/g, "");
      return c || String(new Date().getFullYear());
    }
    if (v === "__year__") return String(new Date().getFullYear());
    return v;
  }
  function pathExists(path) {
    return fetch(API_REPO + "/contents/" + encPath(path) + "?ref=" + BRANCH, { headers: ghHeaders(), cache: "no-store" })
      .then(function (r) { return r.ok; })
      .catch(function () { return false; });
  }
  function buildUploadPath(q, dir, nm) {
    var root = q.isImg ? ROOT : FILE_ROOT;
    var ext = (q.out.ext || "bin").toLowerCase();
    if (nm.mode === "original") return { path: root + dir + "/" + slugOf(q.name) + "." + ext, custom: true };
    if (nm.mode === "custom" && nm.custom) {
      var base = slugOf(nm.custom) + (nm.total > 1 ? "-" + (nm.index + 1) : "");
      return { path: root + dir + "/" + base + "." + ext, custom: true };
    }
    return { path: root + dir + "/" + Date.now() + "_" + slugOf(q.name) + "." + ext, custom: false };
  }
  function uploadOne(q, dir, nm) {
    var out = q.out.blob;
    var info = buildUploadPath(q, dir, nm);
    var path = info.path;
    return blobToBase64(out).then(function (b64) {
      var prep = info.custom
        ? pathExists(path).then(function (ex) {
            if (!ex) return;
            var dot = path.lastIndexOf(".");
            path = path.slice(0, dot) + "_" + Date.now() + path.slice(dot);
          })
        : Promise.resolve();
      return prep.then(function () {
        var attempt = 0;
        function tryOnce() {
          attempt++;
          return fetch(API_REPO + "/contents/" + encPath(path), {
            method: "PUT",
            headers: Object.assign({ "Content-Type": "application/json" }, ghHeaders()),
            body: JSON.stringify({ message: "上传" + (q.isImg ? "图片 " : "文件 ") + q.name, content: b64, branch: BRANCH })
          }).then(function (r) {
            if (r.ok) return path;
            return r.json().catch(function () { return {}; }).then(function (j) {
              if (r.status === 401) throw fatal("令牌无效或已过期");
              if (r.status === 403) throw fatal("令牌没有写权限");
              if (r.status === 422) throw fatal(j.message || "仓库拒绝：文件过大或已存在");
              if ((r.status === 409 || r.status >= 500) && attempt < 3) return sleep(600 * attempt).then(tryOnce);
              throw new Error(j.message || ("HTTP " + r.status));
            });
          }, function () {
            if (attempt < 3) return sleep(600 * attempt).then(tryOnce);
            throw new Error("网络错误，请检查连接");
          });
        }
        return tryOnce();
      });
    });
  }
  function fatal(msg) { var e = new Error(msg); e.fatal = true; return e; }

  function startUpload() {
    if (UPLOADING) return;
    if (!ensureAuth()) return;
    var todo = QUEUE.filter(function (q) { return q.state === "ready"; });
    if (!todo.length) { toast("没有待上传的图片"); return; }
    if (!state.canPush) { toast("当前令牌没有该仓库的写权限"); return; }

    UPLOADING = true;
    paintQueue();
    var bar = $("up-bar");
    var fill = bar.querySelector("i");
    bar.hidden = false;
    fill.style.width = "0%";
    var dirSel = $("up-dir").value;
    var nm = {
      mode: $("up-naming").value,
      custom: ($("up-name-custom").value || "").trim(),
      total: todo.length,
      index: 0
    };
    var ok = 0, done = 0, dead = false;

    (function next(i) {
      if (i >= todo.length) {
        UPLOADING = false;
        bar.hidden = true;
        paintQueue();
        if (dead) { toast("令牌失效，请重新登录"); openUp(); return; }
        if (ok) { toast("已上传 " + ok + " 项"); MANIFEST_DIRTY = true; sync(true); }
        else toast("上传失败，请查看列表中的原因");
        return;
      }
      var q = todo[i];
      if (dead) { fill.style.width = Math.round(((i + 1) / todo.length) * 100) + "%"; next(i + 1); return; }
      q.state = "uploading"; q.msg = "";
      nm.index = i;
      paintQueue();
      uploadOne(q, routeDir(q.isImg, dirSel), nm).then(function (path) {
        q.state = "done"; q.path = path; ok++;
        q.thumbDone = true;
      }).catch(function (err) {
        q.state = "error"; q.msg = err.message;
        if (err.fatal || /令牌/.test(err.message)) dead = true;
      }).then(function () {
        done++;
        fill.style.width = Math.round((done / todo.length) * 100) + "%";
        paintQueue();
        setTimeout(function () { next(i + 1); }, 260);
      });
    })(0);
  }

  /* ================= 弹层：上传 ================= */
  function paintDirOptions() {
    var sel = $("up-dir");
    var prev = sel.value;
    var imgDirs = [], fileDirs = [];
    state.all.forEach(function (it) {
      if (it.dir === "未分类") return;
      var arr = it.kind === "file" ? fileDirs : imgDirs;
      if (arr.indexOf(it.dir) === -1) arr.push(it.dir);
    });
    (state.markers || []).forEach(function (m) {
      var arr = m.lib === "file" ? fileDirs : imgDirs;
      if (arr.indexOf(m.dir) === -1) arr.push(m.dir);
    });
    imgDirs.sort(dirOrder); fileDirs.sort(dirOrder);
    var y = new Date().getFullYear();
    var html = '<optgroup label="自动"><option value="__year__">按年份（web/' + y + ' · files/' + y + '）</option></optgroup>';
    html += '<optgroup label="图片目录 web/">';
    imgDirs.forEach(function (d) { html += '<option value="web:' + esc(d) + '">web/' + esc(d) + '</option>'; });
    html += '</optgroup>';
    html += '<optgroup label="文件目录 files/">';
    fileDirs.forEach(function (d) { html += '<option value="files:' + esc(d) + '">files/' + esc(d) + '</option>'; });
    html += '</optgroup>';
    html += '<optgroup label="其他"><option value="__custom__">自定义目录…</option></optgroup>';
    sel.innerHTML = html;
    sel.value = "__year__";
    if (prev && Array.prototype.some.call(sel.options, function (o) { return o.value === prev; })) sel.value = prev;
    $("up-dir-custom").hidden = sel.value !== "__custom__";
  }

  function routeDir(isImg, sel) {
    var year = String(new Date().getFullYear());
    if (sel === "__custom__") {
      var c = ($("up-dir-custom").value || "").trim().replace(/[^\w\u4e00-\u9fa5.-]+/g, "-").replace(/^-+|-+$/g, "");
      return c || year;
    }
    if (sel.indexOf("web:") === 0) return isImg ? sel.slice(4) : year;
    if (sel.indexOf("files:") === 0) return isImg ? year : sel.slice(4);
    return year;
  }

  function openUp() {
    $("up-modal").hidden = false;
    paintDirOptions();
    $("up-name-custom").hidden = $("up-naming").value !== "custom";
    var has = !!state.token;
    $("up-auth").hidden = has;
    $("up-main").hidden = !has;
    if (has) {
      paintAccount();
      paintQueue();
      var activeMode = document.querySelector("#cmp-mode button.on").dataset.mode;
      $("cmp-custom").hidden = activeMode !== "custom";
      $("cmp-summary").textContent = cmpSummary(getCmpConfig());
      $("cmp-note").textContent = cmpSummary(getCmpConfig());
    } else {
      $("up-token").value = "";
      setTimeout(function () { $("up-token").focus(); }, 80);
    }
  }
  function closeUp() { $("up-modal").hidden = true; }
  function paintAccount() {
    $("up-user").textContent = state.user ? "@" + state.user : "已登录";
    $("up-perm").textContent = state.canPush ? "已连接仓库 · 具备读写权限" : "已登录，但该令牌对仓库没有写权限";
    $("up-avatar").style.background = state.canPush ? "linear-gradient(140deg,#6366f1,#4f46e5)" : "linear-gradient(140deg,#f59e0b,#d97706)";
  }

  /* ================= 主题 ================= */
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
  }

  /* ================= 事件绑定 ================= */
  function bind() {
    /* 顶栏 */
    $("btn-theme").addEventListener("click", function () {
      applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
    });
    $("btn-help").addEventListener("click", function () { $("ks").hidden = false; });
    $("ks-close").addEventListener("click", function () { $("ks").hidden = true; });
    $("ks").addEventListener("click", function (e) { if (e.target === $("ks")) $("ks").hidden = true; });
    $("btn-sync").addEventListener("click", function () { sync(true); });
    $("btn-upload").addEventListener("click", function () { openUp(); });
    $("btn-select").addEventListener("click", function () {
      if (state.selecting) exitSelect(); else enterSelect();
    });

    /* 搜索 / 排序 / 视图 */
    $("q").addEventListener("input", function (e) {
      state.kw = e.target.value;
      if (state.selecting) exitSelect();
      renderDirs(); renderAll();
    });
    $("sort").addEventListener("change", function (e) { state.sort = e.target.value; renderAll(); });
    Array.prototype.forEach.call(document.querySelectorAll("#seg-view button"), function (b) {
      b.addEventListener("click", function () {
        state.view = b.dataset.view;
        $("grid").setAttribute("data-view", state.view);
        Array.prototype.forEach.call(document.querySelectorAll("#seg-view button"), function (x) { x.classList.toggle("on", x === b); });
      });
    });
    $("fav-filter").addEventListener("click", function () {
      state.favOnly = !state.favOnly;
      state.dir = "全部"; state.kw = ""; $("q").value = "";
      if (state.selecting) exitSelect();
      renderDirs(); renderAll();
    });
    $("empty-reset").addEventListener("click", function () {
      state.kw = ""; $("q").value = ""; state.favOnly = false; state.dir = "全部";
      renderDirs(); renderAll();
    });

    /* 多选操作条 */
    $("sel-all").addEventListener("click", function () {
      var allOn = state.flat.every(function (it) { return state.selected[it.path]; });
      if (allOn) state.selected = {};
      else state.flat.forEach(function (it) { state.selected[it.path] = true; });
      Array.prototype.forEach.call(document.querySelectorAll(".card"), function (c) {
        c.classList.toggle("sel", !!state.selected[c.dataset.path]);
      });
      paintSelbar();
    });
    $("sel-copy").addEventListener("click", function () {
      var items = selectedItems();
      if (!items.length) return;
      copyText(items.map(function (it) { return linkOf(it, "custom"); }).join("\n"), "已复制 " + items.length + " 条链接");
    });
    $("sel-del").addEventListener("click", function () { askDelete(selectedItems()); });
    $("sel-cancel").addEventListener("click", exitSelect);

    /* 灯箱 */
    $("lb-close").addEventListener("click", closeLb);
    $("lb-prev").addEventListener("click", function () { stepLb(-1); });
    $("lb-next").addEventListener("click", function () { stepLb(1); });
    $("lb-info-btn").addEventListener("click", toggleInfo);
    $("lb-info-x").addEventListener("click", toggleInfo);
    $("lb-play").addEventListener("click", function () { if (state.play) stopPlay(); else startPlay(); });
    $("lb-fav").addEventListener("click", function () {
      var it = state.flat[state.lb];
      if (it) toggleFav(it.path);
    });
    $("lb-del").addEventListener("click", function () {
      var it = state.flat[state.lb];
      if (it) askDelete([it]);
    });
    $("lb").addEventListener("click", function (e) {
      if (e.target === $("lb") || e.target === $("lb-body")) closeLb();
    });
    $("lb-copy").addEventListener("click", function (e) {
      e.stopPropagation();
      if ($("lb-menu").hidden) showMenu(); else hideMenu();
    });
    document.addEventListener("click", function (e) { if (!e.target.closest(".copy-wrap")) hideMenu(); });

    Array.prototype.forEach.call(document.querySelectorAll("[data-copy]"), function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var it = state.flat[state.lb];
        if (!it) return;
        var kind = btn.dataset.copy;
        copyText(linkOf(it, kind), "已复制 · " + (kind === "custom" ? HOST_CUSTOM : kind === "pages" ? HOST_PAGES : kind === "raw" ? "Raw 直链" : kind === "md" ? "Markdown" : "HTML"));
        hideMenu();
      });
    });

    /* 上传弹层 */
    $("up-close").addEventListener("click", closeUp);
    $("up-modal").addEventListener("click", function (e) { if (e.target === $("up-modal")) closeUp(); });
    $("up-save").addEventListener("click", function () {
      var v = $("up-token").value.trim();
      if (!/^(gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})$/.test(v)) { toast("令牌格式看起来不对"); return; }
      var btn = $("up-save");
      btn.disabled = true; btn.textContent = "验证中…";
      verifyToken(v).then(function (info) {
        if (!info.canPush) { toast("这枚令牌对仓库没有写权限"); return; }
        saveToken(v);
        btn.disabled = false; btn.textContent = "验证并保存";
        $("up-token").value = "";
        openUp();
        toast("已登录 @" + info.login);
      }).catch(function (err) {
        btn.disabled = false; btn.textContent = "验证并保存";
        toast(err.message);
      });
    });
    $("up-token").addEventListener("keydown", function (e) { if (e.key === "Enter") $("up-save").click(); });
    $("up-logout").addEventListener("click", function () { dropToken(); openUp(); toast("已退出登录"); });
    $("drop").addEventListener("click", function () { $("file").click(); });
    $("drop").addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("file").click(); } });
    $("file").addEventListener("change", function (e) { addFiles(e.target.files); e.target.value = ""; });
    ["dragenter", "dragover"].forEach(function (ev) {
      $("drop").addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); $("drop").classList.add("over"); });
    });
    ["dragleave", "drop"].forEach(function (ev) {
      $("drop").addEventListener(ev, function (e) {
        e.preventDefault(); e.stopPropagation(); $("drop").classList.remove("over");
        if (ev === "drop" && e.dataTransfer) addFiles(e.dataTransfer.files);
      });
    });
    document.addEventListener("paste", function (e) {
      if ($("up-modal").hidden || $("up-main").hidden) return;
      var files = e.clipboardData && e.clipboardData.files;
      if (files && files.length) { e.preventDefault(); addFiles(files); }
    });
    $("up-dir").addEventListener("change", function () {
      $("up-dir-custom").hidden = $("up-dir").value !== "__custom__";
      if (!$("up-dir-custom").hidden) $("up-dir-custom").focus();
    });
    $("up-naming").addEventListener("change", function () {
      var c = $("up-naming").value === "custom";
      $("up-name-custom").hidden = !c;
      if (c) $("up-name-custom").focus();
    });
    /* 目录管理弹窗 & 退出登录 */
    $("mkdir-ok").addEventListener("click", submitMkdir);
    $("mkdir-cancel").addEventListener("click", closeMkdir);
    $("mkdir").addEventListener("click", function (e) { if (e.target === $("mkdir")) closeMkdir(); });
    $("mkdir-name").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); submitMkdir(); } });
    $("btn-logout").addEventListener("click", function () { lockApp(true); });
    $("gate-form").addEventListener("submit", function (e) {
      e.preventDefault();
      tryLogin($("gate-user").value.trim(), $("gate-pass").value);
    });
    Array.prototype.forEach.call(document.querySelectorAll("#cmp-mode button"), function (b) {
      b.addEventListener("click", function () {
        Array.prototype.forEach.call(document.querySelectorAll("#cmp-mode button"), function (x) { x.classList.toggle("on", x === b); });
        $("cmp-custom").hidden = b.dataset.mode !== "custom";
        recompressAll();
      });
    });
    ["cmp-max", "cmp-q", "cmp-fmt"].forEach(function (id) {
      $(id).addEventListener("input", function () {
        if (id === "cmp-q") $("cmp-qv").textContent = $("cmp-q").value;
        if (document.querySelector("#cmp-mode button.on").dataset.mode === "custom" || id === "cmp-max") recompressAll();
      });
    });
    $("cmp-q").addEventListener("change", function () { recompressAll(); });
    $("up-clear").addEventListener("click", function () {
      if (UPLOADING) return;
      QUEUE.forEach(function (q) { try { URL.revokeObjectURL(q.thumb); } catch (e) {} });
      QUEUE = []; paintQueue();
    });
    $("up-go").addEventListener("click", startUpload);

    /* 确认框 */
    $("dlg-ok").addEventListener("click", function () { closeDlg(true); });
    $("dlg-cancel").addEventListener("click", function () { closeDlg(false); });
    $("dlg").addEventListener("click", function (e) { if (e.target === $("dlg")) closeDlg(false); });

    /* 键盘 */
    document.addEventListener("keydown", function (e) {
      if (!state.unlocked) return;
      var tag = (e.target && e.target.tagName) || "";
      var typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

      if (!$("mkdir").hidden) { if (e.key === "Escape") closeMkdir(); return; }
      if (!$("dlg").hidden) {
        if (e.key === "Escape") closeDlg(false);
        else if (e.key === "Enter") closeDlg(true);
        return;
      }
      if (!$("ks").hidden) { if (e.key === "Escape") $("ks").hidden = true; return; }
      if (!$("up-modal").hidden) { if (e.key === "Escape") closeUp(); return; }

      if (!$("lb").hidden) {
        if (e.key === "Escape") { if ($("lb-menu").hidden) closeLb(); else hideMenu(); }
        else if (e.key === "ArrowLeft") stepLb(-1);
        else if (e.key === "ArrowRight") stepLb(1);
        else if (e.key === " ") { e.preventDefault(); if (state.play) stopPlay(); else startPlay(); }
        else if (e.key.toLowerCase() === "i") toggleInfo();
        else if (e.key.toLowerCase() === "f") { var it = state.flat[state.lb]; if (it) toggleFav(it.path); }
        else if (e.key === "Delete" || e.key === "Backspace") { var it2 = state.flat[state.lb]; if (it2) { e.preventDefault(); askDelete([it2]); } }
        return;
      }
      if (typing) return;

      if (e.key === "/") { e.preventDefault(); $("q").focus(); }
      else if (e.key.toLowerCase() === "u") openUp();
      else if (e.key.toLowerCase() === "s") { if (state.selecting) exitSelect(); else enterSelect(); }
      else if (e.key === "?") $("ks").hidden = false;
      else if (e.key.toLowerCase() === "n") openMkdir(state.lib === "file" ? "file" : "img");
      else if (e.key === "Escape" && state.selecting) exitSelect();
      else if ((e.key === "Delete" || e.key === "Backspace") && state.selecting) {
        var items = selectedItems();
        if (items.length) { e.preventDefault(); askDelete(items); }
      }
    });

    /* 触屏滑动 */
    (function () {
      var x0 = null, y0 = null, stage = $("lb");
      stage.addEventListener("touchstart", function (e) {
        if (e.touches.length === 1) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }
      }, { passive: true });
      stage.addEventListener("touchend", function (e) {
        if (x0 === null) return;
        var dx = e.changedTouches[0].clientX - x0;
        var dy = e.changedTouches[0].clientY - y0;
        if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) && !state.zoomed) stepLb(dx > 0 ? -1 : 1);
        x0 = null; y0 = null;
      }, { passive: true });
    })();

    bindZoom();
  }

  /* ================= 登录门禁 ================= */
  function sessionSaved() {
    try { return localStorage.getItem(GATE_KEY) === "ok"; } catch (e) { return false; }
  }
  function tryLogin(user, pass) {
    if (user === GATE_USER && pass === GATE_PASS) {
      state.unlocked = true;
      if ($("gate-keep").checked) { try { localStorage.setItem(GATE_KEY, "ok"); } catch (e) {} }
      $("gate-err").hidden = true;
      var g = $("gate");
      g.classList.add("leaving");
      document.documentElement.classList.remove("locked");
      setTimeout(function () { g.hidden = true; g.classList.remove("leaving"); }, 280);
      $("gate-pass").value = "";
      toast("欢迎回来");
    } else {
      $("gate-err").hidden = false;
      var card = document.querySelector(".gate-card");
      card.classList.remove("shake");
      void card.offsetWidth;
      card.classList.add("shake");
    }
  }
  function lockApp(clearSaved) {
    if (clearSaved) { try { localStorage.removeItem(GATE_KEY); } catch (e) {} }
    state.unlocked = false;
    var g = $("gate");
    g.classList.remove("leaving");
    g.hidden = false;
    document.documentElement.classList.add("locked");
    $("gate-user").value = ""; $("gate-pass").value = "";
    $("gate-err").hidden = true;
    if (!$("up-modal").hidden) closeUp();
    if (!$("lb").hidden) closeLb();
    $("ks").hidden = true;
    closeDlg(false);
    setTimeout(function () { $("gate-user").focus(); }, 60);
  }

  /* ================= 启动 ================= */
  function boot() {
    var savedTheme = null;
    try { savedTheme = localStorage.getItem(THEME_KEY); } catch (e) {}
    if (!savedTheme) savedTheme = (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
    applyTheme(savedTheme);

    loadFavs();
    loadToken();
    bind();

    state.unlocked = sessionSaved();
    if (state.unlocked) {
      $("gate").hidden = true;
    } else {
      document.documentElement.classList.add("locked");
      $("gate").hidden = false;
      setTimeout(function () { $("gate-user").focus(); }, 80);
    }

    state.all = normalize(SEED.map(function (r) { return r.slice(); }));
    renderDirs();
    renderAll();

    var cached = readCache();
    if (cached) { state.markers = cached.markers || []; state.all = normalize(cached.items); renderDirs(); renderAll(); }
    sync(false);

    // 已有 token 时后台静默校验一次，用于显示上传权限
    if (state.token) {
      verifyToken(state.token).then(function () { paintAccount(); }).catch(function () {
        // 令牌失效时不主动弹窗，等用户操作时再提示
      });
    }
    paintQueue();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();