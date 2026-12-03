const FIREBASE_BASE = "https://itms-chat-default-rtdb.asia-southeast1.firebasedatabase.app";
const FIREBASE_USERS_URL = `${FIREBASE_BASE}/users.json`;
const FIREBASE_PROFILES_URL = `${FIREBASE_BASE}/profiles.json`;
const FIREBASE_ANNOUNCE_URL = `${FIREBASE_BASE}/announcement.json`;
const FIREBASE_STORIES_URL = `${FIREBASE_BASE}/stories.json`;
const FIREBASE_SUPPORT_URL = `${FIREBASE_BASE}/supportConfig.json`;
const FIREBASE_SUBADMINS_URL = `${FIREBASE_BASE}/subAdmins.json`;

const ADMIN_USERNAME = "ameermuslim";
const ADMIN_DEFAULT_PASS = "1234";

let SUB_ADMINS = JSON.parse(localStorage.getItem("itms_subadmins_cache") || "{}");
let SUPPORT_WA_URL = localStorage.getItem("itms_wa_url") || "https://wa.me/923401711709";

let ALLOWED_USERS = { ameermuslim: "1234", ali: "1234", ishaq: "1234", waseem: "1234" };
let USER_PROFILES = JSON.parse(localStorage.getItem("itms_profiles_cache") || "{}");
let ALL_STORIES = JSON.parse(localStorage.getItem("itms_stories_cache") || "{}");

let lang = localStorage.getItem("itms_lang") || "ur";
let currentTheme = localStorage.getItem("itms_theme") || "dark";
let privacyPrefs = JSON.parse(
  localStorage.getItem("itms_privacy") ||
    '{"showOnline":true,"sound":true,"enterSend":true,"pin":"","dataSaver":true,"readReceipts":true,"voicePreview":true,"fontSize":"14.5px","disappearMs":0,"blurShield":false,"autoTheme":false,"ringtoneStyle":"liquid"}'
);

let currentUsername = "";
let activeChat = "";
let toastTargetChat = "";
let chatFilter = "all";
let activeFolderFilter = "";
let ghostReadMode = false;
let deferredPwaPrompt = null;
let tabBlinkInterval = null;
const ORIGINAL_DOC_TITLE = "ITMS Messenger — Ultra Lite & 3D Liquid Glass";

let chatHistory = {};
let draftsMap = JSON.parse(localStorage.getItem("itms_drafts") || "{}");
let bytesUsedSession = Number(localStorage.getItem("itms_bytes_today") || 0);

let isCheckingInbox = false;
let isPreviewMode = false;
let processedIds = new Set();
let selectedMsgIndex = null;
let activeReplyQuote = null;
let lastTypingSent = 0;
let typingResetTimer = null;
let lastClickTime = 0;
let lastClickMsgIdx = -1;
let calcPendingResult = "";
let touchStartX = 0;

let voiceChangerMode = "normal";
let pendingVoiceData = null;
let mediaRecorder = null;
let audioChunks = [];
let audioStream = null;
let recTimerInterval = null;
let recSeconds = 0;

let pc = null;
let localStream = null;
let incomingOfferData = null;
let ringtoneInterval = null;
let dialbackInterval = null;
let customRingAudioObj = null;
let callSecondsInterval = null;
let callDurationSec = 0;

const QUICK_TEMPLATES = [
  "السلام علیکم!",
  "وعلیکم السلام",
  "جی بالکل، ٹھیک ہے۔",
  "ابھی مصروف ہوں، تھوڑی دیر میں بات کرتا ہوں۔",
  "فائل موصول ہو گئی ہے، شکریہ!",
];
const QUICK_EMOJIS = ["❤️", "😂", "👍", "🙏", "🔥", "😊", "😍", "🎉", "👏", "✅", "🤝", "🌹", "💯", "😢", "😮", "🤔"];

const texts = {
  ur: {
    title: "ITMS میسنجر",
    sub: "مخصوص یوزر نیم اور پاس ورڈ درج کریں",
    loginBtn: "داخل ہوں",
    checking: "تصدیق ہو رہی ہے...",
    wrongAuth: "یوزر نیم یا پاس ورڈ غلط ہے!",
    searchPh: "ممبر تلاش کریں (Ctrl+K)...",
    connect: "رابطہ",
    noChat: "کوئی چیٹ منتخب نہیں ہے",
    msgPh: "میسج لکھیں یا =250*4",
    send: "بھیجیں",
    unavailable: "یہ ممبر فہرست میں شامل نہیں ہے!",
    tabAll: "تمام",
    tabGroups: "گروپس",
    tabUnread: "نئے",
    tabPinned: "پن",
    tabArchived: "آرکائیو",
    waAsk: "نیا یوزر نیم یا پاس ورڈ لینے کے لیے امیر مسلم سے براہِ راست رابطہ کریں:",
    waBtn: "واٹس ایپ پر ڈائریکٹ رابطہ کریں",
    founderBadge: "بانی و ایڈمن: امیر مسلم",
    footerBrand: "ITMS Messenger • ملکیت: <strong>امیر مسلم</strong>",
    langToggle: "English میں بدلیں",
    langShort: "EN",
  },
  en: {
    title: "ITMS Messenger",
    sub: "Enter authorized Username & Password",
    loginBtn: "Login",
    checking: "Verifying...",
    wrongAuth: "Invalid Username or Password!",
    searchPh: "Search member (Ctrl+K)...",
    connect: "Connect",
    noChat: "No chat selected",
    msgPh: "Write message or =250*4",
    send: "Send",
    unavailable: "Member is not in the authorized list!",
    tabAll: "All",
    tabGroups: "Groups",
    tabUnread: "Unread",
    tabPinned: "Pinned",
    tabArchived: "Archive",
    waAsk: "Contact Ameer Muslim directly on WhatsApp for a new username & password:",
    waBtn: "Direct Contact on WhatsApp",
    founderBadge: "Founder & Admin: Ameer Muslim",
    footerBrand: "ITMS Messenger • Owner: <strong>Ameer Muslim</strong>",
    langToggle: "اردو میں تبدیل کریں",
    langShort: "اردو",
  },
};

// PWA Service Worker & Install Prompt (0 Rupees Android/iOS App)
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPwaPrompt = e;
  const banner = document.getElementById("pwa-install-banner");
  if (banner) banner.style.display = "flex";
});
async function installPwaApp() {
  if (!deferredPwaPrompt) return;
  deferredPwaPrompt.prompt();
  await deferredPwaPrompt.userChoice;
  deferredPwaPrompt = null;
  document.getElementById("pwa-install-banner").style.display = "none";
}

// Desktop Keyboard Shortcuts (Update #13)
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    document.getElementById("target-username")?.focus();
  } else if (e.altKey && e.key.toLowerCase() === "n") {
    e.preventDefault();
    if (currentUsername) openCreateGroupModal();
  } else if (e.key === "Escape") {
    closeAllPopups();
    if (activeChat) closeChatMobile();
  }
});

// Background Tab Title Blink Alert (Update #4)
function startTabTitleAlert(senderLabel) {
  if (!document.hidden) return;
  clearInterval(tabBlinkInterval);
  let toggle = false;
  tabBlinkInterval = setInterval(() => {
    document.title = toggle ? ORIGINAL_DOC_TITLE : `(1) نیا میسج: ${senderLabel}`;
    toggle = !toggle;
  }, 1100);
}
window.addEventListener("focus", () => {
  clearInterval(tabBlinkInterval);
  document.title = ORIGINAL_DOC_TITLE;
  document.body.classList.remove("privacy-shield-active");
});
window.addEventListener("blur", () => {
  if (privacyPrefs.blurShield) document.body.classList.add("privacy-shield-active");
});

function applyLangUI() {
  const t = texts[lang];
  document.getElementById("txt-title").innerText = t.title;
  document.getElementById("txt-sub").innerText = t.sub;
  document.getElementById("txt-login-btn").innerText = t.loginBtn;
  document.getElementById("target-username").placeholder = t.searchPh;
  document.getElementById("txt-connect").innerText = t.connect;
  if (!activeChat) document.getElementById("chat-with").innerText = t.noChat;
  document.getElementById("msg-input").placeholder = t.msgPh;
  document.getElementById("txt-send").innerText = t.send;

  if (document.getElementById("tab-all")) document.getElementById("tab-all").innerText = t.tabAll;
  if (document.getElementById("tab-groups")) document.getElementById("tab-groups").innerText = t.tabGroups;
  if (document.getElementById("tab-pinned")) document.getElementById("tab-pinned").innerText = t.tabPinned;
  if (document.getElementById("tab-archived")) document.getElementById("tab-archived").innerText = t.tabArchived;
  if (document.getElementById("txt-wa-ask")) document.getElementById("txt-wa-ask").innerText = t.waAsk;
  if (document.getElementById("txt-wa-btn")) document.getElementById("txt-wa-btn").innerText = t.waBtn;
  if (document.getElementById("txt-founder-badge")) document.getElementById("txt-founder-badge").innerText = t.founderBadge;
  if (document.getElementById("txt-footer-brand")) document.getElementById("txt-footer-brand").innerHTML = t.footerBrand;

  document.querySelectorAll(".lang-toggle-label").forEach((el) => (el.innerText = t.langToggle));
  document.querySelectorAll(".lang-short-label").forEach((el) => (el.innerText = t.langShort));
  renderContacts();
}

function toggleLang() {
  lang = lang === "ur" ? "en" : "ur";
  localStorage.setItem("itms_lang", lang);
  applyLangUI();
}

function applyWhatsappLinksUI() {
  const loginLink = document.getElementById("login-wa-direct-link");
  const chatLink = document.getElementById("chat-wa-direct-link");
  const msgParam = "?text=" + encodeURIComponent("السلام علیکم امیر مسلم بھائی! مجھے ITMS Messenger کا نیا یوزر نیم اور پاس ورڈ چاہیے۔");
  if (loginLink) loginLink.href = SUPPORT_WA_URL + msgParam;
  if (chatLink) chatLink.href = SUPPORT_WA_URL;
}

function triggerHaptic() {
  try {
    if (navigator.vibrate) navigator.vibrate(25);
  } catch (e) {}
}

// Ghost Read Mode Toggle (Update #12)
function toggleGhostReadMode() {
  ghostReadMode = !ghostReadMode;
  const btn = document.getElementById("ghost-mode-btn");
  btn.classList.toggle("ghost-active", ghostReadMode);
  showInAppToast(
    "",
    ghostReadMode ? "گھوسٹ ریڈ موڈ آن (Ghost ON)" : "گھوسٹ ریڈ موڈ آف",
    ghostReadMode ? "اب آپ میسجز پڑھیں گے تو سامنے والے کو بلیو ٹِک نہیں جائے گا۔" : "اب بلیو ٹِک نارمل طریقے سے کام کرے گا۔"
  );
}

function startVoiceToTextDictation() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    alert("آپ کے براؤزر میں بول کر ٹائپ کرنے کی سہولت دستیاب نہیں ہے۔");
    return;
  }
  const btn = document.getElementById("dictate-btn");
  const rec = new SpeechRec();
  rec.lang = lang === "ur" ? "ur-PK" : "en-US";
  btn.classList.add("recording");
  rec.onresult = (e) => {
    const inp = document.getElementById("msg-input");
    inp.value = (inp.value ? inp.value + " " : "") + e.results[0][0].transcript;
    onMessageInputChange();
  };
  rec.onend = () => btn.classList.remove("recording");
  rec.onerror = () => btn.classList.remove("recording");
  rec.start();
}

// Original High-Volume Message Tone (Kept Intact)
function playHighVolumeMsgTone() {
  if (!privacyPrefs.sound) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const now = ctx.currentTime;
    [1046.5, 1318.5, 1567.98].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.65, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.32);
    });
  } catch (e) {}
}

// Upgraded 4-Mode Call Ringtone Engine (0 KB Synth + Custom MP3)
function playRingBursts() {
  const style = privacyPrefs.ringtoneStyle || "liquid";
  if (style === "silent" || !privacyPrefs.sound) {
    try {
      if (navigator.vibrate) navigator.vibrate([400, 200, 400]);
    } catch (e) {}
    return;
  }
  if (style === "custom") {
    const savedMp3 = localStorage.getItem("itms_custom_ringtone");
    if (savedMp3) {
      if (!customRingAudioObj) customRingAudioObj = new Audio(savedMp3);
      customRingAudioObj.currentTime = 0;
      customRingAudioObj.play().catch(() => {});
      return;
    }
  }
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const now = ctx.currentTime;
    let notes = [587.33, 783.99, 987.77, 1174.66];
    let wave = "sine";
    let step = 0.14;

    if (style === "classic") {
      notes = [950, 1200, 950, 1200, 950, 1200];
      wave = "square";
      step = 0.09;
    } else if (style === "royal") {
      notes = [523.25, 659.25, 783.99, 1046.5, 783.99];
      wave = "triangle";
      step = 0.16;
    }

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + i * step);
      gain.gain.setValueAtTime(style === "classic" ? 0.35 : 0.72, now + i * step);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * step + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * step);
      osc.stop(now + i * step + 0.28);
    });
    if (navigator.vibrate) navigator.vibrate([300, 150, 300]);
  } catch (e) {}
}

function startIncomingRingtone() {
  stopIncomingRingtone();
  playRingBursts();
  ringtoneInterval = setInterval(playRingBursts, 1700);
}

function stopIncomingRingtone() {
  if (ringtoneInterval) {
    clearInterval(ringtoneInterval);
    ringtoneInterval = null;
  }
  if (customRingAudioObj) {
    customRingAudioObj.pause();
    customRingAudioObj.currentTime = 0;
  }
}

// Outgoing Dialing Ringback Tone
function startOutgoingDialTone() {
  stopOutgoingDialTone();
  const playBeep = () => {
    if (!privacyPrefs.sound) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.65);
    } catch (e) {}
  };
  playBeep();
  dialbackInterval = setInterval(playBeep, 2400);
}

function stopOutgoingDialTone() {
  if (dialbackInterval) {
    clearInterval(dialbackInterval);
    dialbackInterval = null;
  }
}

function handleCustomRingtoneUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 500 * 1024) {
    alert("لو-ڈیٹا اصول کے تحت 500KB سے چھوٹی آڈیو فائل منتخب کریں!");
    return;
  }
  const reader = new FileReader();
  reader.onload = (ev) => {
    localStorage.setItem("itms_custom_ringtone", ev.target.result);
    customRingAudioObj = new Audio(ev.target.result);
    privacyPrefs.ringtoneStyle = "custom";
    document.getElementById("pref-ringtone-style").value = "custom";
    savePrivacyPrefs();
    alert("آپ کی کسٹم رنگ ٹون محفوظ ہو گئی!");
  };
  reader.readAsDataURL(file);
}

function testRingtoneOnce() {
  playRingBursts();
}

function showInAppToast(chatId, title, bodyText) {
  toastTargetChat = chatId;
  document.getElementById("toast-avatar").innerHTML = chatId ? renderAvatarContent(chatId) : "IT";
  document.getElementById("toast-title").innerText = title;
  document.getElementById("toast-body").innerText = bodyText;
  const toast = document.getElementById("in-app-toast");
  toast.style.display = "flex";
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => {
    toast.style.display = "none";
  }, 4200);
}

