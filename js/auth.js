/*
 * auth.js —— 纯前端演示版登录 / 注册 + 来源页跳转
 * 账号信息保存在浏览器 localStorage，登录状态保存在 sessionStorage。
 * 适合课程作业 / 静态站点演示；真实项目请改用后端 + 数据库 + bcrypt 加盐哈希 + HTTPS。
 */
(function () {
  "use strict";

  var USERS_KEY = "zznl_users_v1";
  var SESSION_KEY = "zznl_session_v1";

  /* 允许跳转的页面白名单，防止被篡改成外部地址（开放重定向） */
  var SAFE_PAGES = ["index.html", "about.html", "history.html", "deeds.html", "comment.html"];

  /* 简单哈希：仅避免明文存储，并非安全加密 */
  function hashPwd(str) {
    var h = 5381;
    for (var i = 0; i < str.length; i++) {
      h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    }
    return "h_" + (h >>> 0).toString(16);
  }

  function readUsers() {
    try {
      var data = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  }

  function writeUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function currentUser() {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
    } catch (e) {
      return null;
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (m) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m];
    });
  }

  /* 校验跳转目标：只接受本站页面文件名，其余一律回首页 */
  function safeRedirect(raw) {
    if (!raw) return "index.html";
    try { raw = decodeURIComponent(raw); } catch (e) {}
    raw = String(raw).split("?")[0].split("#")[0].split("/").pop();
    return SAFE_PAGES.indexOf(raw) >= 0 ? raw : "index.html";
  }

  /* 从 URL 的 ?redirect= 参数读取目标页 */
  function redirectTarget() {
    var search = location.search || "";
    var m = search.match(/[?&]redirect=([^&]*)/);
    return safeRedirect(m ? m[1] : "index.html");
  }

  /* 当前页面文件名（用于生成带来源的登录链接） */
  function currentPage() {
    var cur = (location.pathname || "").split("/").pop();
    return SAFE_PAGES.indexOf(cur) >= 0 ? cur : redirectTarget();
  }

  function showMsg(text, ok) {
    var box = document.getElementById("authMsg");
    if (!box) return;
    box.textContent = text;
    box.className = "auth-msg " + (ok ? "ok" : "err");
  }

  function value(id) {
    var el = document.getElementById(id);
    return el ? el.value.trim() : "";
  }

  /* 导航栏登录状态：未登录显示登录/注册（带来源），已登录显示用户名/退出 */
  function renderNav() {
    var box = document.getElementById("navAuth");
    if (!box) return;
    var user = currentUser();
    if (user) {
      box.innerHTML =
        '<span class="nav-user">你好，' + escapeHtml(user.username) + "</span>" +
        '<button type="button" class="nav-logout" id="navLogout">退出</button>';
      var logoutBtn = document.getElementById("navLogout");
      if (logoutBtn) {
        logoutBtn.addEventListener("click", function () {
          sessionStorage.removeItem(SESSION_KEY);
          location.href = currentPage();
        });
      }
    } else {
      var suffix = "?redirect=" + encodeURIComponent(currentPage());
      box.innerHTML =
        '<a href="login.html' + suffix + '">登录</a>' +
        '<a class="nav-reg" href="register.html' + suffix + '">注册</a>';
    }
  }

  /* 表单页：互跳链接与返回链接都带上来源目标 */
  function bindLinks() {
    var target = redirectTarget();
    var foot = document.getElementById("footRegister") || document.getElementById("footLogin");
    if (foot) {
      var page = foot.id === "footRegister" ? "register.html" : "login.html";
      foot.href = page + "?redirect=" + encodeURIComponent(target);
    }
    var back = document.getElementById("authBack");
    if (back) back.href = target;
  }

  /* 注册 */
  var regForm = document.getElementById("registerForm");
  if (regForm) {
    regForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = value("regUsername");
      var pwd = value("regPassword");
      var pwd2 = value("regPassword2");

      if (name.length < 2) return showMsg("用户名至少 2 个字符");
      if (pwd.length < 6) return showMsg("密码至少 6 位");
      if (pwd !== pwd2) return showMsg("两次输入的密码不一致");

      var users = readUsers();
      for (var i = 0; i < users.length; i++) {
        if (users[i].username === name) return showMsg("该用户名已被注册");
      }

      users.push({ username: name, password: hashPwd(pwd), created: Date.now() });
      writeUsers(users);
      showMsg("注册成功，正在跳转到登录页…", true);
      setTimeout(function () {
        location.href = "login.html?redirect=" + encodeURIComponent(redirectTarget());
      }, 800);
    });
  }

  /* 登录 */
  var loginForm = document.getElementById("loginForm");
  if (loginForm) {
    loginForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = value("loginUsername");
      var pwd = value("loginPassword");
      var users = readUsers();

      for (var i = 0; i < users.length; i++) {
        if (users[i].username === name && users[i].password === hashPwd(pwd)) {
          sessionStorage.setItem(SESSION_KEY, JSON.stringify({ username: name }));
          showMsg("登录成功，正在跳转…", true);
          setTimeout(function () { location.href = redirectTarget(); }, 600);
          return;
        }
      }
      showMsg("用户名或密码错误");
    });
  }

  renderNav();
  bindLinks();
})();