function openToastChat() {
  document.getElementById("in-app-toast").style.display = "none";
  if (toastTargetChat && chatHistory[toastTargetChat]) selectChat(toastTargetChat);
}

function ensureBuiltInChats() {
  if (!chatHistory[currentUsername]) {
    chatHistory[currentUsername] = {
      name: currentUsername,
      isSelfNote: true,
      pinned: true,
      msgs: [
        {
          msgId: "note_welcome",
          type: "text",
          content: "یہ آپ کا ذاتی نوٹ پیڈ (Saved Notes) ہے۔ کسی بھی چیٹ سے اہم میسج یہاں محفوظ کریں—0 KB انٹرنیٹ خرچ۔",
          sender: "me",
          ts: Date.now(),
          status: "seen",
        },
      ],
    };
  }
  if (currentUsername !== ADMIN_USERNAME && !chatHistory[ADMIN_USERNAME]) {
    chatHistory[ADMIN_USERNAME] = {
      name: "امیر مسلم (Admin & Support)",
      isAdminSupport: true,
      pinned: true,
      msgs: [
        {
          msgId: "admin_welcome_msg",
          type: "text",
          content: "السلام علیکم! ITMS Messenger میں خوش آمدید۔ میں بانی و ایڈمن امیر مسلم ہوں۔ کوئی بھی مسئلہ ہو تو یہاں میسج کریں۔",
          sender: "them",
          senderName: ADMIN_USERNAME,
          ts: Date.now(),
        },
      ],
    };
  }
}

function launchInstantPreview() {
  isPreviewMode = true;
  currentUsername = "guest_demo";
  document.getElementById("login-screen").style.display = "none";
  document.getElementById("app-wrapper").style.display = "flex";
  document.getElementById("display-my-id").innerText = "Demo User";
  document.getElementById("my-avatar").innerHTML = "DU";

  chatHistory = {
    [ADMIN_USERNAME]: {
      name: "امیر مسلم (Admin & Support)",
      isAdminSupport: true,
      pinned: true,
      folder: "کام",
      msgs: [
        {
          msgId: "demo_1",
          type: "text",
          content: "السلام علیکم! تمام 14 نئی اپڈیٹس، رنگ ٹونز اور PWA ایپ سپورٹ فعال ہو چکی ہے۔ https://itmsmessanger.vercel.app/",
          sender: "them",
          senderName: ADMIN_USERNAME,
          ts: Date.now() - 120000,
        },
      ],
    },
  };
  ensureBuiltInChats();
  renderStoriesStrip();
  renderFolderChips();
  renderContacts();
  selectChat(ADMIN_USERNAME);
}

function applyThemeUI() {
  let effectiveTheme = currentTheme;
  if (privacyPrefs.autoTheme) {
    const hr = new Date().getHours();
    effectiveTheme = hr >= 19 || hr < 6 ? "dark" : "light";
  }
  document.body.setAttribute("data-theme", effectiveTheme);
  ["dark", "light", "emerald", "amoled"].forEach((t) => {
    const el = document.getElementById(`th-${t}`);
    if (el) el.classList.toggle("active-theme", effectiveTheme === t);
  });
  const savedAccent = localStorage.getItem("itms_custom_accent");
  const savedGrad = localStorage.getItem("itms_custom_grad");
  if (savedAccent && savedGrad) {
    document.documentElement.style.setProperty("--accent", savedAccent);
    document.documentElement.style.setProperty("--accent-grad", savedGrad);
  }
}

function setTheme(themeName) {
  currentTheme = themeName;
  localStorage.setItem("itms_theme", themeName);
  applyThemeUI();
}

function setCustomAccent(hex1, hex2) {
  const grad = `linear-gradient(135deg, ${hex1} 0%, ${hex2} 100%)`;
  document.documentElement.style.setProperty("--accent", hex1);
  document.documentElement.style.setProperty("--accent-grad", grad);
  localStorage.setItem("itms_custom_accent", hex1);
  localStorage.setItem("itms_custom_grad", grad);
}

function applyWallpaperUI() {
  const wp = localStorage.getItem("itms_wallpaper") || "";
  document.getElementById("chat-wallpaper-layer").style.backgroundImage = wp ? `url(${wp})` : "none";
}

function handleWallpaperUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      const maxW = 720;
      const scale = img.width > maxW ? maxW / img.width : 1;
      c.width = img.width * scale;
      c.height = img.height * scale;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      const dataUrl = c.toDataURL("image/jpeg", 0.55);
      localStorage.setItem("itms_wallpaper", dataUrl);
      applyWallpaperUI();
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function removeWallpaper() {
  localStorage.removeItem("itms_wallpaper");
  applyWallpaperUI();
}

async function syncUsersFromCloud() {
  try {
    const [uRes, pRes, aRes, sRes, supRes, subRes] = await Promise.all([
      fetch(`${FIREBASE_USERS_URL}?t=${Date.now()}`),
      fetch(`${FIREBASE_PROFILES_URL}?t=${Date.now()}`),
      fetch(`${FIREBASE_ANNOUNCE_URL}?t=${Date.now()}`),
      fetch(`${FIREBASE_STORIES_URL}?t=${Date.now()}`),
      fetch(`${FIREBASE_SUPPORT_URL}?t=${Date.now()}`),
      fetch(`${FIREBASE_SUBADMINS_URL}?t=${Date.now()}`),
    ]);
    const uData = await uRes.json();
    if (uData && typeof uData === "object") {
      ALLOWED_USERS = uData;
      localStorage.setItem("itms_users_cache", JSON.stringify(ALLOWED_USERS));
    }
    const pData = await pRes.json();
    if (pData && typeof pData === "object") {
      USER_PROFILES = pData;
      localStorage.setItem("itms_profiles_cache", JSON.stringify(USER_PROFILES));
    }
    const subData = await subRes.json();
    if (subData && typeof subData === "object") {
      SUB_ADMINS = subData;
      localStorage.setItem("itms_subadmins_cache", JSON.stringify(SUB_ADMINS));
    }
    if (currentUsername) {
      const canOpenAdmin = currentUsername === ADMIN_USERNAME || Boolean(SUB_ADMINS[currentUsername]);
      const adminBtn = document.getElementById("admin-open-btn");
      if (adminBtn) adminBtn.style.display = canOpenAdmin ? "inline-flex" : "none";
    }
    const supData = await supRes.json();
    if (supData && supData.waUrl) {
      SUPPORT_WA_URL = supData.waUrl;
      localStorage.setItem("itms_wa_url", SUPPORT_WA_URL);
      applyWhatsappLinksUI();
    }
    const aData = await aRes.json();
    if (aData && aData.text) {
      document.getElementById("announcement-text").innerText = "اعلان از ایڈمن: " + aData.text;
      document.getElementById("global-announcement").style.display = "flex";
    }
    const sData = await sRes.json();
    if (sData && typeof sData === "object") {
      ALL_STORIES = sData;
      localStorage.setItem("itms_stories_cache", JSON.stringify(ALL_STORIES));
      if (currentUsername) renderStoriesStrip();
    }
    if (currentUsername && !isPreviewMode) {
      updateMyAvatarUI();
      renderContacts();
      if (activeChat) updateChatHeaderStatus();
    }
  } catch (e) {}
}

// 24-Hour Status Stories With Views Count & Delete (Update #1)
function renderStoriesStrip() {
  const strip = document.getElementById("stories-strip");
  if (!strip) return;
  const now = Date.now();
  let html = `
    <div class="story-item" onclick="openStoryCreator()">
      <div class="story-ring add-ring"><div class="story-inner" style="color:var(--accent)">+</div></div>
      <span class="story-label">میرا اسٹیٹس</span>
    </div>
  `;
  Object.keys(ALL_STORIES).forEach((u) => {
    const st = ALL_STORIES[u];
    if (!st || now - st.ts > 86400000) return;
    html += `
      <div class="story-item" onclick="viewUserStory('${u}')">
        <div class="story-ring"><div class="story-inner">${renderAvatarContent(u)}</div></div>
        <span class="story-label">${escapeHtml(u)}</span>
      </div>
    `;
  });
  strip.innerHTML = html;
}

function openStoryCreator() {
  document.getElementById("story-modal-title").innerText = "نیا اسٹیٹس لگائیں (24 گھنٹے)";
  document.getElementById("story-creator-body").style.display = "block";
  document.getElementById("story-viewer-body").style.display = "none";
  document.getElementById("story-modal").style.display = "flex";
}

async function publishMyStory() {
  const txt = document.getElementById("new-story-text").value.trim();
  const file = document.getElementById("new-story-img").files[0];
  if (!txt && !file) return;

  const finishStory = async (imgData) => {
    const payload = { text: txt, img: imgData || "", ts: Date.now(), viewers: [] };
    ALL_STORIES[currentUsername] = payload;
    renderStoriesStrip();
    document.getElementById("story-modal").style.display = "none";
    document.getElementById("new-story-text").value = "";
    document.getElementById("new-story-img").value = "";
    if (!isPreviewMode) {
      await fetch(`${FIREBASE_BASE}/stories/${currentUsername}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
  };

  if (file) {
    const r = new FileReader();
    r.onload = (ev) => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement("canvas");
        const sc = im.width > 480 ? 480 / im.width : 1;
        c.width = im.width * sc;
        c.height = im.height * sc;
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        finishStory(c.toDataURL("image/jpeg", 0.55));
      };
      im.src = ev.target.result;
    };
    r.readAsDataURL(file);
  } else {
    finishStory("");
  }
}

async function viewUserStory(u) {
  const st = ALL_STORIES[u];
  if (!st) return;
  document.getElementById("story-modal-title").innerText = `${u} کا اسٹیٹس`;
  document.getElementById("story-creator-body").style.display = "none";
  document.getElementById("story-viewer-body").style.display = "block";
  const imgEl = document.getElementById("story-view-img");
  if (st.img) {
    imgEl.src = st.img;
    imgEl.style.display = "block";
  } else {
    imgEl.style.display = "none";
  }
  document.getElementById("story-view-text").innerText = st.text || "";
  document.getElementById("story-view-time").innerText = new Date(st.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  st.viewers = st.viewers || [];
  if (u !== currentUsername && !st.viewers.includes(currentUsername)) {
    st.viewers.push(currentUsername);
    if (!isPreviewMode) {
      fetch(`${FIREBASE_BASE}/stories/${u}/viewers.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(st.viewers),
      }).catch(() => {});
    }
  }
  const viewsInfo = document.getElementById("story-views-info");
  const delBtn = document.getElementById("delete-my-story-btn");
  if (u === currentUsername) {
    viewsInfo.innerText = `دیکھنے والے (${st.viewers.length}): ${st.viewers.join(", ") || "ابھی کسی نے نہیں دیکھا"}`;
    delBtn.style.display = "block";
  } else {
    viewsInfo.innerText = "";
    delBtn.style.display = "none";
  }
  document.getElementById("story-modal").style.display = "flex";
}

async function deleteMyStory() {
  delete ALL_STORIES[currentUsername];
  renderStoriesStrip();
  document.getElementById("story-modal").style.display = "none";
  if (!isPreviewMode) {
    await fetch(`${FIREBASE_BASE}/stories/${currentUsername}.json`, { method: "DELETE" });
  }
}

function renderAvatarContent(username) {
  if (chatHistory[username] && chatHistory[username].isGroup) return "GRP";
  const prof = USER_PROFILES[username];
  if (prof && prof.dp) return `<img src="${prof.dp}" alt="${escapeHtml(username)}">`;
  return escapeHtml(username.charAt(0).toUpperCase());
}

function updateMyAvatarUI() {
  const html = renderAvatarContent(currentUsername);
  document.getElementById("my-avatar").innerHTML = html;
  document.getElementById("settings-dp-preview").innerHTML = html;
  document.getElementById("settings-dp-name").innerText = currentUsername;
  const myBio = (USER_PROFILES[currentUsername] && USER_PROFILES[currentUsername].bio) || "Available";
  document.getElementById("my-bio-preview").innerText = myBio;
  document.getElementById("my-bio-input").value = myBio === "Available" ? "" : myBio;
}

async function handleDpUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 96;
      canvas.height = 96;
      canvas.getContext("2d").drawImage(img, 0, 0, 96, 96);
      const dpBase64 = canvas.toDataURL("image/jpeg", 0.55);
      USER_PROFILES[currentUsername] = { ...(USER_PROFILES[currentUsername] || {}), dp: dpBase64 };
      localStorage.setItem("itms_profiles_cache", JSON.stringify(USER_PROFILES));
      updateMyAvatarUI();
      if (!isPreviewMode) {
        await fetch(`${FIREBASE_BASE}/profiles/${currentUsername}/dp.json`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(dpBase64),
        });
      }
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

async function saveMyBio() {
  const bioVal = document.getElementById("my-bio-input").value.trim() || "Available";
  USER_PROFILES[currentUsername] = { ...(USER_PROFILES[currentUsername] || {}), bio: bioVal };
  localStorage.setItem("itms_profiles_cache", JSON.stringify(USER_PROFILES));
  updateMyAvatarUI();
  if (!isPreviewMode) {
    await fetch(`${FIREBASE_BASE}/profiles/${currentUsername}/bio.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bioVal),
    });
  }
}

async function removeMyDp() {
  if (USER_PROFILES[currentUsername]) delete USER_PROFILES[currentUsername].dp;
  localStorage.setItem("itms_profiles_cache", JSON.stringify(USER_PROFILES));
  updateMyAvatarUI();
  if (!isPreviewMode) {
    await fetch(`${FIREBASE_BASE}/profiles/${currentUsername}/dp.json`, { method: "DELETE" });
  }
}

async function sendHeartbeat() {
  if (!currentUsername || isPreviewMode || !privacyPrefs.showOnline) return;
  try {
    await fetch(`${FIREBASE_BASE}/profiles/${currentUsername}/lastSeen.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Date.now()),
    });
  } catch (e) {}
}

function isUserOnline(username) {
  const prof = USER_PROFILES[username];
  if (!prof || !prof.lastSeen) return false;
  return Date.now() - prof.lastSeen < 18000;
}

function formatLastSeen(username) {
  if (username === currentUsername) return "ذاتی نوٹ پیڈ (Offline Safe)";
  if (username === ADMIN_USERNAME) return "بانی و ایڈمن — آن لائن سپورٹ";
  if (isUserOnline(username)) return "آن لائن";
  const prof = USER_PROFILES[username];
  if (!prof || !prof.lastSeen) return prof && prof.bio ? prof.bio : "";
  return "آخری بار: " + new Date(prof.lastSeen).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}window.addEventListener("DOMContentLoaded", async () => {
  applyThemeUI();
  applyWhatsappLinksUI();
  document.documentElement.style.setProperty("--msg-font-size", privacyPrefs.fontSize || "14.5px");
  applyLangUI();
  renderQuickDrawers();
  await syncUsersFromCloud();

  let savedUser = (localStorage.getItem("itms_logged_user") || "").toLowerCase().trim();
  let savedPass = localStorage.getItem("itms_logged_pass") || "";
  if (savedUser && ALLOWED_USERS[savedUser] && ALLOWED_USERS[savedUser] === savedPass) {
    document.getElementById("my-username").value = savedUser;
    document.getElementById("my-password").value = savedPass;
    if (privacyPrefs.pin && privacyPrefs.pin.length === 4) {
      document.getElementById("login-screen").style.display = "none";
      document.getElementById("pin-lock-screen").style.display = "flex";
    } else {
      await startApp(true);
    }
  }
});

async function verifyAppPin() {
  const entered = document.getElementById("unlock-pin-input").value.trim();
  if (entered === privacyPrefs.pin) {
    document.getElementById("pin-lock-screen").style.display = "none";
    await startApp(true);
  } else {
    document.getElementById("pin-error").innerText = "غلط PIN! دوبارہ کوشش کریں۔";
  }
}

async function startApp(isAuto = false) {
  const t = texts[lang];
  let user = document.getElementById("my-username").value.trim().toLowerCase();
  const pass = document.getElementById("my-password").value.trim();
  const statusEl = document.getElementById("login-status");
  const btn = document.getElementById("txt-login-btn");

  if (!user || !pass) return;
  if (!isAuto) {
    btn.disabled = true;
    statusEl.style.color = "var(--accent)";
    statusEl.innerText = t.checking;
    await syncUsersFromCloud();
    btn.disabled = false;
  }

  if (!ALLOWED_USERS[user] || ALLOWED_USERS[user] !== pass) {
    statusEl.style.color = "var(--danger)";
    statusEl.innerText = t.wrongAuth;
    document.getElementById("login-screen").style.display = "flex";
    return;
  }

  isPreviewMode = false;
  localStorage.setItem("itms_logged_user", user);
  localStorage.setItem("itms_logged_pass", pass);

  currentUsername = user;
  document.getElementById("login-screen").style.display = "none";
  document.getElementById("app-wrapper").style.display = "flex";
  document.getElementById("display-my-id").innerText = currentUsername;

  const canOpenAdmin = currentUsername === ADMIN_USERNAME || Boolean(SUB_ADMINS[currentUsername]);
  if (canOpenAdmin) document.getElementById("admin-open-btn").style.display = "inline-flex";

  const savedChats = localStorage.getItem(`itms_chats_${currentUsername}`);
  if (savedChats) {
    chatHistory = JSON.parse(savedChats);
    Object.values(chatHistory).forEach((c) => c.msgs.forEach((m) => m.msgId && processedIds.add(m.msgId)));
  }
  ensureBuiltInChats();
  saveChatsLocally();

  updateMyAvatarUI();
  applyWallpaperUI();
  renderStoriesStrip();
  renderFolderChips();
  renderContacts();
  sendHeartbeat();

  setInterval(checkIncomingMessages, 3000);
  setInterval(sendHeartbeat, 10000);
  setInterval(syncUsersFromCloud, 15000);
  setInterval(cleanExpiredDisappearingMessages, 25000);
}

function logout() {
  localStorage.removeItem("itms_logged_user");
  localStorage.removeItem("itms_logged_pass");
  location.reload();
}

function saveChatsLocally() {
  if (isPreviewMode) return;
  const maxMsgs = privacyPrefs.dataSaver ? 60 : 110;
  Object.keys(chatHistory).forEach((k) => {
    if (chatHistory[k].msgs.length > maxMsgs) chatHistory[k].msgs = chatHistory[k].msgs.slice(-maxMsgs);
  });
  localStorage.setItem(`itms_chats_${currentUsername}`, JSON.stringify(chatHistory));
}

function addBytesMetric(strOrLen) {
  const bytes = typeof strOrLen === "number" ? strOrLen : new Blob([strOrLen]).size;
  bytesUsedSession += bytes;
  localStorage.setItem("itms_bytes_today", String(bytesUsedSession));
}

function cleanExpiredDisappearingMessages() {
  const ttl = Number(privacyPrefs.disappearMs || 0);
  if (!ttl) return;
  const now = Date.now();
  let changed = false;
  Object.keys(chatHistory).forEach((k) => {
    const before = chatHistory[k].msgs.length;
    chatHistory[k].msgs = chatHistory[k].msgs.filter((m) => !m.ts || now - m.ts < ttl);
    if (chatHistory[k].msgs.length !== before) changed = true;
  });
  if (changed) {
    saveChatsLocally();
    if (activeChat) renderMessages();
    renderContacts();
  }
}

// Custom Chat Folders (Update #6)
function renderFolderChips() {
  const bar = document.getElementById("custom-folders-bar");
  if (!bar) return;
  const folders = new Set(["ذاتی", "کام", "فیملی"]);
  Object.values(chatHistory).forEach((c) => {
    if (c.folder) folders.add(c.folder);
  });
  let html = `<button class="glass-pill-btn" style="padding:3px 9px;font-size:11px;${!activeFolderFilter ? "border-color:var(--accent);color:var(--accent)" : ""}" onclick="setFolderFilter('')">سب فولڈرز</button>`;
  folders.forEach((f) => {
    const active = activeFolderFilter === f;
    html += `<button class="glass-pill-btn" style="padding:3px 9px;font-size:11px;${active ? "border-color:var(--accent);color:var(--accent)" : ""}" onclick="setFolderFilter('${escapeHtml(f)}')">${escapeHtml(f)}</button>`;
  });
  bar.innerHTML = html;
}

function setFolderFilter(f) {
  activeFolderFilter = activeFolderFilter === f ? "" : f;
  renderFolderChips();
  renderContacts();
}

function assignChatFolder() {
  if (!activeChat) return;
  const f = prompt("اس چیٹ کے لیے فولڈر کا نام لکھیں (مثلاً: ذاتی، کام، فیملی — یا خالی چھوڑیں):", chatHistory[activeChat].folder || "");
  if (f === null) return;
  chatHistory[activeChat].folder = f.trim();
  saveChatsLocally();
  renderFolderChips();
  renderContacts();
}

// Mark Unread & Archive Chat (Update #2)
function toggleMarkUnreadCurrentChat() {
  if (!activeChat) return;
  chatHistory[activeChat].unread = (chatHistory[activeChat].unread || 0) > 0 ? 0 : 1;
  saveChatsLocally();
  closeChatMobile();
}

function toggleArchiveCurrentChat() {
  if (!activeChat) return;
  chatHistory[activeChat].archived = !chatHistory[activeChat].archived;
  saveChatsLocally();
  closeChatMobile();
}

function setChatFilter(f) {
  chatFilter = f;
  ["all", "groups", "unread", "pinned", "archived"].forEach((id) => {
    const el = document.getElementById(`tab-${id}`);
    if (el) el.classList.toggle("active-tab", id === f);
  });
  renderContacts();
}

function renderContacts() {
  const list = document.getElementById("contact-list");
  const searchVal = (document.getElementById("target-username").value || "").trim().toLowerCase();
  list.innerHTML = "";

  const totalUnread = Object.values(chatHistory).reduce((acc, c) => acc + (!c.archived ? c.unread || 0 : 0), 0);
  const unreadTabEl = document.getElementById("tab-unread");
  if (unreadTabEl) {
    const baseLabel = lang === "ur" ? "نئے" : "Unread";
    unreadTabEl.innerText = totalUnread > 0 ? `${baseLabel} (${totalUnread})` : baseLabel;
  }

  let keys = Object.keys(chatHistory);
  if (chatFilter === "archived") {
    keys = keys.filter((k) => Boolean(chatHistory[k].archived));
  } else {
    keys = keys.filter((k) => !chatHistory[k].archived);
    if (chatFilter === "groups") keys = keys.filter((k) => chatHistory[k].isGroup);
    if (chatFilter === "unread") keys = keys.filter((k) => (chatHistory[k].unread || 0) > 0);
    if (chatFilter === "pinned") keys = keys.filter((k) => chatHistory[k].pinned);
  }
  if (activeFolderFilter) {
    keys = keys.filter((k) => chatHistory[k].folder === activeFolderFilter);
  }
  if (searchVal) keys = keys.filter((k) => (chatHistory[k].name || k).toLowerCase().includes(searchVal));

  keys.sort((a, b) => {
    if (chatHistory[a].isSelfNote) return -1;
    if (chatHistory[b].isSelfNote) return 1;
    if (chatHistory[a].isAdminSupport) return -1;
    if (chatHistory[b].isAdminSupport) return 1;
    const pinA = chatHistory[a].pinned ? 1 : 0;
    const pinB = chatHistory[b].pinned ? 1 : 0;
    if (pinA !== pinB) return pinB - pinA;
    const lastA = chatHistory[a].msgs.slice(-1)[0]?.ts || 0;
    const lastB = chatHistory[b].msgs.slice(-1)[0]?.ts || 0;
    return lastB - lastA;
  });

  keys.forEach((user) => {
    const chat = chatHistory[user];
    const lastMsg = chat.msgs[chat.msgs.length - 1];
    const draftTxt = draftsMap[user];
    let preview = "نئی چیٹ";
    if (draftTxt) preview = `ڈرافٹ: ${draftTxt}`;
    else if (lastMsg) {
      if (lastMsg.deleted) preview = "میسج ڈیلیٹ کر دیا گیا";
      else if (lastMsg.type === "text") preview = lastMsg.content;
      else if (lastMsg.type === "poll") preview = "ووٹنگ پول";
      else if (lastMsg.type === "view_once") preview = "View Once تصویر";
      else if (lastMsg.type === "voice") preview = lastMsg.viewOnceVoice ? "View Once وائس" : "وائس میسج";
      else preview = `${lastMsg.fileName || "فائل"}`;
    }
    const timeStr = lastMsg && lastMsg.ts ? new Date(lastMsg.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
    const onlineBadge = !chat.isGroup && !chat.isSelfNote && (isUserOnline(user) || chat.isAdminSupport) ? `<span class="online-dot"></span>` : "";
    const unreadBadge = chat.unread ? `<span class="unread-pill">${chat.unread}</span>` : "";
    const folderTag = chat.folder ? ` [${escapeHtml(chat.folder)}]` : "";

    const div = document.createElement("div");
    div.className = `contact-item ${activeChat === user ? "active" : ""}`;
    div.innerHTML = `
      <div class="contact-meta">
        <div class="avatar-wrapper">
          <div class="avatar-circle">${renderAvatarContent(user)}</div>
          ${onlineBadge}
        </div>
        <div style="min-width:0; flex:1;">
          <strong style="display:block; font-size:14px;">${escapeHtml(chat.name || user)}${folderTag}</strong>
          <div class="contact-last-msg gulzar-bidi" style="${draftTxt ? "color:var(--warning)" : ""}">${escapeHtml(preview)}</div>
        </div>
      </div>
      <div style="display:flex; flex-direction:column; align-items:flex-end; gap:4px;">
        <span style="font-size:10.5px; color:var(--text-secondary);">${timeStr}</span>
        ${unreadBadge}
      </div>
    `;
    div.onclick = () => selectChat(user);
    list.appendChild(div);
  });

  if (searchVal && !chatHistory[searchVal] && ALLOWED_USERS[searchVal]) {
    const addDiv = document.createElement("div");
    addDiv.className = "contact-item";
    addDiv.style.border = "1px dashed var(--accent)";
    addDiv.innerHTML = `<span>+ <strong>${escapeHtml(searchVal)}</strong> سے چیٹ شروع کریں</span>`;
    addDiv.onclick = () => connectToUser();
    list.appendChild(addDiv);
  }
}

async function connectToUser() {
  const t = texts[lang];
  let target = document.getElementById("target-username").value.trim().toLowerCase();
  if (!target) return;
  if (!ALLOWED_USERS[target]) await syncUsersFromCloud();
  if (!ALLOWED_USERS[target]) {
    alert(t.unavailable);
    return;
  }
  if (!chatHistory[target]) {
    chatHistory[target] = { name: target, msgs: [] };
    saveChatsLocally();
  }
  document.getElementById("target-username").value = "";
  selectChat(target);
}

function selectChat(user) {
  if (chatHistory[user] && chatHistory[user].lockedPin) {
    const entered = prompt("اس چیٹ کو کھولنے کے لیے 4 ہندسوں کا PIN درج کریں:");
    if (entered !== chatHistory[user].lockedPin) {
      alert("غلط PIN!");
      return;
    }
  }

  if (activeChat) {
    const curDraft = document.getElementById("msg-input").value;
    if (curDraft) draftsMap[activeChat] = curDraft;
    else delete draftsMap[activeChat];
    localStorage.setItem("itms_drafts", JSON.stringify(draftsMap));
  }

  activeChat = user;
  document.getElementById("msg-input").value = draftsMap[user] || "";
  onMessageInputChange();
  cancelReplyMode();
  closeAllPopups();
  document.getElementById("empty-chat-watermark").style.display = "none";

  const chat = chatHistory[user];
  if (chat.unread && privacyPrefs.readReceipts && !ghostReadMode && !chat.isGroup && !chat.isSelfNote && !isPreviewMode) {
    sendReadReceiptSignal(user);
  }
  chat.unread = 0;
  saveChatsLocally();

  document.getElementById("chat-with").innerText = chat.name || user;
  const chatAv = document.getElementById("chat-avatar");
  chatAv.style.display = "flex";
  chatAv.innerHTML = renderAvatarContent(user);

  const isGroup = Boolean(chat.isGroup);
  const isSelf = Boolean(chat.isSelfNote);
  document.getElementById("hdr-audio-call-btn").style.display = isGroup || isSelf ? "none" : "inline-flex";
  document.getElementById("hdr-video-call-btn").style.display = isGroup || isSelf ? "none" : "inline-flex";
  document.getElementById("menu-group-info-btn").style.display = isGroup ? "block" : "none";
  document.getElementById("admin-support-bar").style.display = chat.isAdminSupport ? "flex" : "none";

  updateChatHeaderStatus();
  updatePinnedBannerUI();
  document.getElementById("call-btns").style.display = "flex";
  document.getElementById("main-container").classList.add("chat-open");
  renderContacts();
  renderMessages();
}

function updateChatHeaderStatus(customText = null) {
  if (!activeChat) return;
  const sub = document.getElementById("chat-subtitle");
  if (customText) {
    sub.innerText = customText;
    sub.style.color = "var(--accent)";
    return;
  }
  const chat = chatHistory[activeChat];
  if (chat && chat.isGroup) {
    sub.innerText = `${chat.members.length} ممبران: ${chat.members.join(", ")}`;
    sub.style.color = "var(--text-secondary)";
    return;
  }
  const st = formatLastSeen(activeChat);
  sub.innerText = st;
  sub.style.color = st.includes("آن لائن") ? "var(--success)" : "var(--text-secondary)";
}

function closeChatMobile() {
  activeChat = "";
  document.getElementById("main-container").classList.remove("chat-open");
  renderContacts();
}

function closeAllPopups() {
  ["header-more-menu", "attach-plus-menu", "reaction-picker"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = "none";
  });
}

function toggleHeaderMoreMenu(e) {
  e.stopPropagation();
  const menu = document.getElementById("header-more-menu");
  const isOpen = menu.style.display === "flex";
  closeAllPopups();
  menu.style.display = isOpen ? "none" : "flex";
}

function toggleAttachPlusMenu(e) {
  e.stopPropagation();
  const menu = document.getElementById("attach-plus-menu");
  const isOpen = menu.style.display === "flex";
  closeAllPopups();
  menu.style.display = isOpen ? "none" : "flex";
}

function onMessageInputChange() {
  const val = document.getElementById("msg-input").value.trim();
  const calcBar = document.getElementById("calc-preview-bar");
  if (val.startsWith("=") && val.length > 1) {
    const expr = val.slice(1).replace(/[^0-9+\-*/().% ]/g, "");
    try {
      const res = Function(`"use strict"; return (${expr})`)();
      if (typeof res === "number" && !isNaN(res)) {
        calcPendingResult = `${expr} = ${res}`;
        document.getElementById("calc-result-text").innerText = `حساب: ${calcPendingResult}`;
        calcBar.style.display = "flex";
        return;
      }
    } catch (e) {}
  }
  calcBar.style.display = "none";
  sendTypingSignal();
}

function insertCalcResult() {
  if (!calcPendingResult) return;
  document.getElementById("msg-input").value = calcPendingResult;
  document.getElementById("calc-preview-bar").style.display = "none";
}

async function sendTypingSignal() {
  if (!activeChat || isPreviewMode || chatHistory[activeChat]?.isGroup || chatHistory[activeChat]?.isSelfNote) return;
  if (Date.now() - lastTypingSent < 3000) return;
  lastTypingSent = Date.now();
  try {
    await fetch(`${FIREBASE_BASE}/inbox/${activeChat}.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "typing", from: currentUsername, ts: Date.now() }),
    });
  } catch (e) {}
}

async function sendReadReceiptSignal(toUser) {
  if (ghostReadMode) return;
  try {
    await fetch(`${FIREBASE_BASE}/inbox/${toUser}.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "read_receipt", from: currentUsername, ts: Date.now() }),
    });
  } catch (e) {}
}

function handleInputKey(e) {
  if (e.key === "Enter" && privacyPrefs.enterSend) {
    e.preventDefault();
    sendText();
  }
}

function renderQuickDrawers() {
  document.getElementById("quick-replies-drawer").innerHTML = QUICK_TEMPLATES.map(
    (txt) => `<button class="glass-pill-btn gulzar-bidi" style="white-space:nowrap;" onclick="useQuickTemplate('${txt}')">${txt}</button>`
  ).join("");
  document.getElementById("emoji-drawer").innerHTML = QUICK_EMOJIS.map(
    (em) => `<button class="glass-pill-btn" style="font-size:17px;padding:4px 8px;" onclick="insertEmoji('${em}')">${em}</button>`
  ).join("");
}

function toggleQuickReplies() {
  const el = document.getElementById("quick-replies-drawer");
  el.style.display = el.style.display === "flex" ? "none" : "flex";
}

function useQuickTemplate(txt) {
  document.getElementById("msg-input").value = txt;
  document.getElementById("quick-replies-drawer").style.display = "none";
  sendText();
}

function toggleEmojiDrawer() {
  const el = document.getElementById("emoji-drawer");
  el.style.display = el.style.display === "flex" ? "none" : "flex";
}

function insertEmoji(em) {
  const inp = document.getElementById("msg-input");
  inp.value += em;
  inp.focus();
}

async function dispatchPayloadToActiveChat(payload) {
  const chat = chatHistory[activeChat];
  if (!chat || chat.isSelfNote || isPreviewMode) return;
  if (chat.isGroup) {
    const groupPayload = { ...payload, groupId: activeChat, groupName: chat.name, groupMembers: chat.members };
    await Promise.all(
      chat.members
        .filter((m) => m !== currentUsername)
        .map((member) =>
          fetch(`${FIREBASE_BASE}/inbox/${member}.json`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(groupPayload),
          })
        )
    );
  } else {
    await fetch(`${FIREBASE_BASE}/inbox/${activeChat}.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  }
}

async function sendText() {
  const input = document.getElementById("msg-input");
  const text = input.value.trim();
  if (!text || !activeChat) return;

  const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const payload = { msgId, type: "text", content: text, from: currentUsername, ts: Date.now() };
  if (activeReplyQuote) payload.replyTo = activeReplyQuote;

  input.value = "";
  document.getElementById("calc-preview-bar").style.display = "none";
  delete draftsMap[activeChat];
  localStorage.setItem("itms_drafts", JSON.stringify(draftsMap));
  cancelReplyMode();

  appendMessage(activeChat, { ...payload, sender: "me", status: "sent" });
  addBytesMetric(JSON.stringify(payload));
  await dispatchPayloadToActiveChat(payload);
}

// View-Once Voice Note Support (Update #5)
function cycleVoiceChangerMode() {
  const order = ["normal", "girl", "kid"];
  const labels = { normal: "نارمل", girl: "لڑکی", kid: "بچہ" };
  const idx = order.indexOf(voiceChangerMode);
  voiceChangerMode = order[(idx + 1) % order.length];
  const btn = document.getElementById("voice-mode-btn");
  document.getElementById("voice-mode-label").innerText = labels[voiceChangerMode];
  btn.classList.toggle("fx-active", voiceChangerMode !== "normal");
}

function audioBufferToWavBlob(buffer) {
  const channelData = buffer.getChannelData(0);
  const length = channelData.length * 2 + 44;
  const arrayBuffer = new ArrayBuffer(length);
  const view = new DataView(arrayBuffer);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, length - 8, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, channelData.length * 2, true);
  let offset = 44;
  for (let i = 0; i < channelData.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, channelData[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([arrayBuffer], { type: "audio/wav" });
}

async function applyVoiceChangerToBlob(rawBlob, mode) {
  if (mode === "normal") return rawBlob;
  try {
    const arrayBuf = await rawBlob.arrayBuffer();
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const decoded = await audioCtx.decodeAudioData(arrayBuf);
    const pitchRate = mode === "girl" ? 1.32 : 1.56;
    const outFrames = Math.max(1, Math.ceil((decoded.duration / pitchRate) * 11025));
    const offlineCtx = new OfflineAudioContext(1, outFrames, 11025);
    const source = offlineCtx.createBufferSource();
    source.buffer = decoded;
    source.playbackRate.value = pitchRate;
    const filter = offlineCtx.createBiquadFilter();
    filter.type = "highshelf";
    filter.frequency.value = 1100;
    filter.gain.value = mode === "girl" ? 7 : 10;
    source.connect(filter);
    filter.connect(offlineCtx.destination);
    source.start(0);
    return audioBufferToWavBlob(await offlineCtx.startRendering());
  } catch (e) {
    return rawBlob;
  }
}

async function toggleRecord() {
  if (!activeChat) return;
  const btn = document.getElementById("mic-btn");
  const liveBar = document.getElementById("live-recording-bar");

  if (!mediaRecorder || mediaRecorder.state === "inactive") {
    try {
      audioStream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, sampleRate: 12000, echoCancellation: true } });
      mediaRecorder = new MediaRecorder(audioStream);
      audioChunks = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) audioChunks.push(e.data);
      };
      mediaRecorder.onstop = async () => {
        clearInterval(recTimerInterval);
        liveBar.style.display = "none";
        if (audioStream) audioStream.getTracks().forEach((t) => t.stop());
        const isViewOnceVoice = Boolean(document.getElementById("voice-view-once-chk")?.checked);
        if (document.getElementById("voice-view-once-chk")) document.getElementById("voice-view-once-chk").checked = false;

        const rawBlob = new Blob(audioChunks, { type: mediaRecorder.mimeType || "audio/webm" });
        const processedBlob = await applyVoiceChangerToBlob(rawBlob, voiceChangerMode);
        const reader = new FileReader();
        reader.onload = async (ev) => {
          const dataUrl = ev.target.result;
          const modeLabel = voiceChangerMode === "girl" ? "لڑکی وائس" : voiceChangerMode === "kid" ? "بچہ وائس" : "";
          if (privacyPrefs.voicePreview && !isViewOnceVoice) {
            pendingVoiceData = { dataUrl, modeLabel, isViewOnceVoice };
            document.getElementById("voice-preview-audio").src = dataUrl;
            document.getElementById("voice-preview-bar").style.display = "flex";
          } else {
            await finalizeSendVoice(dataUrl, modeLabel, isViewOnceVoice);
          }
        };
        reader.readAsDataURL(processedBlob);
      };
      mediaRecorder.start();
      recSeconds = 0;
      document.getElementById("rec-timer-text").innerText = "00:00";
      liveBar.style.display = "flex";
      recTimerInterval = setInterval(() => {
        recSeconds++;
        document.getElementById("rec-timer-text").innerText = `${String(Math.floor(recSeconds / 60)).padStart(2, "0")}:${String(recSeconds % 60).padStart(2, "0")}`;
      }, 1000);
      btn.classList.add("recording");
    } catch (err) {
      alert("مائیکروفون کی اجازت درکار ہے!");
    }
  } else {
    mediaRecorder.stop();
    btn.classList.remove("recording");
  }
}

function discardVoicePreview() {
  pendingVoiceData = null;
  document.getElementById("voice-preview-bar").style.display = "none";
}

async function confirmSendVoicePreview() {
  if (!pendingVoiceData) return;
  const { dataUrl, modeLabel, isViewOnceVoice } = pendingVoiceData;
  discardVoicePreview();
  await finalizeSendVoice(dataUrl, modeLabel, isViewOnceVoice);
}

async function finalizeSendVoice(dataUrl, modeLabel, isViewOnceVoice = false) {
  const msgId = `voc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const payload = {
    msgId,
    type: "voice",
    content: dataUrl,
    voiceTag: modeLabel,
    viewOnceVoice: isViewOnceVoice,
    opened: false,
    from: currentUsername,
    ts: Date.now(),
  };
  appendMessage(activeChat, { ...payload, sender: "me", status: "sent" });
  addBytesMetric(dataUrl.length);
  await dispatchPayloadToActiveChat(payload);
}

function playViewOnceVoice(idx) {
  const msg = chatHistory[activeChat]?.msgs[idx];
  if (!msg || msg.opened) return;
  const audio = new Audio(msg.content);
  audio.play();
  audio.onended = () => {
    msg.opened = true;
    msg.content = "";
    saveChatsLocally();
    renderMessages();
  };
}

// Save to Notes & Reminder Alarm (Updates #8 & #10)
function saveSelectedToNotepad() {
  closeAllPopups();
  const msg = chatHistory[activeChat]?.msgs[selectedMsgIndex];
  if (!msg) return;
  ensureBuiltInChats();
  const copyObj = { ...msg, msgId: `note_${Date.now()}`, sender: "me", ts: Date.now(), status: "seen" };
  chatHistory[currentUsername].msgs.push(copyObj);
  saveChatsLocally();
  showInAppToast(currentUsername, "نوٹ پیڈ میں محفوظ!", "میسج آپ کے ذاتی نوٹ پیڈ میں شامل کر دیا گیا ہے۔");
}

function setReminderForSelectedMessage() {
  closeAllPopups();
  const msg = chatHistory[activeChat]?.msgs[selectedMsgIndex];
  if (!msg) return;
  const mins = Number(prompt("کتنے منٹ بعد یاد دلانا ہے؟ (مثلاً: 1 یا 5):", "1"));
  if (!mins || mins <= 0) return;
  const targetChat = activeChat;
  const preview = msg.type === "text" ? msg.content : msg.fileName || "میسج ریمائنڈر";
  alert(`ریمائنڈر سیٹ ہو گیا! ${mins} منٹ بعد گھنٹی بجے گی۔`);
  setTimeout(() => {
    playHighVolumeMsgTone();
    triggerHaptic();
    showInAppToast(targetChat, "ریمائنڈر الارم!", preview);
  }, mins * 60000);
}

// Media & Links Vault (Update #9)
function openMediaVaultModal() {
  const chat = chatHistory[activeChat];
  if (!chat) return;
  const imgGrid = document.getElementById("media-vault-images");
  const linksBox = document.getElementById("media-vault-links");
  imgGrid.innerHTML = "";
  linksBox.innerHTML = "";
  let imgCount = 0;
  let linkCount = 0;

  chat.msgs.forEach((m) => {
    if (m.deleted) return;
    if (m.type === "file" && m.content && m.content.startsWith("data:image")) {
      imgCount++;
      imgGrid.innerHTML += `<img src="${m.content}" onclick="openImageZoom('${m.content}')" />`;
    } else if (m.type === "text" && /https?:\/\//.test(m.content)) {
      linkCount++;
      linksBox.innerHTML += `<div class="link-preview-card">${linkifyAndFormat(m.content)}</div>`;
    }
  });
  if (!imgCount) imgGrid.innerHTML = `<p style="grid-column:1/-1;color:var(--text-secondary);font-size:12px">کوئی تصویر موجود نہیں</p>`;
  if (!linkCount) linksBox.innerHTML = `<p style="color:var(--text-secondary);font-size:12px">کوئی لنک موجود نہیں</p>`;
  document.getElementById("media-vault-modal").style.display = "flex";
}

// Full JSON Backup Export & Restore (Update #14)
function exportFullBackupJson() {
  const backupData = {
    app: "ITMS_Messenger",
    version: 4,
    exportedAt: new Date().toISOString(),
    username: currentUsername,
    chats: chatHistory,
    privacy: privacyPrefs,
    theme: currentTheme,
  };
  const blob = new Blob([JSON.stringify(backupData)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `ITMS_Full_Backup_${currentUsername}.json`;
  a.click();
}

function importFullBackupJson(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const parsed = JSON.parse(ev.target.result);
      if (parsed.chats) {
        chatHistory = parsed.chats;
        saveChatsLocally();
        renderFolderChips();
        renderContacts();
        if (activeChat) renderMessages();
        alert("مکمل بیک اپ کامیابی سے بحال (Restore) ہو گیا!");
      }
    } catch (err) {
      alert("غلط بیک اپ فائل!");
    }
  };
  reader.readAsText(file);
}

// Link Preview Card & One-Tap Copy Button (Update #3)
function linkifyAndFormat(text) {
  let safe = escapeHtml(text);
  const urlMatch = text.match(/(https?:\/\/[^\s<]+)/);
  safe = safe.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  safe = safe.replace(/\*([^*]+)\*/g, "<strong>$1</strong>");
  if (urlMatch) {
    const cleanUrl = escapeHtml(urlMatch[1]);
    const isYt = /youtube\.com|youtu\.be/i.test(cleanUrl);
    safe += `<div class="link-preview-card"><strong>${isYt ? "▶ YouTube ویڈیو لنک" : "🌐 ویب لنک پریویو"}</strong><span style="opacity:0.85;word-break:break-all">${cleanUrl}</span></div>`;
  }
  return safe;
}

function quickCopyTextDirect(e, idx) {
  e.stopPropagation();
  const msg = chatHistory[activeChat]?.msgs[idx];
  if (msg && msg.type === "text") {
    navigator.clipboard.writeText(msg.content);
    showInAppToast("", "کاپی ہو گیا!", msg.content.slice(0, 60));
  }
}

function appendMessage(chatId, msgObj) {
  if (!chatHistory[chatId]) chatHistory[chatId] = { name: chatId, msgs: [] };
  if (msgObj.msgId && chatHistory[chatId].msgs.some((m) => m.msgId === msgObj.msgId)) return;

  chatHistory[chatId].msgs.push(msgObj);
  if (activeChat !== chatId && msgObj.sender === "them") {
    chatHistory[chatId].unread = (chatHistory[chatId].unread || 0) + 1;
  }
  saveChatsLocally();
  if (activeChat === chatId) renderMessages();
  renderContacts();
}

function renderMessages() {
  const box = document.getElementById("messages");
  box.innerHTML = "";
  if (!activeChat || !chatHistory[activeChat]) return;

  const q = (document.getElementById("in-chat-search-input")?.value || "").trim().toLowerCase();
  const isGroup = Boolean(chatHistory[activeChat].isGroup);
  let lastDateLabel = "";

  chatHistory[activeChat].msgs.forEach((m, idx) => {
    if (q && m.type === "text" && !m.content.toLowerCase().includes(q)) return;

    const msgDate = new Date(m.ts || Date.now()).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
    if (msgDate !== lastDateLabel) {
      lastDateLabel = msgDate;
      const dDiv = document.createElement("div");
      dDiv.className = "date-divider";
      dDiv.innerText = msgDate;
      box.appendChild(dDiv);
    }

    const div = document.createElement("div");
    div.className = `msg ${m.sender === "me" ? "sent" : "received"} ${m.deleted ? "deleted-msg" : ""}`;
    if (m.msgId) div.setAttribute("data-msgid", m.msgId);

    // Swipe-to-Reply Gesture (Update #11)
    div.ontouchstart = (e) => {
      touchStartX = e.changedTouches[0].screenX;
    };
    div.ontouchend = (e) => {
      const diff = e.changedTouches[0].screenX - touchStartX;
      if (Math.abs(diff) > 55 && !m.deleted) {
        selectedMsgIndex = idx;
        triggerReplyMessage();
      }
    };

    div.onclick = (e) => {
      if (e.target.tagName === "A" || e.target.tagName === "AUDIO" || e.target.tagName === "BUTTON") return;
      const now = Date.now();
      if (lastClickMsgIdx === idx && now - lastClickTime < 340) {
        selectedMsgIndex = idx;
        applyReaction("❤️");
        lastClickMsgIdx = -1;
        return;
      }
      lastClickTime = now;
      lastClickMsgIdx = idx;
      openMessageMenu(e, idx);
    };

    let contentHtml = "";
    if (isGroup && m.sender === "them" && m.senderName) contentHtml += `<span class="group-sender-tag">${escapeHtml(m.senderName)}</span>`;
    if (m.forwarded && !m.deleted) contentHtml += `<span style="font-size:10px;opacity:0.8;display:block;">فارورڈ شدہ</span>`;
    if (m.replyTo && !m.deleted) contentHtml += `<div class="reply-quote-box gulzar-bidi">${escapeHtml(m.replyTo)}</div>`;

    if (m.deleted) {
      contentHtml += `<span class="msg-body gulzar-bidi">${escapeHtml(m.content)}</span>`;
    } else if (m.type === "text") {
      contentHtml += `<span class="msg-body gulzar-bidi">${linkifyAndFormat(m.content)}</span>`;
    } else if (m.type === "poll" && m.poll) {
      const totalVotes = m.poll.options.reduce((sum, o) => sum + (o.votes ? o.votes.length : 0), 0);
      contentHtml += `<div class="poll-card"><div class="poll-title gulzar-bidi">${escapeHtml(m.poll.question)}</div>`;
      m.poll.options.forEach((opt, oIdx) => {
        const vCount = opt.votes ? opt.votes.length : 0;
        const pct = totalVotes ? Math.round((vCount / totalVotes) * 100) : 0;
        const myVote = opt.votes && opt.votes.includes(currentUsername);
        contentHtml += `<button class="poll-opt-btn ${myVote ? "voted" : ""}" onclick="event.stopPropagation(); voteOnPoll(${idx}, ${oIdx})"><span class="gulzar-bidi">${escapeHtml(opt.label)}</span><span>${vCount} (${pct}%)</span></button>`;
      });
      contentHtml += `</div>`;
    } else if (m.type === "view_once") {
      if (m.sender === "me") contentHtml += `<div class="view-once-pill">View Once تصویر بھیج دی گئی</div>`;
      else if (m.opened) contentHtml += `<div class="view-once-pill opened">کھولی جا چکی ہے</div>`;
      else contentHtml += `<div class="view-once-pill" onclick="event.stopPropagation(); openViewOncePhoto(${idx})">View Once تصویر کھولیں</div>`;
    } else if (m.type === "voice") {
      if (m.viewOnceVoice) {
        if (m.sender === "me") contentHtml += `<div class="view-once-pill">1-بار وائس نوٹ بھیج دیا گیا</div>`;
        else if (m.opened) contentHtml += `<div class="view-once-pill opened">وائس نوٹ سنا جا چکا ہے</div>`;
        else contentHtml += `<div class="view-once-pill" onclick="event.stopPropagation(); playViewOnceVoice(${idx})">▶ 1-بار وائس نوٹ سنیں</div>`;
      } else {
        const tag = m.voiceTag ? `<span style="font-size:10.5px;color:#fde047;display:block;font-weight:700;">${escapeHtml(m.voiceTag)}</span>` : "";
        contentHtml += `${tag}<div class="voice-player-box"><audio controls src="${m.content}" style="max-width:195px;height:32px;"></audio><button class="voice-speed-btn" onclick="event.stopPropagation(); toggleVoiceSpeed(this)">1x</button></div>`;
      }
    } else if (m.type === "file") {
      if (m.content && m.content.startsWith("data:image")) {
        if (privacyPrefs.dataSaver && m.sender === "them" && !m.mediaLoaded) {
          contentHtml += `<div class="lazy-media-placeholder" onclick="event.stopPropagation(); loadLazyImage(${idx})">تصویر لوڈ کریں (${escapeHtml(m.fileName)})</div>`;
        } else {
          contentHtml += `<img src="${m.content}" onclick="event.stopPropagation(); openImageZoom('${m.content}')" style="max-width:210px;border-radius:14px;display:block;margin-bottom:4px;cursor:zoom-in;"><a href="${m.content}" download="${escapeHtml(m.fileName)}">محفوظ کریں</a>`;
        }
      } else {
        contentHtml += `<a href="${m.content}" download="${escapeHtml(m.fileName)}">${escapeHtml(m.fileName)}</a>`;
      }
    }

    const timeStr = m.ts ? new Date(m.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
    const copyBtn = m.type === "text" && !m.deleted ? `<button class="mini-msg-tool-btn" onclick="quickCopyTextDirect(event, ${idx})" title="کاپی">Copy</button>` : "";
    const editedTag = m.edited && !m.deleted ? `<span class="msg-meta-tag">ایڈٹ</span>` : "";
    const starTag = m.starred && !m.deleted ? `<span class="msg-meta-tag" style="color:var(--warning)">★</span>` : "";
    let ticksHtml = "";
    if (m.sender === "me" && !m.deleted) {
      const isSeen = m.status === "seen";
      ticksHtml = `<span class="msg-ticks ${isSeen ? "seen" : ""}">${isSeen ? "✓✓" : "✓"}</span>`;
    }
    const reactBadge = m.reaction && !m.deleted ? `<span class="msg-reaction-badge">${m.reaction}</span>` : "";
    div.innerHTML = `${contentHtml}<div class="msg-footer">${copyBtn}${starTag}${editedTag}<span class="msg-meta-tag">${timeStr}</span>${ticksHtml}</div>${reactBadge}`;
    box.appendChild(div);
  });
  box.scrollTop = box.scrollHeight;
}

function sendViewOncePhoto(e) {
  const file = e.target.files[0];
  if (!file || !activeChat) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = async () => {
      const canvas = document.createElement("canvas");
      const scale = img.width > 480 ? 480 / img.width : 1;
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.45);
      const msgId = `vo_${Date.now()}`;
      const payload = { msgId, type: "view_once", content: dataUrl, opened: false, from: currentUsername, ts: Date.now() };
      appendMessage(activeChat, { ...payload, sender: "me", status: "sent" });
      await dispatchPayloadToActiveChat(payload);
      e.target.value = "";
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}
function openViewOncePhoto(idx) {
  const msg = chatHistory[activeChat]?.msgs[idx];
  if (!msg || msg.opened) return;
  document.getElementById("view-once-img").src = msg.content;
  document.getElementById("view-once-modal").style.display = "flex";
  msg.opened = true;
  msg.content = "";
  saveChatsLocally();
  renderMessages();
}
function closeViewOnceModal() {
  document.getElementById("view-once-modal").style.display = "none";
  document.getElementById("view-once-img").src = "";
}
function handleClipboardPaste(e) {
  if (!activeChat || !e.clipboardData) return;
  for (let i = 0; i < e.clipboardData.items.length; i++) {
    if (e.clipboardData.items[i].type.indexOf("image") !== -1) {
      const blob = e.clipboardData.items[i].getAsFile();
      if (blob) { compressImageAndSend(blob, `Screenshot_${Date.now()}.jpg`); break; }
    }
  }
}
function sendFile() {
  const fileInput = document.getElementById("file-input");
  const file = fileInput.files[0];
  if (!file || !activeChat) return;
  if (file.type.startsWith("image/")) { compressImageAndSend(file, file.name); fileInput.value = ""; return; }
  if (file.size > 400 * 1024) { alert("400KB سے بڑی فائل کی اجازت نہیں!"); fileInput.value = ""; return; }
  const reader = new FileReader();
  reader.onload = async (e) => {
    const payload = { msgId: `file_${Date.now()}`, type: "file", fileName: file.name, content: e.target.result, from: currentUsername, ts: Date.now() };
    appendMessage(activeChat, { ...payload, sender: "me", status: "sent" });
    await dispatchPayloadToActiveChat(payload);
  };
  reader.readAsDataURL(file);
  fileInput.value = "";
}
function compressImageAndSend(file, fileName) {
  document.getElementById("compress-banner").style.display = "block";
  const reader = new FileReader();
  reader.onload = (event) => {
    const img = new Image();
    img.onload = async () => {
      const canvas = document.createElement("canvas");
      const maxW = privacyPrefs.dataSaver ? 440 : 620;
      const scale = img.width > maxW ? maxW / img.width : 1;
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", privacyPrefs.dataSaver ? 0.42 : 0.58);
      document.getElementById("compress-banner").style.display = "none";
      const payload = { msgId: `img_${Date.now()}`, type: "file", fileName: fileName.replace(/\.[^/.]+$/, "") + ".jpg", content: dataUrl, from: currentUsername, ts: Date.now() };
      appendMessage(activeChat, { ...payload, sender: "me", status: "sent" });
      await dispatchPayloadToActiveChat(payload);
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
}
function openMessageMenu(event, index) {
  event.stopPropagation();
  selectedMsgIndex = index;
  const msg = chatHistory[activeChat].msgs[index];
  if (msg.deleted) return;
  const picker = document.getElementById("reaction-picker");
  document.getElementById("ctx-edit-btn").style.display = msg.sender === "me" && msg.type === "text" ? "block" : "none";
  document.getElementById("ctx-del-all-btn").style.display = msg.sender === "me" ? "block" : "none";
  picker.style.display = "flex";
  picker.style.left = `${Math.min(window.innerWidth - 280, Math.max(12, event.clientX - 130))}px`;
  picker.style.top = `${Math.min(window.innerHeight - 340, Math.max(12, event.clientY - 120))}px`;
}
async function applyReaction(emoji) {
  closeAllPopups();
  const msg = chatHistory[activeChat]?.msgs[selectedMsgIndex];
  if (!msg) return;
  msg.reaction = msg.reaction === emoji ? "" : emoji;
  saveChatsLocally();
  renderMessages();
  if (msg.msgId) await dispatchPayloadToActiveChat({ type: "reaction", targetMsgId: msg.msgId, emoji: msg.reaction, from: currentUsername, ts: Date.now() });
}
function triggerReplyMessage() {
  closeAllPopups();
  const msg = chatHistory[activeChat]?.msgs[selectedMsgIndex];
  if (!msg) return;
  activeReplyQuote = (msg.type === "text" ? msg.content : msg.fileName || "میڈیا").slice(0, 70);
  document.getElementById("reply-preview-text").innerText = activeReplyQuote;
  document.getElementById("reply-preview-bar").style.display = "flex";
  document.getElementById("msg-input").focus();
}
function cancelReplyMode() { activeReplyQuote = null; document.getElementById("reply-preview-bar").style.display = "none"; }
function copySelectedMessage() { closeAllPopups(); const msg = chatHistory[activeChat]?.msgs[selectedMsgIndex]; if (msg && msg.type === "text") navigator.clipboard.writeText(msg.content); }
async function triggerForwardMessage() {
  closeAllPopups();
  const msg = chatHistory[activeChat]?.msgs[selectedMsgIndex];
  const target = prompt("کس ممبر کو فارورڈ کرنا ہے؟ (یوزر نیم لکھیں):");
  if (!msg || !target) return;
  const clean = target.trim().toLowerCase();
  if (!ALLOWED_USERS[clean]) return alert("ممبر موجود نہیں!");
  const payload = { msgId: `fwd_${Date.now()}`, type: msg.type, content: msg.content, fileName: msg.fileName || "", forwarded: true, from: currentUsername, ts: Date.now() };
  appendMessage(clean, { ...payload, sender: "me", status: "sent" });
  if (!isPreviewMode) await fetch(`${FIREBASE_BASE}/inbox/${clean}.json`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
}
function toggleStarMessage() { closeAllPopups(); const msg = chatHistory[activeChat]?.msgs[selectedMsgIndex]; if (msg) { msg.starred = !msg.starred; saveChatsLocally(); renderMessages(); } }
function pinSelectedMessage() { closeAllPopups(); const msg = chatHistory[activeChat]?.msgs[selectedMsgIndex]; if (msg) { chatHistory[activeChat].pinnedMsg = { msgId: msg.msgId, text: msg.type === "text" ? msg.content : "میڈیا" }; saveChatsLocally(); updatePinnedBannerUI(); } }
function unpinMessage() { if (activeChat) { delete chatHistory[activeChat].pinnedMsg; saveChatsLocally(); updatePinnedBannerUI(); } }
function updatePinnedBannerUI() {
  const banner = document.getElementById("pinned-msg-banner");
  const pin = chatHistory[activeChat]?.pinnedMsg;
  if (pin) { document.getElementById("pinned-msg-text").innerText = "پن شدہ: " + pin.text; banner.style.display = "flex"; }
  else banner.style.display = "none";
}
function scrollToPinnedMessage() { const pin = chatHistory[activeChat]?.pinnedMsg; if (pin) document.querySelector(`[data-msgid="${pin.msgId}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }); }
async function triggerEditMessage() {
  closeAllPopups();
  const msg = chatHistory[activeChat]?.msgs[selectedMsgIndex];
  if (!msg || msg.sender !== "me" || msg.type !== "text") return;
  const updated = prompt("میسج ایڈٹ کریں:", msg.content);
  if (!updated || updated.trim() === msg.content) return;
  msg.content = updated.trim(); msg.edited = true; saveChatsLocally(); renderMessages();
  if (msg.msgId) await dispatchPayloadToActiveChat({ type: "edit_msg", targetMsgId: msg.msgId, newContent: msg.content, from: currentUsername, ts: Date.now() });
}
async function deleteForEveryone() {
  closeAllPopups();
  const msg = chatHistory[activeChat]?.msgs[selectedMsgIndex];
  if (!msg || msg.sender !== "me") return;
  msg.deleted = true; msg.content = "یہ میسج ڈیلیٹ کر دیا گیا"; saveChatsLocally(); renderMessages(); renderContacts();
  if (msg.msgId) await dispatchPayloadToActiveChat({ type: "delete_msg", targetMsgId: msg.msgId, from: currentUsername, ts: Date.now() });
}
function toggleInChatSearch() {
  const bar = document.getElementById("in-chat-search-bar");
  bar.style.display = bar.style.display === "flex" ? "none" : "flex";
  document.getElementById("in-chat-search-input").value = "";
  renderMessages();
}
function showChatStatsAlert() {
  const chat = chatHistory[activeChat];
  if (!chat) return;
  alert(`چیٹ کی تفصیل:\n• کل میسجز: ${chat.msgs.length}\n• بھیجے ہوئے: ${chat.msgs.filter((m) => m.sender === "me").length}`);
}
function togglePinCurrentChat() { if (activeChat) { chatHistory[activeChat].pinned = !chatHistory[activeChat].pinned; saveChatsLocally(); renderContacts(); } }
function toggleChatLock() {
  if (!activeChat) return;
  if (chatHistory[activeChat].lockedPin) { delete chatHistory[activeChat].lockedPin; alert("لاک ختم کر دیا گیا۔"); }
  else { const p = prompt("4 ہندسوں کا PIN سیٹ کریں:"); if (p && /^\d{4}$/.test(p)) chatHistory[activeChat].lockedPin = p; }
  saveChatsLocally(); renderContacts();
}
function exportCurrentChat() {
  if (!activeChat) return;
  const lines = chatHistory[activeChat].msgs.map((m) => `[${new Date(m.ts || Date.now()).toLocaleString()}] ${m.sender === "me" ? currentUsername : activeChat}: ${m.content || m.type}`);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain" }));
  a.download = `ITMS_${activeChat}.txt`; a.click();
}
function clearCurrentChatMessages() { if (activeChat) { chatHistory[activeChat].msgs = []; saveChatsLocally(); renderMessages(); renderContacts(); } }
function deleteCurrentChat() { if (activeChat) { delete chatHistory[activeChat]; saveChatsLocally(); closeChatMobile(); } }
function openStarredModal() {
  const list = document.getElementById("starred-list"); list.innerHTML = "";
  Object.keys(chatHistory).forEach((u) => chatHistory[u].msgs.forEach((m) => { if (m.starred && !m.deleted) list.innerHTML += `<div class="admin-user-row"><strong>${escapeHtml(u)}</strong>: ${escapeHtml(m.content || "میڈیا")}</div>`; }));
  document.getElementById("starred-modal").style.display = "flex";
}
function openCreateGroupModal() {
  const box = document.getElementById("group-member-checkboxes"); box.innerHTML = "";
  Object.keys(ALLOWED_USERS).forEach((u) => { if (u !== currentUsername) box.innerHTML += `<label class="member-chip-label"><input type="checkbox" value="${escapeHtml(u)}"> ${escapeHtml(u)}</label>`; });
  document.getElementById("create-group-modal").style.display = "flex";
}
function addCustomMemberChip() {
  const val = document.getElementById("extra-group-member").value.trim().toLowerCase();
  if (val) document.getElementById("group-member-checkboxes").innerHTML += `<label class="member-chip-label"><input type="checkbox" value="${escapeHtml(val)}" checked> ${escapeHtml(val)}</label>`;
  document.getElementById("extra-group-member").value = "";
}
function createGroupNow() {
  const title = document.getElementById("new-group-title").value.trim();
  const checked = Array.from(document.querySelectorAll("#group-member-checkboxes input:checked")).map((i) => i.value);
  if (!title || !checked.length) return;
  const id = "grp_" + Date.now();
  chatHistory[id] = { name: title, isGroup: true, members: [currentUsername, ...new Set(checked)], msgs: [] };
  saveChatsLocally(); document.getElementById("create-group-modal").style.display = "none"; renderContacts(); selectChat(id);
}
function openGroupInfoModal() {
  const chat = chatHistory[activeChat]; if (!chat?.isGroup) return;
  document.getElementById("grp-info-title").innerText = chat.name;
  document.getElementById("grp-current-members-list").innerHTML = chat.members.map((m) => `<div class="admin-user-row"><strong>${escapeHtml(m)}</strong></div>`).join("");
  document.getElementById("group-info-modal").style.display = "flex";
}
function addMoreMemberToActiveGroup() {
  const u = document.getElementById("add-more-grp-user").value.trim().toLowerCase();
  if (u && chatHistory[activeChat]?.isGroup && !chatHistory[activeChat].members.includes(u)) { chatHistory[activeChat].members.push(u); saveChatsLocally(); openGroupInfoModal(); }
}
function openCreatePollModal() { if (activeChat) document.getElementById("create-poll-modal").style.display = "flex"; }
async function sendPollNow() {
  const q = document.getElementById("poll-q-input").value.trim();
  const opts = [document.getElementById("poll-opt-1").value.trim(), document.getElementById("poll-opt-2").value.trim(), document.getElementById("poll-opt-3").value.trim()].filter(Boolean);
  if (!q || opts.length < 2) return;
  const payload = { msgId: `poll_${Date.now()}`, type: "poll", poll: { question: q, options: opts.map((label) => ({ label, votes: [] })) }, from: currentUsername, ts: Date.now() };
  appendMessage(activeChat, { ...payload, sender: "me", status: "sent" });
  document.getElementById("create-poll-modal").style.display = "none";
  await dispatchPayloadToActiveChat(payload);
}
async function voteOnPoll(msgIdx, optIdx) {
  const msg = chatHistory[activeChat]?.msgs[msgIdx]; if (!msg?.poll) return;
  msg.poll.options.forEach((o) => (o.votes = (o.votes || []).filter((u) => u !== currentUsername)));
  msg.poll.options[optIdx].votes.push(currentUsername);
  saveChatsLocally(); renderMessages();
  await dispatchPayloadToActiveChat({ type: "poll_vote", targetMsgId: msg.msgId, optIdx, from: currentUsername, ts: Date.now() });
}
function openScheduleModal() { if (activeChat) document.getElementById("schedule-modal").style.display = "flex"; }
function confirmScheduleMessage() {
  const txt = document.getElementById("sched-msg-text").value.trim();
  const sec = Number(document.getElementById("sched-delay-sec").value || 10);
  const target = activeChat; if (!txt || !target) return;
  document.getElementById("schedule-modal").style.display = "none";
  setTimeout(async () => {
    const payload = { msgId: `msg_${Date.now()}`, type: "text", content: txt, from: currentUsername, ts: Date.now() };
    appendMessage(target, { ...payload, sender: "me", status: "sent" });
    if (!isPreviewMode) await fetch(`${FIREBASE_BASE}/inbox/${target}.json`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  }, sec * 1000);
}
function toggleVoiceSpeed(btn) { const a = btn.previousElementSibling; if (a) { a.playbackRate = a.playbackRate === 1 ? 1.5 : a.playbackRate === 1.5 ? 2 : 1; btn.innerText = `${a.playbackRate}x`; } }
function openImageZoom(src) { document.getElementById("zoomed-full-img").src = src; document.getElementById("image-zoom-modal").style.display = "flex"; }
function loadLazyImage(idx) { const m = chatHistory[activeChat]?.msgs[idx]; if (m) { m.mediaLoaded = true; saveChatsLocally(); renderMessages(); } }
function handleMessagesScroll() { const b = document.getElementById("messages"); document.getElementById("scroll-bottom-btn").style.display = b.scrollHeight - b.scrollTop - b.clientHeight > 140 ? "inline-flex" : "none"; }
function scrollToBottomSmooth() { const b = document.getElementById("messages"); b.scrollTo({ top: b.scrollHeight, behavior: "smooth" }); }

async function checkIncomingMessages() {
  if (!currentUsername || isCheckingInbox || isPreviewMode) return;
  isCheckingInbox = true;
  try {
    const res = await fetch(`${FIREBASE_BASE}/inbox/${currentUsername}.json?t=${Date.now()}`);
    const data = await res.json();
    if (!data) { isCheckingInbox = false; return; }
    addBytesMetric(JSON.stringify(data));
    for (const key of Object.keys(data)) {
      const item = data[key];
      await fetch(`${FIREBASE_BASE}/inbox/${currentUsername}/${key}.json`, { method: "DELETE" });
      if (!item) continue;
      if (item.type === "typing") {
        if (activeChat === item.from) { updateChatHeaderStatus("ٹائپ کر رہا ہے..."); clearTimeout(typingResetTimer); typingResetTimer = setTimeout(() => updateChatHeaderStatus(), 3200); }
        continue;
      }
      if (item.type === "read_receipt" && chatHistory[item.from]) {
        chatHistory[item.from].msgs.forEach((m) => { if (m.sender === "me") m.status = "seen"; });
        saveChatsLocally(); if (activeChat === item.from) renderMessages(); continue;
      }
      const targetKey = item.groupId || item.from;
      if (item.type === "reaction" && chatHistory[targetKey]) {
        const t = chatHistory[targetKey].msgs.find((m) => m.msgId === item.targetMsgId);
        if (t) { t.reaction = item.emoji; saveChatsLocally(); if (activeChat === targetKey) renderMessages(); } continue;
      }
      if (item.type === "poll_vote" && chatHistory[targetKey]) {
        const t = chatHistory[targetKey].msgs.find((m) => m.msgId === item.targetMsgId);
        if (t?.poll) { t.poll.options.forEach((o) => (o.votes = (o.votes || []).filter((u) => u !== item.from))); t.poll.options[item.optIdx]?.votes.push(item.from); saveChatsLocally(); if (activeChat === targetKey) renderMessages(); } continue;
      }
      if (item.type === "edit_msg" && chatHistory[targetKey]) {
        const t = chatHistory[targetKey].msgs.find((m) => m.msgId === item.targetMsgId);
        if (t) { t.content = item.newContent; t.edited = true; saveChatsLocally(); if (activeChat === targetKey) renderMessages(); } continue;
      }
      if (item.type === "delete_msg" && chatHistory[targetKey]) {
        const t = chatHistory[targetKey].msgs.find((m) => m.msgId === item.targetMsgId);
        if (t) { t.deleted = true; t.content = "یہ میسج ڈیلیٹ کر دیا گیا"; saveChatsLocally(); if (activeChat === targetKey) renderMessages(); renderContacts(); } continue;
      }
      if (item.msgId) { if (processedIds.has(item.msgId)) continue; processedIds.add(item.msgId); }

      if (item.type === "call_offer") {
        incomingOfferData = item;
        document.getElementById("caller-name").innerText = item.from;
        document.getElementById("incoming-call-modal").style.display = "flex";
        startIncomingRingtone();
      } else if (item.type === "call_answer" && pc) {
        stopOutgoingDialTone();
        await pc.setRemoteDescription(new RTCSessionDescription(item.answer));
        document.getElementById("call-status").innerText = "کال جڑ گئی ہے!";
        startCallTimer();
      } else if (item.type === "ice_candidate" && pc) {
        await pc.addIceCandidate(new RTCIceCandidate(item.candidate));
      } else if (item.type === "call_end") {
        stopIncomingRingtone(); stopOutgoingDialTone();
        document.getElementById("incoming-call-modal").style.display = "none";
        closeCallUI();
      } else {
        if (item.groupId && !chatHistory[item.groupId]) chatHistory[item.groupId] = { name: item.groupName || "گروپ", isGroup: true, members: item.groupMembers || [currentUsername, item.from], msgs: [] };
        playHighVolumeMsgTone(); triggerHaptic();
        startTabTitleAlert(item.from);
        appendMessage(targetKey, { ...item, sender: "them", senderName: item.from });
        if (activeChat !== targetKey) showInAppToast(targetKey, item.groupName || item.from, item.type === "text" ? item.content : "نیا میڈیا");
        else if (privacyPrefs.readReceipts && !ghostReadMode && !item.groupId) sendReadReceiptSignal(item.from);
      }
    }
  } catch (e) {}
  isCheckingInbox = false;
}

function openSettingsModal() {
  document.getElementById("pref-ringtone-style").value = privacyPrefs.ringtoneStyle || "liquid";
  document.getElementById("pref-font-size").value = privacyPrefs.fontSize || "14.5px";
  document.getElementById("pref-disappear").value = String(privacyPrefs.disappearMs || 0);
  document.getElementById("pref-voice-preview").checked = privacyPrefs.voicePreview !== false;
  document.getElementById("pref-blur-shield").checked = Boolean(privacyPrefs.blurShield);
  document.getElementById("pref-auto-theme").checked = Boolean(privacyPrefs.autoTheme);
  document.getElementById("pref-read-receipts").checked = privacyPrefs.readReceipts !== false;
  document.getElementById("pref-data-saver").checked = privacyPrefs.dataSaver !== false;
  document.getElementById("pref-sound").checked = privacyPrefs.sound !== false;
  document.getElementById("pref-enter").checked = privacyPrefs.enterSend !== false;
  document.getElementById("pin-setup-btn").innerText = privacyPrefs.pin ? "تبدیل / ختم" : "سیٹ کریں";
  document.getElementById("data-meter-info").innerText = `آج کا استعمال شدہ ڈیٹا: صرف ${(bytesUsedSession / 1024).toFixed(1)} KB`;
  updateMyAvatarUI();
  document.getElementById("settings-modal").style.display = "flex";
}
function closeSettingsModal() { document.getElementById("settings-modal").style.display = "none"; }
function savePrivacyPrefs() {
  privacyPrefs.ringtoneStyle = document.getElementById("pref-ringtone-style").value;
  privacyPrefs.fontSize = document.getElementById("pref-font-size").value;
  privacyPrefs.disappearMs = Number(document.getElementById("pref-disappear").value);
  privacyPrefs.voicePreview = document.getElementById("pref-voice-preview").checked;
  privacyPrefs.blurShield = document.getElementById("pref-blur-shield").checked;
  privacyPrefs.autoTheme = document.getElementById("pref-auto-theme").checked;
  privacyPrefs.readReceipts = document.getElementById("pref-read-receipts").checked;
  privacyPrefs.dataSaver = document.getElementById("pref-data-saver").checked;
  privacyPrefs.sound = document.getElementById("pref-sound").checked;
  privacyPrefs.enterSend = document.getElementById("pref-enter").checked;
  document.documentElement.style.setProperty("--msg-font-size", privacyPrefs.fontSize);
  localStorage.setItem("itms_privacy", JSON.stringify(privacyPrefs));
  applyThemeUI();
}
function configureAppPin() {
  if (privacyPrefs.pin) { if (confirm("PIN ختم کریں؟")) { privacyPrefs.pin = ""; localStorage.setItem("itms_privacy", JSON.stringify(privacyPrefs)); openSettingsModal(); } return; }
  const p = prompt("4 ہندسوں کا نیا PIN لکھیں:");
  if (p && /^\d{4}$/.test(p)) { privacyPrefs.pin = p; localStorage.setItem("itms_privacy", JSON.stringify(privacyPrefs)); openSettingsModal(); }
}
function clearAllChats() { if (confirm("تمام چیٹس صاف کریں؟")) { chatHistory = {}; ensureBuiltInChats(); saveChatsLocally(); activeChat = ""; document.getElementById("messages").innerHTML = ""; renderContacts(); closeSettingsModal(); } }

function openAdminPanel() {
  const isMain = currentUsername === ADMIN_USERNAME;
  if (!isMain && !SUB_ADMINS[currentUsername]) return;
  document.getElementById("main-admin-only-controls").style.display = isMain ? "block" : "none";
  document.getElementById("admin-modal").style.display = "flex";
  renderAdminUsers();
}
function closeAdminPanel() { document.getElementById("admin-modal").style.display = "none"; }
async function publishAnnouncement() {
  if (currentUsername !== ADMIN_USERNAME) return;
  const txt = document.getElementById("admin-announce-input").value.trim();
  await fetch(FIREBASE_ANNOUNCE_URL, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: txt, time: Date.now() }) });
  alert("اعلان اپڈیٹ ہو گیا!");
}
async function saveAdminWhatsappLink() {
  if (currentUsername !== ADMIN_USERNAME) return;
  let val = document.getElementById("admin-wa-link-input").value.trim() || "https://wa.me/923401711709";
  if (/^\d+$/.test(val)) val = "https://wa.me/" + val;
  SUPPORT_WA_URL = val; localStorage.setItem("itms_wa_url", SUPPORT_WA_URL); applyWhatsappLinksUI();
  await fetch(FIREBASE_SUPPORT_URL, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ waUrl: SUPPORT_WA_URL }) });
}
function renderAdminUsers() {
  const list = document.getElementById("admin-users-list");
  const isMain = currentUsername === ADMIN_USERNAME;
  list.innerHTML = Object.keys(ALLOWED_USERS).map((u) => {
    const isSub = Boolean(SUB_ADMINS[u]);
    return `<div class="admin-user-row"><div><strong>${escapeHtml(u)}</strong> ${isSub ? "(سب ایڈمن)" : ""}</div>${u !== ADMIN_USERNAME && isMain ? `<div style="display:flex;gap:5px"><button class="glass-pill-btn" onclick="toggleSubAdmin('${escapeHtml(u)}')">${isSub ? "سب ایڈمن ختم" : "سب ایڈمن"}</button><button class="glass-pill-btn" style="color:var(--danger)" onclick="adminDeleteUser('${escapeHtml(u)}')">حذف</button></div>` : ""}</div>`;
  }).join("");
}
async function toggleSubAdmin(u) {
  if (currentUsername !== ADMIN_USERNAME) return;
  if (SUB_ADMINS[u]) delete SUB_ADMINS[u]; else SUB_ADMINS[u] = true;
  localStorage.setItem("itms_subadmins_cache", JSON.stringify(SUB_ADMINS)); renderAdminUsers();
  await fetch(FIREBASE_SUBADMINS_URL, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(SUB_ADMINS) });
}
async function adminAddUser() {
  const u = document.getElementById("new-u-name").value.trim().toLowerCase();
  const p = document.getElementById("new-u-pass").value.trim();
  if (!u || !p) return;
  if (currentUsername !== ADMIN_USERNAME && ALLOWED_USERS[u]) return alert("سب ایڈمن پرانا پاس ورڈ نہیں بدل سکتا!");
  ALLOWED_USERS[u] = p; renderAdminUsers();
  await fetch(FIREBASE_USERS_URL, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ALLOWED_USERS) });
  document.getElementById("admin-sync-status").innerText = "محفوظ ہو گیا!";
}
async function adminDeleteUser(u) {
  if (currentUsername !== ADMIN_USERNAME || u === ADMIN_USERNAME) return;
  delete ALLOWED_USERS[u]; delete SUB_ADMINS[u]; renderAdminUsers();
  await fetch(FIREBASE_USERS_URL, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ALLOWED_USERS) });
}

const rtcConfig = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };
function startCallTimer() {
  callDurationSec = 0; clearInterval(callSecondsInterval);
  callSecondsInterval = setInterval(() => {
    callDurationSec++;
    document.getElementById("call-timer-display").innerText = `${String(Math.floor(callDurationSec / 60)).padStart(2, "0")}:${String(callDurationSec % 60).padStart(2, "0")}`;
  }, 1000);
}
function toggleCallMic() { const t = localStream?.getAudioTracks()[0]; if (t) { t.enabled = !t.enabled; document.getElementById("btn-toggle-mic").innerText = t.enabled ? "مائیک بند" : "مائیک آن"; } }
function toggleCallCam() { const t = localStream?.getVideoTracks()[0]; if (t) { t.enabled = !t.enabled; document.getElementById("btn-toggle-cam").innerText = t.enabled ? "کیمرہ بند" : "کیمرہ آن"; } }

async function startCall(withVideo) {
  if (!activeChat) return;
  document.getElementById("call-modal").style.display = "flex";
  document.getElementById("call-status").innerText = `${activeChat} کو کال ملائی جا رہی ہے...`;
  startOutgoingDialTone();
  localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: withVideo ? { width: 240, height: 180, frameRate: 12 } : false });
  document.getElementById("local-video").srcObject = localStream;
  pc = new RTCPeerConnection(rtcConfig);
  localStream.getTracks().forEach((t) => pc.addTrack(t, localStream));
  pc.ontrack = (e) => (document.getElementById("remote-video").srcObject = e.streams[0]);
  pc.onicecandidate = async (e) => { if (e.candidate) await fetch(`${FIREBASE_BASE}/inbox/${activeChat}.json`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "ice_candidate", candidate: e.candidate, from: currentUsername }) }); };
  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  await fetch(`${FIREBASE_BASE}/inbox/${activeChat}.json`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "call_offer", offer, withVideo, from: currentUsername }) });
}
async function acceptIncomingCall() {
  stopIncomingRingtone();
  document.getElementById("incoming-call-modal").style.display = "none";
  if (!incomingOfferData) return;
  activeChat = incomingOfferData.from; selectChat(activeChat);
  document.getElementById("call-modal").style.display = "flex";
  document.getElementById("call-status").innerText = "کال جاری ہے";
  startCallTimer();
  localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: incomingOfferData.withVideo ? { width: 240, height: 180, frameRate: 12 } : false });
  document.getElementById("local-video").srcObject = localStream;
  pc = new RTCPeerConnection(rtcConfig);
  localStream.getTracks().forEach((t) => pc.addTrack(t, localStream));
  pc.ontrack = (e) => (document.getElementById("remote-video").srcObject = e.streams[0]);
  pc.onicecandidate = async (e) => { if (e.candidate) await fetch(`${FIREBASE_BASE}/inbox/${activeChat}.json`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "ice_candidate", candidate: e.candidate, from: currentUsername }) }); };
  await pc.setRemoteDescription(new RTCSessionDescription(incomingOfferData.offer));
  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);
  await fetch(`${FIREBASE_BASE}/inbox/${activeChat}.json`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "call_answer", answer, from: currentUsername }) });
}
async function rejectIncomingCall() {
  stopIncomingRingtone(); document.getElementById("incoming-call-modal").style.display = "none";
  if (incomingOfferData) await fetch(`${FIREBASE_BASE}/inbox/${incomingOfferData.from}.json`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "call_end", from: currentUsername }) });
}
async function endCall() {
  if (activeChat) await fetch(`${FIREBASE_BASE}/inbox/${activeChat}.json`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "call_end", from: currentUsername }) });
  closeCallUI();
}
function closeCallUI() {
  stopIncomingRingtone(); stopOutgoingDialTone(); clearInterval(callSecondsInterval);
  if (pc) { pc.close(); pc = null; }
  if (localStream) { localStream.getTracks().forEach((t) => t.stop()); localStream = null; }
  document.getElementById("call-modal").style.display = "none";
}
function escapeHtml(str) {
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}// Rose-Petal Grid Dock & Unified Filter Controls
function toggleSidebarControlHub(e) {
  e.stopPropagation();
  const hub = document.getElementById("sidebar-control-hub");
  const isOpen = hub.style.display === "grid";
  closeAllPopups();
  hub.style.display = isOpen ? "none" : "grid";
}

function toggleAttachPlusMenu(e) {
  e.stopPropagation();
  const menu = document.getElementById("attach-plus-menu");
  const isOpen = menu.style.display === "grid";
  closeAllPopups();
  menu.style.display = isOpen ? "none" : "grid";
}

function closeAllPopups() {
  ["sidebar-control-hub", "header-more-menu", "attach-plus-menu", "reaction-picker"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = "none";
  });
}

function onUnifiedFilterChange(val) {
  setChatFilter(val);
}

function cycleVoiceChangerMode() {
  const order = ["normal", "girl", "kid"];
  const labels = { normal: "آواز: نارمل", girl: "آواز: لڑکی", kid: "آواز: بچہ" };
  const idx = order.indexOf(voiceChangerMode);
  voiceChangerMode = order[(idx + 1) % order.length];
  const btn = document.getElementById("voice-mode-btn");
  const lbl = document.getElementById("voice-mode-label");
  if (lbl) lbl.innerText = labels[voiceChangerMode];
  if (btn) btn.classList.toggle("fx-active", voiceChangerMode !== "normal");
}// Complete Bilingual Engine (RTL/LTR Direction + Full UI Translation)
function applyLangUI() {
  const isEn = lang === "en";
  document.documentElement.lang = isEn ? "en" : "ur";
  document.documentElement.dir = isEn ? "ltr" : "rtl";
  document.body.dir = isEn ? "ltr" : "rtl";

  const t = texts[lang];
  if (document.getElementById("txt-title")) document.getElementById("txt-title").innerText = t.title;
  if (document.getElementById("txt-sub")) document.getElementById("txt-sub").innerText = t.sub;
  if (document.getElementById("txt-login-btn")) document.getElementById("txt-login-btn").innerText = t.loginBtn;
  if (document.getElementById("demo-btn")) document.getElementById("demo-btn").innerText = isEn ? "Instant Demo (Preview)" : "فوری ڈیمو (Preview)";
  if (document.getElementById("target-username")) document.getElementById("target-username").placeholder = t.searchPh;
  if (document.getElementById("txt-connect")) document.getElementById("txt-connect").innerText = t.connect;
  if (!activeChat && document.getElementById("chat-with")) document.getElementById("chat-with").innerText = t.noChat;
  if (document.getElementById("msg-input")) document.getElementById("msg-input").placeholder = isEn ? "Type a message or =250*4" : "میسج لکھیں یا =250*4";
  if (document.getElementById("txt-send")) document.getElementById("txt-send").innerText = t.send;

  if (document.getElementById("txt-wa-ask")) document.getElementById("txt-wa-ask").innerText = t.waAsk;
  if (document.getElementById("txt-wa-btn")) document.getElementById("txt-wa-btn").innerText = t.waBtn;
  if (document.getElementById("txt-founder-badge")) document.getElementById("txt-founder-badge").innerText = t.founderBadge;
  if (document.getElementById("txt-footer-brand")) {
    document.getElementById("txt-footer-brand").innerHTML = isEn
      ? "ITMS Messenger • Owner: <strong>Ameer Muslim</strong>"
      : "ITMS Messenger • ملکیت: <strong>امیر مسلم</strong>";
  }

  // Unified Filter Dropdown Options
  const filterSel = document.getElementById("unified-filter-select");
  if (filterSel) {
    const labels = isEn
      ? { all: "All Chats", unread: "Unread", groups: "Groups", pinned: "Pinned", archived: "Archived" }
      : { all: "تمام چیٹس", unread: "نئے میسجز", groups: "گروپس", pinned: "پن شدہ", archived: "آرکائیو" };
    Array.from(filterSel.options).forEach((opt) => {
      if (labels[opt.value]) opt.text = labels[opt.value];
    });
  }

  // Rose-Petal Control Hub & Input Tray Labels
  const tileTranslations = isEn
    ? {
        "گھوسٹ موڈ": "Ghost Read",
        "اسٹار میسجز": "Starred",
        "ایڈمن پینل": "Admin Panel",
        "سیٹنگز": "Settings",
        "فائل / تصویر": "Photo / File",
        "ایموجی": "Emojis",
        "بول کر لکھیں": "Voice Type",
        "ووٹنگ پول": "Create Poll",
        "شیڈول میسج": "Schedule",
        "تیار جوابات": "Quick Replies",
      }
    : {
        "Ghost Read": "گھوسٹ موڈ",
        "Starred": "اسٹار میسجز",
        "Admin Panel": "ایڈمن پینل",
        "Settings": "سیٹنگز",
        "Photo / File": "فائل / تصویر",
        "Emojis": "ایموجی",
        "Voice Type": "بول کر لکھیں",
        "Create Poll": "ووٹنگ پول",
        "Schedule": "شیڈول میسج",
        "Quick Replies": "تیار جوابات",
      };

  document.querySelectorAll(".rose-tile span").forEach((sp) => {
    const cur = sp.innerText.trim();
    if (tileTranslations[cur]) sp.innerText = tileTranslations[cur];
  });

  // Voice Mode Label Sync
  const vLbl = document.getElementById("voice-mode-label");
  if (vLbl) {
    const vMap = isEn
      ? { normal: "Voice: Normal", girl: "Voice: Girl", kid: "Voice: Kid" }
      : { normal: "آواز: نارمل", girl: "آواز: لڑکی", kid: "آواز: بچہ" };
    vLbl.innerText = vMap[voiceChangerMode] || vMap.normal;
  }

  // Position Popups According to RTL / LTR
  const hub = document.getElementById("sidebar-control-hub");
  const plusMenu = document.getElementById("attach-plus-menu");
  const hdrMenu = document.getElementById("header-more-menu");
  if (hub) {
    hub.style.left = isEn ? "auto" : "12px";
    hub.style.right = isEn ? "12px" : "auto";
  }
  if (plusMenu) {
    plusMenu.style.left = isEn ? "12px" : "auto";
    plusMenu.style.right = isEn ? "auto" : "12px";
  }
  if (hdrMenu) {
    hdrMenu.style.left = isEn ? "auto" : "14px";
    hdrMenu.style.right = isEn ? "14px" : "auto";
  }

  document.querySelectorAll(".lang-toggle-label").forEach((el) => (el.innerText = isEn ? "اردو میں بدلیں" : "Switch to English"));
  document.querySelectorAll(".lang-short-label").forEach((el) => (el.innerText = isEn ? "اردو" : "English"));
  renderFolderChips();
  renderContacts();
}

function renderFolderChips() {
  const bar = document.getElementById("custom-folders-bar");
  if (!bar) return;
  const isEn = lang === "en";
  const allLabel = isEn ? "All Folders" : "سب فولڈرز";
  const defaults = isEn ? ["Personal", "Work", "Family"] : ["ذاتی", "کام", "فیملی"];
  const folders = new Set(defaults);
  Object.values(chatHistory).forEach((c) => {
    if (c.folder) folders.add(c.folder);
  });
  let html = `<button class="glass-pill-btn" style="padding:3px 9px;font-size:11px;${!activeFolderFilter ? "border-color:var(--accent);color:var(--accent)" : ""}" onclick="setFolderFilter('')">${allLabel}</button>`;
  folders.forEach((f) => {
    const active = activeFolderFilter === f;
    html += `<button class="glass-pill-btn" style="padding:3px 9px;font-size:11px;${active ? "border-color:var(--accent);color:var(--accent)" : ""}" onclick="setFolderFilter('${escapeHtml(f)}')">${escapeHtml(f)}</button>`;
  });
  bar.innerHTML = html;
}// Final Precision Alignment & 100% Bilingual Fix
function toggleSidebarControlHub(e) {
  e.stopPropagation();
  const hub = document.getElementById("sidebar-control-hub");
  const isOpen = hub.style.display === "grid";
  closeAllPopups();
  if (!isOpen) {
    const rect = e.currentTarget.getBoundingClientRect();
    hub.style.top = `${rect.bottom + 8}px`;
    if (lang === "en") {
      hub.style.left = `${Math.max(10, rect.right - 245)}px`;
      hub.style.right = "auto";
    } else {
      hub.style.left = `${Math.max(10, rect.left)}px`;
      hub.style.right = "auto";
    }
    hub.style.display = "grid";
  }
}

function toggleAttachPlusMenu(e) {
  e.stopPropagation();
  const menu = document.getElementById("attach-plus-menu");
  const isOpen = menu.style.display === "grid";
  closeAllPopups();
  if (!isOpen) {
    const rect = e.currentTarget.getBoundingClientRect();
    menu.style.bottom = `${window.innerHeight - rect.top + 8}px`;
    if (lang === "en") {
      menu.style.right = `${Math.max(10, window.innerWidth - rect.right)}px`;
      menu.style.left = "auto";
    } else {
      menu.style.left = `${Math.max(10, rect.left)}px`;
      menu.style.right = "auto";
    }
    menu.style.display = "grid";
  }
}

const _origApplyLangUI = applyLangUI;
applyLangUI = function () {
  _origApplyLangUI();
  const isEn = lang === "en";

  // Watermark & Story Label Translation
  const wm = document.querySelector("#empty-chat-watermark p");
  if (wm) {
    wm.innerHTML = isEn
      ? "Founder & Admin: <strong>Ameer Muslim</strong> • Ultra Low-Data Engine"
      : "بانی و ایڈمن: <strong>امیر مسلم</strong> • Ultra Low-Data Engine";
  }
  const myStoryLbl = document.querySelector(".story-item .story-label");
  if (myStoryLbl) myStoryLbl.innerText = isEn ? "My Status" : "میرا اسٹیٹس";

  // Clean Single Dropdown for Folders (Zero Overflow/Clipping)
  const bar = document.getElementById("custom-folders-bar");
  if (bar) {
    const defaults = isEn ? ["Personal", "Work", "Family"] : ["ذاتی", "کام", "فیملی"];
    const folders = new Set(defaults);
    Object.values(chatHistory).forEach((c) => {
      if (c.folder) folders.add(c.folder);
    });
    let opts = `<option value="">${isEn ? "All Folders" : "سب فولڈرز"}</option>`;
    folders.forEach((f) => {
      opts += `<option value="${escapeHtml(f)}" ${activeFolderFilter === f ? "selected" : ""}>${escapeHtml(f)}</option>`;
    });
    bar.innerHTML = `<select style="width:100%" onchange="setFolderFilter(this.value)">${opts}</select>`;
  }
};// Bulletproof Auto-Clamped Positioning for + Tool Tray & Control Hub
function toggleAttachPlusMenu(e) {
  e.stopPropagation();
  const menu = document.getElementById("attach-plus-menu");
  const isOpen = menu.style.display === "grid";
  closeAllPopups();
  if (!isOpen) {
    const rect = e.currentTarget.getBoundingClientRect();
    const menuW = 270;
    // Clamp horizontally so it ALWAYS stays inside screen right above the + button
    let targetLeft = rect.left + rect.width / 2 - menuW / 2;
    targetLeft = Math.max(12, Math.min(window.innerWidth - menuW - 12, targetLeft));

    menu.style.left = `${targetLeft}px`;
    menu.style.right = "auto";
    menu.style.top = "auto";
    menu.style.bottom = `${window.innerHeight - rect.top + 10}px`;
    menu.style.display = "grid";
  }
}

function toggleSidebarControlHub(e) {
  e.stopPropagation();
  const hub = document.getElementById("sidebar-control-hub");
  const isOpen = hub.style.display === "grid";
  closeAllPopups();
  if (!isOpen) {
    const rect = e.currentTarget.getBoundingClientRect();
    const hubW = 245;
    let targetLeft = rect.left + rect.width / 2 - hubW / 2;
    targetLeft = Math.max(12, Math.min(window.innerWidth - hubW - 12, targetLeft));

    hub.style.left = `${targetLeft}px`;
    hub.style.right = "auto";
    hub.style.bottom = "auto";
    hub.style.top = `${rect.bottom + 10}px`;
    hub.style.display = "grid";
  }
}// Force-Override Folder Dropdown & High-Priority Popup Visibility
function renderFolderChips() {
  const bar = document.getElementById("custom-folders-bar");
  if (!bar) return;
  const isEn = lang === "en";
  const defaults = isEn ? ["Personal", "Work", "Family"] : ["ذاتی", "کام", "فیملی"];
  const folders = new Set(defaults);
  Object.values(chatHistory).forEach((c) => {
    if (c.folder) folders.add(c.folder);
  });
  let opts = `<option value="">${isEn ? "All Folders" : "سب فولڈرز"}</option>`;
  folders.forEach((f) => {
    opts += `<option value="${escapeHtml(f)}" ${activeFolderFilter === f ? "selected" : ""}>${escapeHtml(f)}</option>`;
  });
  bar.innerHTML = `<select style="width:100%" onchange="setFolderFilter(this.value)">${opts}</select>`;
}

function toggleAttachPlusMenu(e) {
  e.stopPropagation();
  const menu = document.getElementById("attach-plus-menu");
  const isOpen = menu.style.display === "grid";
  closeAllPopups();
  if (!isOpen) {
    const rect = e.currentTarget.getBoundingClientRect();
    const menuW = 270;
    const targetLeft = Math.max(12, Math.min(window.innerWidth - menuW - 12, rect.left + rect.width / 2 - menuW / 2));
    menu.style.setProperty("position", "fixed", "important");
    menu.style.setProperty("z-index", "9999", "important");
    menu.style.setProperty("left", `${targetLeft}px`, "important");
    menu.style.setProperty("right", "auto", "important");
    menu.style.setProperty("top", "auto", "important");
    menu.style.setProperty("bottom", `${window.innerHeight - rect.top + 10}px`, "important");
    menu.style.setProperty("display", "grid", "important");
  }
}

function toggleSidebarControlHub(e) {
  e.stopPropagation();
  const hub = document.getElementById("sidebar-control-hub");
  const isOpen = hub.style.display === "grid";
  closeAllPopups();
  if (!isOpen) {
    const rect = e.currentTarget.getBoundingClientRect();
    const hubW = 245;
    const targetLeft = Math.max(12, Math.min(window.innerWidth - hubW - 12, rect.left + rect.width / 2 - hubW / 2));
    hub.style.setProperty("position", "fixed", "important");
    hub.style.setProperty("z-index", "9999", "important");
    hub.style.setProperty("left", `${targetLeft}px`, "important");
    hub.style.setProperty("right", "auto", "important");
    hub.style.setProperty("bottom", "auto", "important");
    hub.style.setProperty("top", `${rect.bottom + 10}px`, "important");
    hub.style.setProperty("display", "grid", "important");
  }
}// 1. Rich Emoji Collection (Zero-Lag Scrollable Grid)
const FULL_EMOJI_LIST = [
  "😀","😃","😄","😁","😆","😅","🤣","😂","🙂","🙃","🫠","😉","😊","😇","🥰","😍","🤩","😘","😗","☺️","😚","😙","🥲","😋","😛","😜","🤪","😝","🤑","🤗","🤭","🫢","🫣","🤫","🤔","🫡","🤐","🤨","😐","😑","😶","😏","😒","🙄","😬","😌","😔","😪","🤤","😴","😷","🤒","🤕","🤢","🤮","🤧","🥵","🥶","🥴","😵","🤯","🤠","🥳","🥸","😎","🤓","🧐","😕","😟","🙁","😮","😯","😲","😳","🥺","🥹","😦","😧","😨","😰","😥","😢","😭","😱","😖","😣","😞","😓","😩","😫","🥱","😤","😡","😠","🤬","😈","💀","🤡","👻","👽","🤖","😺","😸","😹","😻","🙈","🙉","🙊",
  "❤️","🩷","🧡","💛","💚","💙","🩵","💜","🤎","🖤","🩶","🤍","💔","❤️‍🔥","❣️","💕","💞","💓","💗","💖","💘","💝","💋","💯","💢","💥","💫","💦","💨","💬","💭","💤",
  "👋","🤚","🖐️","✋","🖖","🫱","🫲","🫳","🫴","👌","🤌","🤏","✌️","🤞","🫰","🤟","🤘","🤙","👈","👉","👆","👇","☝️","🫵","👍","👎","✊","👊","🤛","🤜","👏","🙌","🫶","👐","🤲","🤝","🙏","✍️","💅","🤳","💪","👀","👁️","🧠",
  "🌹","🥀","🌺","🌻","🌼","🌷","🌸","🪷","💐","🌱","🌲","🌳","🌴","🌵","🍀","🍁","🍂","🍃","🌍","🌙","⭐","🌟","✨","⚡","🔥","💧","🌊","🌈","☀️",
  "☕","🍵","🥤","🧃","🍕","🍔","🍟","🌭","🥪","🌮","🌯","🍗","🍖","🎂","🍰","🧁","🍩","🍪","🍫","🍬","🍭","🍎","🥭","🍉","🍇","🍓","🍒","🍌",
  "🚗","🚕","🚌","🏎️","🚓","🚑","🚒","✈️","🚀","🛸","🏠","🕌","🕋","📱","💻","⌚","📷","🎥","🎬","🎧","🎤","🎮","⚽","🏏","🏆","🥇","🎯","🎁","🎈","🎉","🎊","💎","👑","🔑","🔒","🛡️","📌","📎","✂️","✅","☑️","✔️","❌","⚠️","♻️","🇵🇰","🇸🇦","🇦🇪","🇹🇷","🇬🇧","🇺🇸"
];

function renderQuickDrawers() {
  const qr = document.getElementById("quick-replies-drawer");
  const ed = document.getElementById("emoji-drawer");
  if (qr) {
    const list = lang === "en"
      ? ["Assalam-o-Alaikum!", "Wa-Alaikum-Assalam", "Yes, sounds good.", "Busy right now, will talk soon.", "File received, thank you!"]
      : QUICK_TEMPLATES;
    qr.innerHTML = list
      .map((txt) => `<button class="glass-pill-btn gulzar-bidi" style="white-space:nowrap;" onclick="useQuickTemplate('${txt}')">${txt}</button>`)
      .join("");
  }
  if (ed) {
    ed.style.flexWrap = "wrap";
    ed.style.maxHeight = "155px";
    ed.style.overflowY = "auto";
    ed.innerHTML = FULL_EMOJI_LIST.map(
      (em) => `<button class="glass-pill-btn" style="font-size:18px;padding:4px 7px;min-width:34px;" onclick="insertEmoji('${em}')">${em}</button>`
    ).join("");
  }
}

// 2. Translate Header Dropdown Menu & Stories in English/Urdu
const _prevApplyLang = applyLangUI;
applyLangUI = function () {
  _prevApplyLang();
  const isEn = lang === "en";

  const hdrMenuMap = isEn
    ? {
        "گروپ ممبران اور ایڈ": "Group Members & Add",
        "میڈیا اور لنکس والٹ": "Media & Links Vault",
        "چیٹ فولڈر سیٹ کریں": "Set Chat Folder",
        "ان ریڈ نشان لگائیں": "Mark as Unread",
        "چیٹ آرکائیو / اَن آرکائیو": "Archive / Unarchive",
        "چیٹ میں تلاش کریں": "Search in Chat",
        "چیٹ گنتی (Stats)": "Chat Statistics",
        "چیٹ پن / اَن پن": "Pin / Unpin Chat",
        "چیٹ لاک (PIN)": "Lock Chat (PIN)",
        "بیک اپ ڈاؤن لوڈ (.txt)": "Export Chat (.txt)",
        "میسجز صاف کریں": "Clear Messages",
        "پوری چیٹ ڈیلیٹ کریں": "Delete Chat",
      }
    : {
        "Group Members & Add": "گروپ ممبران اور ایڈ",
        "Media & Links Vault": "میڈیا اور لنکس والٹ",
        "Set Chat Folder": "چیٹ فولڈر سیٹ کریں",
        "Mark as Unread": "ان ریڈ نشان لگائیں",
        "Archive / Unarchive": "چیٹ آرکائیو / اَن آرکائیو",
        "Search in Chat": "چیٹ میں تلاش کریں",
        "Chat Statistics": "چیٹ گنتی (Stats)",
        "Pin / Unpin Chat": "چیٹ پن / اَن پن",
        "Lock Chat (PIN)": "چیٹ لاک (PIN)",
        "Export Chat (.txt)": "بیک اپ ڈاؤن لوڈ (.txt)",
        "Clear Messages": "میسجز صاف کریں",
        "Delete Chat": "پوری چیٹ ڈیلیٹ کریں",
      };

  document.querySelectorAll("#header-more-menu .floating-menu-item").forEach((btn) => {
    const txt = btn.innerText.trim();
    if (hdrMenuMap[txt]) btn.innerText = hdrMenuMap[txt];
  });

  renderStoriesStrip();
  renderQuickDrawers();
};

const _origRenderStories = renderStoriesStrip;
renderStoriesStrip = function () {
  _origRenderStories();
  const lbl = document.querySelector(".story-item .story-label");
  if (lbl) lbl.innerText = lang === "en" ? "My Status" : "میرا اسٹیٹس";
};// Snap Header 3-Dots Menu Directly Under the Clicked Button
function toggleHeaderMoreMenu(e) {
  e.stopPropagation();
  const menu = document.getElementById("header-more-menu");
  const isOpen = menu.style.display === "flex";
  closeAllPopups();
  if (!isOpen) {
    const rect = e.currentTarget.getBoundingClientRect();
    const menuW = 225;
    const targetLeft = Math.max(12, Math.min(window.innerWidth - menuW - 12, rect.left + rect.width / 2 - menuW / 2));
    menu.style.setProperty("position", "fixed", "important");
    menu.style.setProperty("z-index", "9999", "important");
    menu.style.setProperty("width", `${menuW}px`, "important");
    menu.style.setProperty("left", `${targetLeft}px`, "important");
    menu.style.setProperty("right", "auto", "important");
    menu.style.setProperty("top", `${rect.bottom + 8}px`, "important");
    menu.style.setProperty("display", "flex", "important");
  }
}// Fix Login Card Autofill Glass Look & PWA Banner Translation
const _finalApplyLang = applyLangUI;
applyLangUI = function () {
  _finalApplyLang();
  const isEn = lang === "en";

  const uInp = document.getElementById("my-username");
  const pInp = document.getElementById("my-password");
  if (uInp) uInp.placeholder = isEn ? "Username (e.g. ameermuslim)" : "یوزر نیم (مثلاً: ameermuslim)";
  if (pInp) pInp.placeholder = isEn ? "Password" : "پاس ورڈ";

  const pwaSpan = document.querySelector("#pwa-install-banner span");
  if (pwaSpan) {
    pwaSpan.innerText = isEn
      ? "Install as a native mobile app (Ultra Low-Data)"
      : "موبائل پر ایپ کی طرح انسٹال کریں (Ultra Low-Data)";
  }
};