{/* <script> */}
      const FIREBASE_BASE =
        "https://itms-chat-default-rtdb.asia-southeast1.firebasedatabase.app";
      const FIREBASE_USERS_URL = `${FIREBASE_BASE}/users.json`;
      const FIREBASE_PROFILES_URL = `${FIREBASE_BASE}/profiles.json`;
      const FIREBASE_ANNOUNCE_URL = `${FIREBASE_BASE}/announcement.json`;
      const FIREBASE_STORIES_URL = `${FIREBASE_BASE}/stories.json`;
      const FIREBASE_SUPPORT_URL = `${FIREBASE_BASE}/supportConfig.json`;

      const ADMIN_USERNAME = "ameermuslim";
      const ADMIN_DEFAULT_PASS = "1234";

      const FIREBASE_SUBADMINS_URL = `${FIREBASE_BASE}/subAdmins.json`;
      let SUB_ADMINS = JSON.parse(
        localStorage.getItem("itms_subadmins_cache") || "{}",
      );

      let SUPPORT_WA_URL =
        localStorage.getItem("itms_wa_url") || "https://wa.me/923401711709";

      let ALLOWED_USERS = {
        ameermuslim: "1234",
        ali: "1234",
        ishaq: "1234",
        waseem: "1234",
      };
      let USER_PROFILES = JSON.parse(
        localStorage.getItem("itms_profiles_cache") || "{}",
      );
      let ALL_STORIES = JSON.parse(
        localStorage.getItem("itms_stories_cache") || "{}",
      );

      let lang = localStorage.getItem("itms_lang") || "ur";
      let currentTheme = localStorage.getItem("itms_theme") || "dark";
      let privacyPrefs = JSON.parse(
        localStorage.getItem("itms_privacy") ||
          '{"showOnline":true,"sound":true,"enterSend":true,"pin":"","dataSaver":true,"readReceipts":true,"voicePreview":true,"fontSize":"14.5px","disappearMs":0,"blurShield":false,"autoTheme":false}',
      );

      let currentUsername = "";
      let activeChat = "";
      let toastTargetChat = "";
      let chatFilter = "all";
      let chatHistory = {};
      let draftsMap = JSON.parse(localStorage.getItem("itms_drafts") || "{}");
      let bytesUsedSession = Number(
        localStorage.getItem("itms_bytes_today") || 0,
      );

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

      /* Voice Changer, Recording Timer & Preview */
      let voiceChangerMode = "normal";
      let pendingVoiceData = null;
      let mediaRecorder = null;
      let audioChunks = [];
      let audioStream = null;
      let recTimerInterval = null;
      let recSeconds = 0;

      /* Calls & High-Volume Audio Synthesizers (0 KB Data) */
      let pc = null;
      let localStream = null;
      let incomingOfferData = null;
      let ringtoneInterval = null;
      let callSecondsInterval = null;
      let callDurationSec = 0;

      const QUICK_TEMPLATES = [
        "السلام علیکم!",
        "وعلیکم السلام",
        "جی بالکل، ٹھیک ہے۔",
        "ابھی مصروف ہوں، تھوڑی دیر میں بات کرتا ہوں۔",
        "فائل موصول ہو گئی ہے، شکریہ!",
      ];
      const QUICK_EMOJIS = [
        "❤️",
        "😂",
        "👍",
        "🙏",
        "🔥",
        "😊",
        "😍",
        "🎉",
        "👏",
        "✅",
        "🤝",
        "🌹",
        "💯",
        "😢",
        "😮",
        "🤔",
      ];

      const texts = {
        ur: {
          title: "ITMS میسنجر",
          sub: "مخصوص یوزر نیم اور پاس ورڈ درج کریں",
          loginBtn: "داخل ہوں",
          checking: "تصدیق ہو رہی ہے...",
          wrongAuth: "یوزر نیم یا پاس ورڈ غلط ہے!",
          searchPh: "ممبر تلاش کریں یا یوزر نیم...",
          connect: "رابطہ",
          noChat: "کوئی چیٹ منتخب نہیں ہے",
          msgPh: "میسج لکھیں یا =250*4",
          send: "بھیجیں",
          unavailable: "یہ ممبر فہرست میں شامل نہیں ہے!",
        },
        en: {
          title: "ITMS Messenger",
          sub: "Enter authorized Username & Password",
          loginBtn: "Login",
          checking: "Verifying...",
          wrongAuth: "Invalid Username or Password!",
          searchPh: "Search or enter username...",
          connect: "Connect",
          noChat: "No chat selected",
          msgPh: "Write message or =250*4",
          send: "Send",
          unavailable: "Member is not in the authorized list!",
        },
      };

      function applyWhatsappLinksUI() {
        const loginLink = document.getElementById("login-wa-direct-link");
        const chatLink = document.getElementById("chat-wa-direct-link");
        const setLink = document.getElementById("settings-wa-direct-link");
        const msgParam =
          "?text=" +
          encodeURIComponent(
            "السلام علیکم امیر مسلم بھائی! مجھے ITMS Messenger کا نیا یوزر نیم اور پاس ورڈ چاہیے۔",
          );
        if (loginLink) loginLink.href = SUPPORT_WA_URL + msgParam;
        if (chatLink) chatLink.href = SUPPORT_WA_URL;
        if (setLink) setLink.href = SUPPORT_WA_URL;
      }

      function triggerHaptic() {
        try {
          if (navigator.vibrate) navigator.vibrate(25);
        } catch (e) {}
      }

      /* HIGH-VOLUME MESSAGE TONE (0 KB DATA — FULL SPEAKER GAIN) */
      function playHighVolumeMsgTone() {
        if (!privacyPrefs.sound) return;
        try {
          const ctx = new (window.AudioContext || window.webkitAudioContext)();
          const now = ctx.currentTime;
          const notes = [1046.5, 1318.5, 1567.98];
          notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(freq, now + idx * 0.08);
            gain.gain.setValueAtTime(0.65, now + idx * 0.08);
            gain.gain.exponentialRampToValueAtTime(
              0.001,
              now + idx * 0.08 + 0.32,
            );
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + idx * 0.08);
            osc.stop(now + idx * 0.08 + 0.32);
          });
        } catch (e) {}
      }

      /* HIGH-VOLUME DUAL-TONE CALL RINGTONE (0 KB DATA) */
      function playRingBursts() {
        if (!privacyPrefs.sound) return;
        try {
          const ctx = new (window.AudioContext || window.webkitAudioContext)();
          const now = ctx.currentTime;
          [0, 0.28].forEach((offset) => {
            const osc1 = ctx.createOscillator();
            const osc2 = ctx.createOscillator();
            const gain = ctx.createGain();
            osc1.type = "sine";
            osc2.type = "triangle";
            osc1.frequency.setValueAtTime(880, now + offset);
            osc2.frequency.setValueAtTime(1174.66, now + offset);
            gain.gain.setValueAtTime(0.75, now + offset);
            gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.22);
            osc1.connect(gain);
            osc2.connect(gain);
            gain.connect(ctx.destination);
            osc1.start(now + offset);
            osc2.start(now + offset);
            osc1.stop(now + offset + 0.22);
            osc2.stop(now + offset + 0.22);
          });
          if (navigator.vibrate) navigator.vibrate([300, 150, 300]);
        } catch (e) {}
      }

      function startIncomingRingtone() {
        stopIncomingRingtone();
        playRingBursts();
        ringtoneInterval = setInterval(playRingBursts, 1500);
      }

      function stopIncomingRingtone() {
        if (ringtoneInterval) {
          clearInterval(ringtoneInterval);
          ringtoneInterval = null;
        }
      }

      function testRingtoneOnce() {
        playRingBursts();
      }

      function showInAppToast(chatId, title, bodyText) {
        toastTargetChat = chatId;
        document.getElementById("toast-avatar").innerHTML =
          renderAvatarContent(chatId);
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
        if (toastTargetChat && chatHistory[toastTargetChat])
          selectChat(toastTargetChat);
      }

      /* Built-In Admin Support Chat */
      function ensureBuiltInChats() {
        if (chatHistory.ameer && !chatHistory[ADMIN_USERNAME]) {
          chatHistory[ADMIN_USERNAME] = chatHistory.ameer;
          delete chatHistory.ameer;
        }
        if (!chatHistory[currentUsername]) {
          chatHistory[currentUsername] = {
            name: currentUsername,
            isSelfNote: true,
            pinned: true,
            msgs: [
              {
                msgId: "note_welcome",
                type: "text",
                content:
                  "یہ آپ کا ذاتی نوٹ پیڈ (Saved Notes) ہے۔ یہاں ضروری لنکس، پاس ورڈز اور میسجز محفوظ رکھیں—اس پر کوئی انٹرنیٹ خرچ نہیں ہوتا۔",
                sender: "me",
                ts: Date.now(),
                status: "seen",
              },
            ],
          };
        }
        if (
          currentUsername !== ADMIN_USERNAME &&
          !chatHistory[ADMIN_USERNAME]
        ) {
          chatHistory[ADMIN_USERNAME] = {
            name: "امیر مسلم (Admin & Support)",
            isAdminSupport: true,
            pinned: true,
            msgs: [
              {
                msgId: "admin_welcome_msg",
                type: "text",
                content:
                  "السلام علیکم! ITMS Messenger میں خوش آمدید۔ میں بانی و ایڈمن امیر مسلم ہوں۔ اگر ایپ میں کوئی بھی مسئلہ آئے تو یہاں میسج کریں یا اوپر واٹس ایپ چیٹ بٹن دبائیں۔",
                sender: "them",
                senderName: ADMIN_USERNAME,
                ts: Date.now(),
              },
            ],
          };
        }
      }

      async function saveAdminWhatsappLink() {
        const val =
          document.getElementById("admin-wa-link-input").value.trim() ||
          "https://wa.me/923401711709";
        SUPPORT_WA_URL = val;
        localStorage.setItem("itms_wa_url", SUPPORT_WA_URL);
        applyWhatsappLinksUI();
        try {
          await fetch(FIREBASE_SUPPORT_URL, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ waUrl: SUPPORT_WA_URL }),
          });
          alert("واٹس ایپ ڈائریکٹ لنک اپ ڈیٹ ہو گیا!");
        } catch (e) {}
      }

      /* 24-Hour Status Stories Engine */
      function renderStoriesStrip() {
        const strip = document.getElementById("stories-strip");
        if (!strip) return;
        const now = Date.now();
        let html = `
          <div class="story-item" onclick="openCreateStoryModal()">
            <div class="story-ring add-ring"><div class="story-inner" style="color:var(--accent)">+</div></div>
            <span class="story-label">میرا اسٹیٹس</span>
          </div>`;
        Object.entries(ALL_STORIES).forEach(([user, st]) => {
          if (!st || now - (st.ts || 0) > 86400000) return;
          const av = USER_PROFILES[user]?.dp
            ? `<img src="${USER_PROFILES[user].dp}">`
            : user.charAt(0).toUpperCase();
          html += `
            <div class="story-item" onclick="viewUserStory('${user}')">
              <div class="story-ring"><div class="story-inner">${av}</div></div>
              <span class="story-label">${user}</span>
            </div>`;
        });
        strip.innerHTML = html;
      }

      function openCreateStoryModal() {
        document.getElementById("story-modal-title").innerText =
          "نیا 24 گھنٹے اسٹیٹس لگائیں";
        document.getElementById("story-viewer-body").style.display = "none";
        document.getElementById("story-creator-body").style.display = "block";
        document.getElementById("new-story-text").value = "";
        document.getElementById("story-modal").style.display = "flex";
      }

      async function publishMyStory() {
        const txt = document.getElementById("new-story-text").value.trim();
        const file = document.getElementById("new-story-img").files[0];
        if (!txt && !file) return alert("اسٹیٹس متن یا تصویر منتخب کریں!");
        let imgData = "";
        if (file) imgData = await compressImage(file, 650, 0.6);
        const storyObj = { text: txt, img: imgData, ts: Date.now() };
        ALL_STORIES[currentUsername] = storyObj;
        localStorage.setItem("itms_stories_cache", JSON.stringify(ALL_STORIES));
        renderStoriesStrip();
        document.getElementById("story-modal").style.display = "none";
        if (window.location.protocol !== "file:" && !isPreviewMode) {
          try {
            await fetch(`${FIREBASE_BASE}/stories/${currentUsername}.json`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(storyObj),
            });
          } catch (e) {}
        }
      }

      function viewUserStory(user) {
        const st = ALL_STORIES[user];
        if (!st) return;
        document.getElementById("story-modal-title").innerText =
          `${user} کا اسٹیٹس`;
        document.getElementById("story-creator-body").style.display = "none";
        document.getElementById("story-viewer-body").style.display = "block";
        const imgEl = document.getElementById("story-view-img");
        if (st.img) {
          imgEl.src = st.img;
          imgEl.style.display = "block";
        } else imgEl.style.display = "none";
        document.getElementById("story-view-text").innerText = st.text || "";
        document.getElementById("story-view-time").innerText =
          `وقت: ${formatTime(st.ts)}`;
        document.getElementById("story-modal").style.display = "flex";
      }

      /* Schedule Message */
      function openScheduleModal() {
        if (!activeChat) return;
        document.getElementById("sched-msg-text").value =
          document.getElementById("msg-input").value;
        document.getElementById("schedule-modal").style.display = "flex";
      }

      function confirmScheduleMessage() {
        const txt = document.getElementById("sched-msg-text").value.trim();
        const sec = Number(
          document.getElementById("sched-delay-sec").value || 10,
        );
        const targetChat = activeChat;
        if (!txt || !targetChat) return;
        document.getElementById("schedule-modal").style.display = "none";
        document.getElementById("msg-input").value = "";
        alert(`میسج شیڈول ہو گیا! ${sec} سیکنڈ بعد خودکار چلا جائے گا۔`);
        setTimeout(() => {
          const prev = activeChat;
          activeChat = targetChat;
          sendPayload({ type: "text", content: txt });
          activeChat = prev;
        }, sec * 1000);
      }

      /* Clipboard Image Paste */
      async function handleClipboardPaste(e) {
        if (!activeChat) return;
        const items = e.clipboardData?.items || [];
        for (const item of items) {
          if (item.type.startsWith("image/")) {
            const file = item.getAsFile();
            if (file) {
              const compressed = await compressImage(file);
              await sendPayload({
                type: "image",
                content: compressed,
                fileName: "pasted_image.webp",
                mediaRevealed: true,
              });
            }
          }
        }
      }

      function zoomFullImage(src) {
        document.getElementById("zoomed-full-img").src = src;
        document.getElementById("image-zoom-modal").style.display = "flex";
      }

      function showChatStatsAlert() {
        const msgs = chatHistory[activeChat]?.msgs || [];
        const imgs = msgs.filter((m) => m.type === "image").length;
        const auds = msgs.filter((m) => m.type === "audio").length;
        alert(
          `چیٹ گنتی (${chatHistory[activeChat]?.name || activeChat}):\n• کل میسجز: ${msgs.length}\n• تصاویر: ${imgs}\n• وائس نوٹس: ${auds}`,
        );
      }

      function cycleVoiceChangerMode() {
        const order = ["normal", "girl", "kid"];
        const labels = { normal: "نارمل", girl: "لڑکی", kid: "بچہ" };
        voiceChangerMode =
          order[(order.indexOf(voiceChangerMode) + 1) % order.length];
        const btn = document.getElementById("voice-mode-btn");
        document.getElementById("voice-mode-label").innerText =
          labels[voiceChangerMode];
        if (voiceChangerMode === "normal") btn.classList.remove("fx-active");
        else btn.classList.add("fx-active");
        triggerHaptic();
      }

      /* Speed-Preserving Pitch Shifter (Normal 1x Speed + Girl/Kid Pitch) */
      async function transformVoicePitch(audioBlob, mode) {
        if (mode === "normal") return audioBlob;
        try {
          const pitchFactor = mode === "girl" ? 1.38 : 1.56;
          const arrayBuf = await audioBlob.arrayBuffer();
          const decodeCtx = new (
            window.AudioContext || window.webkitAudioContext
          )();
          const decoded = await decodeCtx.decodeAudioData(arrayBuf);
          const input = decoded.getChannelData(0);
          const len = input.length;

          const output = new Float32Array(len);
          const grainSize = 2048;
          const hopOut = 512;

          for (let pos = 0; pos < len - grainSize * 2; pos += hopOut) {
            for (let i = 0; i < grainSize; i++) {
              const win = 0.5 * (1 - Math.cos((2 * Math.PI * i) / grainSize));
              const readIdx = pos + i * pitchFactor;
              const idx0 = Math.floor(readIdx);
              const frac = readIdx - idx0;
              if (idx0 + 1 < len) {
                const sample =
                  input[idx0] * (1 - frac) + input[idx0 + 1] * frac;
                output[pos + i] += sample * win * 0.5;
              }
            }
          }

          const offlineCtx = new OfflineAudioContext(
            1,
            len,
            decoded.sampleRate,
          );
          const shiftedBuf = offlineCtx.createBuffer(
            1,
            len,
            decoded.sampleRate,
          );
          shiftedBuf.getChannelData(0).set(output);

          const src = offlineCtx.createBufferSource();
          src.buffer = shiftedBuf;
          src.playbackRate.value = 1.0;

          const highPass = offlineCtx.createBiquadFilter();
          highPass.type = "highpass";
          highPass.frequency.value = mode === "girl" ? 210 : 260;

          const formantBoost = offlineCtx.createBiquadFilter();
          formantBoost.type = "peaking";
          formantBoost.frequency.value = mode === "girl" ? 2800 : 3300;
          formantBoost.Q.value = 1.3;
          formantBoost.gain.value = 6.5;

          src.connect(highPass);
          highPass.connect(formantBoost);
          formantBoost.connect(offlineCtx.destination);
          src.start(0);

          const rendered = await offlineCtx.startRendering();
          return audioBufferToWavBlob(rendered);
        } catch (e) {
          return audioBlob;
        }
      }

      function audioBufferToWavBlob(buffer) {
        const length = buffer.length * 2 + 44;
        const out = new ArrayBuffer(length);
        const view = new DataView(out);
        const sampleRate = buffer.sampleRate;
        let offset = 0;
        function writeString(s) {
          for (let i = 0; i < s.length; i++)
            view.setUint8(offset + i, s.charCodeAt(i));
          offset += s.length;
        }
        writeString("RIFF");
        view.setUint32(offset, length - 8, true);
        offset += 4;
        writeString("WAVE");
        writeString("fmt ");
        view.setUint32(offset, 16, true);
        offset += 4;
        view.setUint16(offset, 1, true);
        offset += 2;
        view.setUint16(offset, 1, true);
        offset += 2;
        view.setUint32(offset, sampleRate, true);
        offset += 4;
        view.setUint32(offset, sampleRate * 2, true);
        offset += 4;
        view.setUint16(offset, 2, true);
        offset += 2;
        view.setUint16(offset, 16, true);
        offset += 2;
        writeString("data");
        view.setUint32(offset, length - offset - 4, true);
        offset += 4;
        const channel = buffer.getChannelData(0);
        for (let i = 0; i < channel.length; i++) {
          const s = Math.max(-1, Math.min(1, channel[i]));
          view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
          offset += 2;
        }
        return new Blob([out], { type: "audio/wav" });
      }

      function discardVoicePreview() {
        pendingVoiceData = null;
        document.getElementById("voice-preview-audio").src = "";
        document.getElementById("voice-preview-bar").style.display = "none";
      }

      async function confirmSendVoicePreview() {
        if (!pendingVoiceData) return;
        const dataToSend = pendingVoiceData;
        discardVoicePreview();
        await sendPayload(dataToSend);
      }

      /* Group Polling */
      function openCreatePollModal() {
        if (!activeChat) return;
        document.getElementById("poll-q-input").value = "";
        document.getElementById("poll-opt-1").value = "";
        document.getElementById("poll-opt-2").value = "";
        document.getElementById("poll-opt-3").value = "";
        document.getElementById("create-poll-modal").style.display = "flex";
      }

      async function sendPollNow() {
        const q = document.getElementById("poll-q-input").value.trim();
        const o1 = document.getElementById("poll-opt-1").value.trim();
        const o2 = document.getElementById("poll-opt-2").value.trim();
        const o3 = document.getElementById("poll-opt-3").value.trim();
        if (!q || !o1 || !o2) return alert("سوال اور کم از کم 2 آپشنز لکھیں!");
        const options = [o1, o2, o3]
          .filter(Boolean)
          .map((txt) => ({ label: txt, voters: [] }));
        document.getElementById("create-poll-modal").style.display = "none";
        await sendPayload({
          type: "poll",
          pollQuestion: q,
          pollOptions: options,
        });
      }

      async function voteOnPoll(msgIdx, optIdx) {
        const msgObj = chatHistory[activeChat]?.msgs[msgIdx];
        if (!msgObj || msgObj.type !== "poll") return;
        msgObj.pollOptions.forEach((opt) => {
          opt.voters = (opt.voters || []).filter((v) => v !== currentUsername);
        });
        msgObj.pollOptions[optIdx].voters.push(currentUsername);
        triggerHaptic();
        await saveHistory();
        renderMessages();
        if (msgObj.msgId) {
          await broadcastToActiveChat({
            kind: "poll-vote",
            targetMsgId: msgObj.msgId,
            optIdx,
            voter: currentUsername,
          });
        }
      }

      /* Unlimited Group Chat */
      async function openCreateGroupModal() {
        await syncUsersFromCloud();
        const box = document.getElementById("group-member-checkboxes");
        box.innerHTML = "";
        const candidates = new Set([
          ...Object.keys(ALLOWED_USERS),
          ...Object.keys(chatHistory),
        ]);
        candidates.delete(currentUsername);
        candidates.forEach((u) => {
          if (u.startsWith("grp_")) return;
          const lbl = document.createElement("label");
          lbl.className = "member-chip-label";
          lbl.innerHTML = `<input type="checkbox" value="${u}" /> <span>${u}</span>`;
          box.appendChild(lbl);
        });
        document.getElementById("new-group-title").value = "";
        document.getElementById("extra-group-member").value = "";
        document.getElementById("create-group-modal").style.display = "flex";
      }

      function addCustomMemberChip() {
        const inp = document.getElementById("extra-group-member");
        const u = inp.value
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, "");
        if (!u || u === currentUsername) return;
        const box = document.getElementById("group-member-checkboxes");
        if (!box.querySelector(`input[value="${u}"]`)) {
          const lbl = document.createElement("label");
          lbl.className = "member-chip-label";
          lbl.innerHTML = `<input type="checkbox" value="${u}" checked /> <span>${u}</span>`;
          box.appendChild(lbl);
        }
        inp.value = "";
      }

      async function createGroupNow() {
        const title = document.getElementById("new-group-title").value.trim();
        if (!title) return alert("گروپ کا نام درج کریں!");
        const selected = Array.from(
          document.querySelectorAll("#group-member-checkboxes input:checked"),
        ).map((cb) => cb.value);
        if (selected.length === 0) return alert("کم از کم 1 ممبر منتخب کریں!");
        const allMembers = Array.from(new Set([currentUsername, ...selected]));
        const groupId =
          "grp_" + Date.now() + "_" + Math.random().toString(36).substr(2, 4);

        chatHistory[groupId] = {
          name: title,
          isGroup: true,
          members: allMembers,
          msgs: [
            {
              msgId: "grp_init_" + Date.now(),
              type: "text",
              content: `${currentUsername} نے "${title}" گروپ بنایا (${allMembers.length} ممبران)`,
              sender: "me",
              senderName: currentUsername,
              ts: Date.now(),
              status: "seen",
            },
          ],
        };
        await saveHistory();
        document.getElementById("create-group-modal").style.display = "none";
        renderContacts();
        selectChat(groupId);

        for (const member of allMembers) {
          if (member !== currentUsername) {
            await pushToUserInbox(member, {
              kind: "group-sync",
              groupId,
              groupName: title,
              members: allMembers,
              text: `${currentUsername} نے آپ کو "${title}" گروپ میں شامل کیا`,
            });
          }
        }
      }

      function openGroupInfoModal() {
        const chat = chatHistory[activeChat];
        if (!chat || !chat.isGroup) return;
        document.getElementById("grp-info-title").innerText =
          `${chat.name} (${chat.members.length} ممبران)`;
        const list = document.getElementById("grp-current-members-list");
        list.innerHTML = chat.members
          .map(
            (m) => `
          <div class="admin-user-row">
            <strong style="color:var(--accent)">${m} ${m === currentUsername ? "(آپ)" : ""}</strong>
            <span style="font-size:11.5px; color:var(--text-secondary)">${USER_PROFILES[m]?.bio || "ITMS Member"}</span>
          </div>`,
          )
          .join("");
        document.getElementById("group-info-modal").style.display = "flex";
      }

      async function addMoreMemberToActiveGroup() {
        const chat = chatHistory[activeChat];
        if (!chat || !chat.isGroup) return;
        const inp = document.getElementById("add-more-grp-user");
        const newU = inp.value
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, "");
        if (!newU) return;
        if (!chat.members.includes(newU)) {
          chat.members.push(newU);
          await saveHistory();
          openGroupInfoModal();
          selectChat(activeChat);
          for (const member of chat.members) {
            if (member !== currentUsername) {
              await pushToUserInbox(member, {
                kind: "group-sync",
                groupId: activeChat,
                groupName: chat.name,
                members: chat.members,
                text: `${currentUsername} نے ${newU} کو گروپ میں شامل کیا`,
              });
            }
          }
        }
        inp.value = "";
      }

      function closeAllPopups() {
        document.getElementById("reaction-picker").style.display = "none";
        document.getElementById("header-more-menu").style.display = "none";
        document.getElementById("attach-plus-menu").style.display = "none";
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

      function trackDataBytes(strOrObj) {
        try {
          const len =
            typeof strOrObj === "string"
              ? strOrObj.length
              : JSON.stringify(strOrObj).length;
          bytesUsedSession += len;
          localStorage.setItem("itms_bytes_today", String(bytesUsedSession));
        } catch (e) {}
      }

      function getTickSvg(status) {
        if (status === "seen") {
          return `<span class="msg-ticks seen"><svg width="16" height="11" viewBox="0 0 18 12" fill="none" stroke="currentColor" stroke-width="1.9"><polyline points="1 6.5 4.5 10 11.5 2"/><polyline points="6.5 6.5 10 10 17 2"/></svg></span>`;
        }
        if (status === "delivered") {
          return `<span class="msg-ticks"><svg width="16" height="11" viewBox="0 0 18 12" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="1 6.5 4.5 10 11.5 2"/><polyline points="6.5 6.5 10 10 17 2"/></svg></span>`;
        }
        return `<span class="msg-ticks"><svg width="12" height="11" viewBox="0 0 14 12" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="1.5 6.5 5 10 12.5 2"/></svg></span>`;
      }

      function setTheme(themeName) {
        currentTheme = themeName;
        if (themeName === "dark")
          document.documentElement.removeAttribute("data-theme");
        else document.documentElement.setAttribute("data-theme", themeName);
        localStorage.setItem("itms_theme", themeName);
        document
          .querySelectorAll(".theme-chip")
          .forEach((el) => el.classList.remove("active-theme"));
        const chip = document.getElementById("th-" + themeName);
        if (chip) chip.classList.add("active-theme");
      }
      setTheme(currentTheme);

      function setCustomAccent(c1, c2) {
        document.documentElement.style.setProperty("--accent", c1);
        document.documentElement.style.setProperty(
          "--accent-grad",
          `linear-gradient(135deg, ${c1} 0%, ${c2} 100%)`,
        );
        localStorage.setItem("itms_custom_accent", JSON.stringify({ c1, c2 }));
      }

      function cycleTheme() {
        const order = ["dark", "light", "emerald", "amoled"];
        setTheme(order[(order.indexOf(currentTheme) + 1) % order.length]);
      }

      function applyWallpaperFromStorage() {
        const wp = localStorage.getItem("itms_wallpaper");
        const layer = document.getElementById("chat-wallpaper-layer");
        if (layer) layer.style.backgroundImage = wp ? `url(${wp})` : "none";
      }

      function handleWallpaperUpload(event) {
        const file = event.target.files[0];
        if (!file) return;
        compressImage(file, 720, 0.6).then((dataUrl) => {
          localStorage.setItem("itms_wallpaper", dataUrl);
          applyWallpaperFromStorage();
        });
        event.target.value = "";
      }

      function removeWallpaper() {
        localStorage.removeItem("itms_wallpaper");
        applyWallpaperFromStorage();
      }

      function isUserOnline(username) {
        const lastSeen = USER_PROFILES[username]?.lastSeen || 0;
        return Date.now() - lastSeen < 90000;
      }

      function renderAvatarContent(username) {
        if (!username) return "?";
        if (chatHistory[username]?.isGroup) {
          return `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`;
        }
        if (username === currentUsername) {
          return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`;
        }
        const dp = USER_PROFILES[username]?.dp;
        if (dp) return `<img src="${dp}" alt="${username}">`;
        if (username === ADMIN_USERNAME)
          return `<img src="images/itms.png" alt="Admin" onerror="this.style.display='none'; this.parentElement.innerText='A';">`;
        return username.charAt(0).toUpperCase();
      }

      function refreshAllAvatars() {
        if (currentUsername) {
          const myDp = USER_PROFILES[currentUsername]?.dp;
          document.getElementById("my-avatar").innerHTML = myDp
            ? `<img src="${myDp}">`
            : currentUsername.charAt(0).toUpperCase();
          const sp = document.getElementById("settings-dp-preview");
          if (sp)
            sp.innerHTML = myDp
              ? `<img src="${myDp}">`
              : currentUsername.charAt(0).toUpperCase();
          const bio =
            USER_PROFILES[currentUsername]?.bio || "Available • 3D Glass";
          document.getElementById("my-bio-preview").innerText = bio;
        }
        if (activeChat)
          document.getElementById("chat-avatar").innerHTML =
            renderAvatarContent(activeChat);
        renderStoriesStrip();
        renderContacts();
      }

      async function pingPresenceAndSyncProfiles() {
        if (window.location.protocol === "file:" || isPreviewMode) return;
        try {
          if (currentUsername) {
            await fetch(
              `${FIREBASE_BASE}/profiles/${currentUsername}/lastSeen.json`,
              {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(Date.now()),
              },
            );
            const res = await fetch(FIREBASE_PROFILES_URL);
            const data = await res.json();
            if (data && typeof data === "object") {
              trackDataBytes(data);
              if (data.ameer && !data.ameermuslim)
                data.ameermuslim = data.ameer;
              USER_PROFILES = data;
              localStorage.setItem(
                "itms_profiles_cache",
                JSON.stringify(USER_PROFILES),
              );
              refreshAllAvatars();
              if (activeChat) selectChatSubtitle(activeChat);
            }
            const stRes = await fetch(FIREBASE_STORIES_URL);
            const stData = await stRes.json();
            if (stData && typeof stData === "object") {
              ALL_STORIES = stData;
              localStorage.setItem(
                "itms_stories_cache",
                JSON.stringify(ALL_STORIES),
              );
              renderStoriesStrip();
            }
            const annRes = await fetch(FIREBASE_ANNOUNCE_URL);
            const ann = await annRes.json();
            if (ann && ann.text) {
              const bar = document.getElementById("global-announcement");
              document.getElementById("announcement-text").innerText = ann.text;
              bar.style.display = "flex";
            }
          }
          const supRes = await fetch(FIREBASE_SUPPORT_URL);
          const supData = await supRes.json();
          if (supData && supData.waUrl) {
            SUPPORT_WA_URL = supData.waUrl;
            localStorage.setItem("itms_wa_url", SUPPORT_WA_URL);
            applyWhatsappLinksUI();
          }
        } catch (e) {}
      }

      function cropSquareDp(file) {
        return new Promise((resolve) => {
          const img = new Image();
          const url = URL.createObjectURL(file);
          img.onload = () => {
            const size = 130;
            const canvas = document.createElement("canvas");
            canvas.width = size;
            canvas.height = size;
            const minSide = Math.min(img.width, img.height);
            canvas
              .getContext("2d")
              .drawImage(
                img,
                (img.width - minSide) / 2,
                (img.height - minSide) / 2,
                minSide,
                minSide,
                0,
                0,
                size,
                size,
              );
            URL.revokeObjectURL(url);
            resolve(canvas.toDataURL("image/webp", 0.68));
          };
          img.src = url;
        });
      }

      async function handleDpUpload(event) {
        const file = event.target.files[0];
        if (!file || !currentUsername) return;
        const dpDataUrl = await cropSquareDp(file);
        if (!USER_PROFILES[currentUsername])
          USER_PROFILES[currentUsername] = {};
        USER_PROFILES[currentUsername].dp = dpDataUrl;
        localStorage.setItem(
          "itms_profiles_cache",
          JSON.stringify(USER_PROFILES),
        );
        refreshAllAvatars();
        if (window.location.protocol !== "file:" && !isPreviewMode) {
          try {
            await fetch(
              `${FIREBASE_BASE}/profiles/${currentUsername}/dp.json`,
              {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(dpDataUrl),
              },
            );
          } catch (e) {}
        }
        event.target.value = "";
      }

      async function removeMyDp() {
        if (!currentUsername) return;
        if (USER_PROFILES[currentUsername])
          delete USER_PROFILES[currentUsername].dp;
        localStorage.setItem(
          "itms_profiles_cache",
          JSON.stringify(USER_PROFILES),
        );
        refreshAllAvatars();
        if (window.location.protocol !== "file:" && !isPreviewMode) {
          try {
            await fetch(
              `${FIREBASE_BASE}/profiles/${currentUsername}/dp.json`,
              { method: "DELETE" },
            );
          } catch (e) {}
        }
      }

      async function saveMyBio() {
        const bioVal =
          document.getElementById("my-bio-input").value.trim() || "Available";
        if (!USER_PROFILES[currentUsername])
          USER_PROFILES[currentUsername] = {};
        USER_PROFILES[currentUsername].bio = bioVal;
        localStorage.setItem(
          "itms_profiles_cache",
          JSON.stringify(USER_PROFILES),
        );
        refreshAllAvatars();
        if (window.location.protocol !== "file:" && !isPreviewMode) {
          try {
            await fetch(
              `${FIREBASE_BASE}/profiles/${currentUsername}/bio.json`,
              {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(bioVal),
              },
            );
          } catch (e) {}
        }
      }

      function openDB() {
        return new Promise((resolve, reject) => {
          const req = indexedDB.open("ITMS_Messenger_DB", 1);
          req.onupgradeneeded = (e) => {
            if (!e.target.result.objectStoreNames.contains("chats"))
              e.target.result.createObjectStore("chats");
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      }

      async function loadHistoryFromDB() {
        try {
          const db = await openDB();
          return new Promise((resolve) => {
            const store = db
              .transaction("chats", "readonly")
              .objectStore("chats");
            const req = store.get("history_" + currentUsername);
            req.onsuccess = () => {
              if (req.result && Object.keys(req.result).length > 0)
                return resolve(req.result);
              if (currentUsername === ADMIN_USERNAME) {
                const legacyReq = store.get("history_ameer");
                legacyReq.onsuccess = () => resolve(legacyReq.result || {});
                legacyReq.onerror = () => resolve({});
              } else resolve({});
            };
            req.onerror = () => resolve({});
          });
        } catch (e) {
          return {};
        }
      }

      async function saveHistory() {
        const now = Date.now();
        const ttl = Number(privacyPrefs.disappearMs || 0);
        Object.keys(chatHistory).forEach((u) => {
          if (chatHistory[u].msgs) {
            if (ttl > 0 && u !== currentUsername) {
              chatHistory[u].msgs = chatHistory[u].msgs.filter(
                (m) => now - (m.ts || now) < ttl,
              );
            }
            if (chatHistory[u].msgs.length > 120)
              chatHistory[u].msgs = chatHistory[u].msgs.slice(-120);
          }
        });
        try {
          const db = await openDB();
          db.transaction("chats", "readwrite")
            .objectStore("chats")
            .put(chatHistory, "history_" + currentUsername);
        } catch (e) {}
      }

      async function syncUsersFromCloud() {
        if (window.location.protocol === "file:") return;
        try {
          const res = await fetch(FIREBASE_USERS_URL);
          const data = await res.json();
          if (
            data &&
            typeof data === "object" &&
            Object.keys(data).length > 0
          ) {
            if (data.ameer) {
              if (!data[ADMIN_USERNAME]) data[ADMIN_USERNAME] = data.ameer;
              delete data.ameer;
              ALLOWED_USERS = data;
              await saveUsersToCloud();
            } else {
              ALLOWED_USERS = data;
            }
          } else {
            ALLOWED_USERS = {
              [ADMIN_USERNAME]: ADMIN_DEFAULT_PASS,
              ali: "1234",
            };
            await saveUsersToCloud();
          }
        } catch (e) {}
      }

      async function saveUsersToCloud() {
        const syncEl = document.getElementById("admin-sync-status");
        if (syncEl) syncEl.innerText = "محفوظ ہو رہا ہے...";
        try {
          await fetch(FIREBASE_USERS_URL, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(ALLOWED_USERS),
          });
          if (syncEl) {
            syncEl.innerText = "محفوظ ہو گیا!";
            setTimeout(() => {
              syncEl.innerText = "";
            }, 2200);
          }
        } catch (e) {}
      }

      window.addEventListener("blur", () => {
        if (privacyPrefs.blurShield)
          document.body.classList.add("privacy-shield-active");
      });
      window.addEventListener("focus", () => {
        document.body.classList.remove("privacy-shield-active");
      });

      window.onload = async () => {
        applyLangUI();
        applyWhatsappLinksUI();
        applyWallpaperFromStorage();
        document.documentElement.style.setProperty(
          "--msg-font-size",
          privacyPrefs.fontSize || "14.5px",
        );
        const savedAcc = JSON.parse(
          localStorage.getItem("itms_custom_accent") || "null",
        );
        if (savedAcc) setCustomAccent(savedAcc.c1, savedAcc.c2);

        if (privacyPrefs.autoTheme) {
          const hr = new Date().getHours();
          setTheme(hr >= 19 || hr < 7 ? "dark" : "light");
        }

        initQuickDrawers();
        if (privacyPrefs.pin)
          document.getElementById("pin-lock-screen").style.display = "flex";
        if (window.location.protocol !== "file:") {
          document.getElementById("demo-btn").style.display = "none";
          await pingPresenceAndSyncProfiles();
          await syncUsersFromCloud();
          let savedUser = localStorage.getItem("itms_saved_user");
          const savedPass = localStorage.getItem("itms_saved_pass");
          if (savedUser === "ameer") {
            savedUser = ADMIN_USERNAME;
            localStorage.setItem("itms_saved_user", ADMIN_USERNAME);
          }
          if (
            savedUser &&
            savedPass &&
            ALLOWED_USERS[savedUser] === savedPass
          ) {
            document.getElementById("my-username").value = savedUser;
            document.getElementById("my-password").value = savedPass;
            startApp();
          }
        }
      };

      function initQuickDrawers() {
        const qr = document.getElementById("quick-replies-drawer");
        qr.innerHTML = QUICK_TEMPLATES.map(
          (t) =>
            `<button class="glass-pill-btn" onclick="insertQuickReply('${t}')">${t}</button>`,
        ).join("");
        const ed = document.getElementById("emoji-drawer");
        ed.innerHTML = QUICK_EMOJIS.map(
          (em) =>
            `<button class="react-emoji-btn" onclick="insertEmoji('${em}')">${em}</button>`,
        ).join("");
      }

      function toggleQuickReplies() {
        const el = document.getElementById("quick-replies-drawer");
        document.getElementById("emoji-drawer").style.display = "none";
        el.style.display = el.style.display === "flex" ? "none" : "flex";
      }
      function toggleEmojiDrawer() {
        const el = document.getElementById("emoji-drawer");
        document.getElementById("quick-replies-drawer").style.display = "none";
        el.style.display = el.style.display === "flex" ? "none" : "flex";
      }
      function insertQuickReply(txt) {
        const inp = document.getElementById("msg-input");
        inp.value = txt;
        document.getElementById("quick-replies-drawer").style.display = "none";
        inp.focus();
      }
      function insertEmoji(em) {
        const inp = document.getElementById("msg-input");
        inp.value += em;
        inp.focus();
      }

      function verifyAppPin() {
        const val = document.getElementById("unlock-pin-input").value.trim();
        if (val === privacyPrefs.pin) {
          document.getElementById("pin-lock-screen").style.display = "none";
          document.getElementById("unlock-pin-input").value = "";
        } else {
          document.getElementById("pin-error").innerText = "غلط PIN کوڈ!";
        }
      }

      function applyLangUI() {
        document.getElementById("txt-title").innerText = texts[lang].title;
        document.getElementById("txt-sub").innerText = texts[lang].sub;
        document.getElementById("txt-login-btn").innerText =
          texts[lang].loginBtn;
        document.getElementById("target-username").placeholder =
          texts[lang].searchPh;
        document.getElementById("txt-connect").innerText = texts[lang].connect;
        if (!activeChat)
          document.getElementById("chat-with").innerText = texts[lang].noChat;
        document.getElementById("msg-input").placeholder = texts[lang].msgPh;
        document.getElementById("txt-send").innerText = texts[lang].send;
      }

      function toggleLang() {
        lang = lang === "ur" ? "en" : "ur";
        localStorage.setItem("itms_lang", lang);
        applyLangUI();
      }

      function launchInstantPreview() {
        isPreviewMode = true;
        currentUsername = "ali";
        USER_PROFILES[ADMIN_USERNAME] = {
          lastSeen: Date.now(),
          bio: "بانی و ایڈمن ITMS",
        };
        ensureBuiltInChats();
        document.getElementById("login-screen").style.display = "none";
        document.getElementById("app-wrapper").style.display = "flex";
        document.getElementById("display-my-id").innerText = currentUsername;
        refreshAllAvatars();
        selectChat(ADMIN_USERNAME);
      }

      async function startApp() {
        const rawUser = document
          .getElementById("my-username")
          .value.trim()
          .toLowerCase();
        const rawPass = document.getElementById("my-password").value.trim();
        const statusEl = document.getElementById("login-status");
        const btn = document.getElementById("txt-login-btn");

        if (!rawUser || !rawPass) {
          statusEl.innerText = texts[lang].wrongAuth;
          return;
        }
        btn.disabled = true;
        statusEl.innerText = texts[lang].checking;
        await syncUsersFromCloud();

        if (!ALLOWED_USERS[rawUser] || ALLOWED_USERS[rawUser] !== rawPass) {
          btn.disabled = false;
          statusEl.innerText = texts[lang].wrongAuth;
          return;
        }

        localStorage.setItem("itms_saved_user", rawUser);
        localStorage.setItem("itms_saved_pass", rawPass);
        currentUsername = rawUser;
        chatHistory = await loadHistoryFromDB();
        ensureBuiltInChats();
        await saveHistory();

        Object.values(chatHistory).forEach((c) =>
          (c.msgs || []).forEach((m) => {
            if (m.msgId) processedIds.add(m.msgId);
          }),
        );

        document.getElementById("login-screen").style.display = "none";
        document.getElementById("app-wrapper").style.display = "flex";
        document.getElementById("display-my-id").innerText = rawUser;
        // if (rawUser === ADMIN_USERNAME)
        //   document.getElementById("admin-open-btn").style.display =
        //     "inline-flex";

        await syncSubAdminsFromCloud();
        if (rawUser === ADMIN_USERNAME || SUB_ADMINS[rawUser]) {
          document.getElementById("admin-open-btn").style.display =
            "inline-flex";
        }

        btn.disabled = false;
        statusEl.innerText = "";
        await pingPresenceAndSyncProfiles();
        refreshAllAvatars();

        if (window.location.protocol !== "file:") {
          inboxLoop();
          setInterval(pingPresenceAndSyncProfiles, 35000);
        }
      }

      async function inboxLoop() {
        while (currentUsername && !isPreviewMode) {
          await checkFirebaseInbox();
          const delay =
            privacyPrefs.dataSaver !== false
              ? document.hidden
                ? 11000
                : 2500
              : 1800;
          await new Promise((r) => setTimeout(r, delay));
        }
      }

      async function checkFirebaseInbox() {
        if (!currentUsername || isCheckingInbox) return;
        isCheckingInbox = true;
        try {
          const res = await fetch(
            `${FIREBASE_BASE}/inbox/${currentUsername}.json`,
          );
          const data = await res.json();
          if (!data) {
            isCheckingInbox = false;
            return;
          }
          trackDataBytes(data);

          let updated = false;
          for (const [firebaseKey, item] of Object.entries(data)) {
            await fetch(
              `${FIREBASE_BASE}/inbox/${currentUsername}/${firebaseKey}.json`,
              { method: "DELETE" },
            );
            const uniqueKey = item.msgId || firebaseKey;
            if (processedIds.has(uniqueKey)) continue;
            processedIds.add(uniqueKey);

            const from = item.from;
            if (item.kind === "group-sync") {
              const gid = item.groupId;
              if (!chatHistory[gid]) {
                chatHistory[gid] = {
                  name: item.groupName,
                  isGroup: true,
                  members: item.members || [],
                  msgs: [],
                  unread: 1,
                };
              } else {
                chatHistory[gid].name = item.groupName;
                chatHistory[gid].members =
                  item.members || chatHistory[gid].members;
              }
              chatHistory[gid].msgs.push({
                msgId: uniqueKey,
                type: "text",
                content: item.text,
                sender: "them",
                senderName: from,
                ts: item.time || Date.now(),
              });
              updated = true;
              playHighVolumeMsgTone();
              showInAppToast(gid, item.groupName, item.text);
            } else if (item.kind === "msg") {
              const chatKey = item.groupId || from;
              if (!chatHistory[chatKey]) {
                chatHistory[chatKey] = item.groupId
                  ? {
                      name: item.groupName || "Group",
                      isGroup: true,
                      members: item.members || [currentUsername, from],
                      msgs: [],
                      unread: 0,
                    }
                  : { name: from, msgs: [], unread: 0 };
              }
              if (item.groupId && item.members)
                chatHistory[chatKey].members = item.members;

              const isChatOpen = activeChat === chatKey && !document.hidden;
              if (!isChatOpen) {
                chatHistory[chatKey].unread =
                  (chatHistory[chatKey].unread || 0) + 1;
                const toastSnippet =
                  item.type === "text" ? item.content : `[${item.type}]`;
                showInAppToast(chatKey, item.groupName || from, toastSnippet);
              }
              chatHistory[chatKey].msgs.push({
                msgId: uniqueKey,
                type: item.type,
                content: item.content,
                fileName: item.fileName,
                voiceFx: item.voiceFx || "",
                pollQuestion: item.pollQuestion || "",
                pollOptions: item.pollOptions || [],
                replyTo: item.replyTo || null,
                viewOnce: item.viewOnce || false,
                opened: false,
                mediaRevealed: privacyPrefs.dataSaver === false,
                sender: "them",
                senderName: from,
                ts: item.time || Date.now(),
                seenSent: isChatOpen,
              });
              updated = true;
              playHighVolumeMsgTone();
              if (!item.groupId) {
                const receipt =
                  isChatOpen && privacyPrefs.readReceipts !== false
                    ? "seen"
                    : "delivered";
                pushToUserInbox(from, {
                  kind: "receipt",
                  targetMsgId: uniqueKey,
                  status: receipt,
                });
              }
            } else if (item.kind === "poll-vote") {
              const chatKey = item.groupId || from;
              const target = chatHistory[chatKey]?.msgs?.find(
                (m) => m.msgId === item.targetMsgId,
              );
              if (
                target &&
                target.type === "poll" &&
                target.pollOptions[item.optIdx]
              ) {
                target.pollOptions.forEach((opt) => {
                  opt.voters = (opt.voters || []).filter(
                    (v) => v !== item.voter,
                  );
                });
                target.pollOptions[item.optIdx].voters.push(item.voter);
                updated = true;
              }
            } else if (item.kind === "receipt") {
              const target = chatHistory[from]?.msgs?.find(
                (m) => m.msgId === item.targetMsgId,
              );
              if (target && target.status !== "seen") {
                target.status = item.status;
                updated = true;
              }
            } else if (item.kind === "reaction") {
              const chatKey = item.groupId || from;
              const target = chatHistory[chatKey]?.msgs?.find(
                (m) => m.msgId === item.targetMsgId,
              );
              if (target) {
                target.reaction = item.emoji;
                updated = true;
              }
            } else if (item.kind === "edit") {
              const chatKey = item.groupId || from;
              const target = chatHistory[chatKey]?.msgs?.find(
                (m) => m.msgId === item.targetMsgId,
              );
              if (target) {
                target.content = item.newText;
                target.edited = true;
                updated = true;
              }
            } else if (item.kind === "del-all") {
              const chatKey = item.groupId || from;
              const target = chatHistory[chatKey]?.msgs?.find(
                (m) => m.msgId === item.targetMsgId,
              );
              if (target) {
                target.deleted = true;
                target.type = "text";
                target.content = "یہ میسج ڈیلیٹ کر دیا گیا ہے";
                updated = true;
              }
            } else if (
              item.kind === "typing" &&
              activeChat === (item.groupId || from)
            ) {
              const sub = document.getElementById("chat-subtitle");
              sub.innerText = item.groupId ? `${from} typing...` : "typing...";
              sub.style.color = "var(--success)";
              clearTimeout(typingResetTimer);
              typingResetTimer = setTimeout(() => {
                if (activeChat) selectChatSubtitle(activeChat);
              }, 3200);
            } else if (item.kind === "call-offer") {
              incomingOfferData = item;
              document.getElementById("caller-name").innerText = item.from;
              document.getElementById("incoming-call-modal").style.display =
                "flex";
              startIncomingRingtone();
            } else if (item.kind === "call-answer" && pc) {
              stopIncomingRingtone();
              pc.setRemoteDescription(new RTCSessionDescription(item.sdp));
              startCallDurationTimer();
            } else if (item.kind === "call-end") {
              stopIncomingRingtone();
              if (!chatHistory[from])
                chatHistory[from] = { name: from, msgs: [] };
              chatHistory[from].msgs.push({
                msgId: "missed_" + Date.now(),
                type: "text",
                content: "مسڈ کال / کال کٹ گئی (Missed Call)",
                sender: "them",
                ts: Date.now(),
              });
              updated = true;
              endCall(false);
            }
          }

          if (updated) {
            await saveHistory();
            renderContacts();
            if (activeChat) renderMessages();
          }
        } catch (e) {}
        isCheckingInbox = false;
      }

      async function pushToUserInbox(targetUser, payload) {
        if (
          window.location.protocol === "file:" ||
          isPreviewMode ||
          targetUser === currentUsername
        )
          return payload.msgId || "";
        const msgId =
          payload.msgId ||
          currentUsername +
            "_" +
            Date.now() +
            "_" +
            Math.random().toString(36).substr(2, 5);
        const bodyObj = {
          ...payload,
          msgId,
          from: currentUsername,
          time: Date.now(),
        };
        trackDataBytes(bodyObj);
        await fetch(`${FIREBASE_BASE}/inbox/${targetUser}.json`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bodyObj),
        });
        return msgId;
      }

      async function broadcastToActiveChat(payload) {
        const chat = chatHistory[activeChat];
        if (!chat) return;
        if (chat.isGroup && Array.isArray(chat.members)) {
          for (const m of chat.members) {
            if (m !== currentUsername) {
              await pushToUserInbox(m, {
                ...payload,
                groupId: activeChat,
                groupName: chat.name,
                members: chat.members,
              });
            }
          }
        } else if (activeChat !== currentUsername) {
          await pushToUserInbox(activeChat, payload);
        }
      }

      function onMessageInputChange() {
        const val = document.getElementById("msg-input").value;
        if (activeChat) {
          draftsMap[activeChat] = val;
          localStorage.setItem("itms_drafts", JSON.stringify(draftsMap));
        }
        /* Quick Calculator (=250*4) */
        const calcBar = document.getElementById("calc-preview-bar");
        if (val.startsWith("=") && val.length > 1) {
          const expr = val.slice(1).replace(/[^0-9+\-*/().% ]/g, "");
          try {
            const res = Function('"use strict";return (' + expr + ")")();
            if (typeof res === "number" && !isNaN(res)) {
              calcPendingResult = `${expr} = ${res}`;
              document.getElementById("calc-result-text").innerText =
                `حساب: ${calcPendingResult}`;
              calcBar.style.display = "flex";
            }
          } catch (e) {
            calcBar.style.display = "none";
          }
        } else {
          calcBar.style.display = "none";
        }

        if (!activeChat || isPreviewMode || activeChat === currentUsername)
          return;
        const now = Date.now();
        if (now - lastTypingSent > 2600) {
          lastTypingSent = now;
          broadcastToActiveChat({ kind: "typing" });
        }
      }

      function insertCalcResult() {
        if (!calcPendingResult) return;
        document.getElementById("msg-input").value = calcPendingResult;
        document.getElementById("calc-preview-bar").style.display = "none";
      }

      async function markActiveChatAsSeen() {
        if (!activeChat || !chatHistory[activeChat]?.msgs) return;
        chatHistory[activeChat].unread = 0;
        if (
          privacyPrefs.readReceipts === false ||
          activeChat === currentUsername ||
          chatHistory[activeChat].isGroup
        )
          return;
        let changed = false;
        for (const m of chatHistory[activeChat].msgs) {
          if (m.sender === "them" && !m.seenSent && m.msgId) {
            m.seenSent = true;
            changed = true;
            pushToUserInbox(activeChat, {
              kind: "receipt",
              targetMsgId: m.msgId,
              status: "seen",
            });
          }
        }
        if (changed) await saveHistory();
      }

      function handleBubbleClick(event, index) {
        event.stopPropagation();
        const now = Date.now();
        if (lastClickMsgIdx === index && now - lastClickTime < 320) {
          lastClickTime = 0;
          selectedMsgIndex = index;
          triggerHaptic();
          applyReaction("❤️");
          return;
        }
        lastClickTime = now;
        lastClickMsgIdx = index;
        openReactionPicker(event, index);
      }

      function openReactionPicker(event, index) {
        closeAllPopups();
        selectedMsgIndex = index;
        const msgObj = chatHistory[activeChat]?.msgs[index];
        document.getElementById("ctx-edit-btn").style.display =
          msgObj &&
          msgObj.sender === "me" &&
          msgObj.type === "text" &&
          !msgObj.deleted
            ? "flex"
            : "none";
        document.getElementById("ctx-del-all-btn").style.display =
          msgObj && msgObj.sender === "me" && !msgObj.deleted ? "flex" : "none";

        const picker = document.getElementById("reaction-picker");
        picker.style.display = "flex";
        const x = Math.min(
          window.innerWidth - 290,
          Math.max(12, event.clientX - 130),
        );
        const y = Math.min(
          window.innerHeight - 210,
          Math.max(16, event.clientY - 60),
        );
        picker.style.left = x + "px";
        picker.style.top = y + "px";
      }

      async function applyReaction(emoji) {
        const msgObj = chatHistory[activeChat]?.msgs[selectedMsgIndex];
        if (!msgObj) return;
        msgObj.reaction = msgObj.reaction === emoji ? "" : emoji;
        closeAllPopups();
        await saveHistory();
        renderMessages();
        if (msgObj.msgId)
          await broadcastToActiveChat({
            kind: "reaction",
            targetMsgId: msgObj.msgId,
            emoji: msgObj.reaction,
          });
      }

      function copySelectedMessage() {
        const msgObj = chatHistory[activeChat]?.msgs[selectedMsgIndex];
        if (msgObj && msgObj.type === "text")
          navigator.clipboard.writeText(msgObj.content);
        closeAllPopups();
      }

      function triggerReplyMessage() {
        const msgObj = chatHistory[activeChat]?.msgs[selectedMsgIndex];
        closeAllPopups();
        if (!msgObj) return;
        activeReplyQuote =
          msgObj.type === "text"
            ? msgObj.content
            : `[${msgObj.type.toUpperCase()}]`;
        document.getElementById("reply-preview-text").innerText =
          activeReplyQuote;
        document.getElementById("reply-preview-bar").style.display = "flex";
        document.getElementById("msg-input").focus();
      }

      function cancelReplyMode() {
        activeReplyQuote = null;
        document.getElementById("reply-preview-bar").style.display = "none";
      }

      async function triggerEditMessage() {
        const msgObj = chatHistory[activeChat]?.msgs[selectedMsgIndex];
        closeAllPopups();
        if (!msgObj || msgObj.sender !== "me" || msgObj.type !== "text") return;
        const edited = prompt("میسج ایڈٹ کریں:", msgObj.content);
        if (edited && edited.trim() && edited.trim() !== msgObj.content) {
          msgObj.content = edited.trim();
          msgObj.edited = true;
          await saveHistory();
          renderMessages();
          renderContacts();
          if (msgObj.msgId)
            await broadcastToActiveChat({
              kind: "edit",
              targetMsgId: msgObj.msgId,
              newText: msgObj.content,
            });
        }
      }

      async function deleteForEveryone() {
        const msgObj = chatHistory[activeChat]?.msgs[selectedMsgIndex];
        closeAllPopups();
        if (!msgObj || msgObj.sender !== "me") return;
        msgObj.deleted = true;
        msgObj.type = "text";
        msgObj.content = "آپ نے یہ میسج ڈیلیٹ کر دیا";
        await saveHistory();
        renderMessages();
        renderContacts();
        if (msgObj.msgId)
          await broadcastToActiveChat({
            kind: "del-all",
            targetMsgId: msgObj.msgId,
          });
      }

      async function triggerForwardMessage() {
        const msgObj = chatHistory[activeChat]?.msgs[selectedMsgIndex];
        closeAllPopups();
        if (!msgObj) return;
        const target = prompt("کس ممبر کو فارورڈ کرنا ہے؟ (یوزر نیم لکھیں):");
        if (!target) return;
        const cleanTarget = target.trim().toLowerCase();
        if (!chatHistory[cleanTarget])
          chatHistory[cleanTarget] = { name: cleanTarget, msgs: [] };
        const now = Date.now();
        const msgId =
          currentUsername +
          "_" +
          now +
          "_" +
          Math.random().toString(36).substr(2, 5);
        chatHistory[cleanTarget].msgs.push({
          type: msgObj.type,
          content: msgObj.content,
          fileName: msgObj.fileName,
          msgId,
          sender: "me",
          ts: now,
          status: "sent",
        });
        await saveHistory();
        renderContacts();
        await pushToUserInbox(cleanTarget, {
          kind: "msg",
          msgId,
          type: msgObj.type,
          content: msgObj.content,
          fileName: msgObj.fileName,
        });
        alert(`${cleanTarget} کو فارورڈ کر دیا گیا!`);
      }

      async function toggleStarMessage() {
        const msgObj = chatHistory[activeChat]?.msgs[selectedMsgIndex];
        closeAllPopups();
        if (!msgObj) return;
        msgObj.starred = !msgObj.starred;
        await saveHistory();
        renderMessages();
      }

      async function pinSelectedMessage() {
        const msgObj = chatHistory[activeChat]?.msgs[selectedMsgIndex];
        closeAllPopups();
        if (!msgObj || !activeChat) return;
        chatHistory[activeChat].pinnedMsg = {
          msgId: msgObj.msgId,
          text: msgObj.type === "text" ? msgObj.content : "میڈیا فائل",
        };
        await saveHistory();
        updatePinnedBanner();
      }

      async function unpinMessage() {
        if (!activeChat || !chatHistory[activeChat]) return;
        delete chatHistory[activeChat].pinnedMsg;
        await saveHistory();
        updatePinnedBanner();
      }

      function updatePinnedBanner() {
        const banner = document.getElementById("pinned-msg-banner");
        const pm = chatHistory[activeChat]?.pinnedMsg;
        if (pm) {
          document.getElementById("pinned-msg-text").innerText =
            "پن میسج: " + pm.text;
          banner.style.display = "flex";
        } else {
          banner.style.display = "none";
        }
      }

      function scrollToPinnedMessage() {
        const pm = chatHistory[activeChat]?.pinnedMsg;
        if (!pm) return;
        const el = document.getElementById("msg_" + pm.msgId);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      }

      function openStarredModal() {
        const list = document.getElementById("starred-list");
        list.innerHTML = "";
        let count = 0;
        Object.entries(chatHistory).forEach(([user, chat]) => {
          (chat.msgs || []).forEach((m) => {
            if (m.starred) {
              count++;
              const row = document.createElement("div");
              row.className = "admin-user-row";
              row.style.flexDirection = "column";
              row.style.alignItems = "flex-start";
              row.innerHTML = `<small style="color:var(--accent)">${chat.name || user} • ${formatTime(m.ts)}</small><div class="gulzar-bidi" style="font-size:13.5px">${m.type === "text" ? m.content : "میڈیا فائل"}</div>`;
              list.appendChild(row);
            }
          });
        });
        if (!count)
          list.innerHTML = `<p style="color:var(--text-secondary); text-align:center; padding:16px">کوئی اسٹار میسج موجود نہیں ہے۔</p>`;
        document.getElementById("starred-modal").style.display = "flex";
      }

      async function sendViewOncePhoto(event) {
        const file = event.target.files[0];
        if (!file || !activeChat) return;
        const banner = document.getElementById("compress-banner");
        banner.style.display = "block";
        banner.innerText = "View Once تصویر تیار ہو رہی ہے...";
        const compressed = await compressImage(file, 620, 0.58);
        banner.style.display = "none";
        await sendPayload({
          type: "image",
          content: compressed,
          viewOnce: true,
          fileName: "view_once.webp",
        });
        event.target.value = "";
      }

      async function openViewOncePhoto(idx) {
        const msgObj = chatHistory[activeChat]?.msgs[idx];
        if (!msgObj || msgObj.opened) return;
        document.getElementById("view-once-img").src = msgObj.content;
        document.getElementById("view-once-modal").style.display = "flex";
        msgObj.opened = true;
        msgObj.content = "";
        await saveHistory();
        renderMessages();
      }

      function closeViewOnceModal() {
        document.getElementById("view-once-img").src = "";
        document.getElementById("view-once-modal").style.display = "none";
      }

      async function revealLazyMedia(idx) {
        const msgObj = chatHistory[activeChat]?.msgs[idx];
        if (!msgObj) return;
        msgObj.mediaRevealed = true;
        await saveHistory();
        renderMessages();
      }

      function setChatFilter(f) {
        chatFilter = f;
        document
          .querySelectorAll(".filter-tab")
          .forEach((el) => el.classList.remove("active-tab"));
        document.getElementById("tab-" + f).classList.add("active-tab");
        renderContacts();
      }

      async function togglePinCurrentChat() {
        if (!activeChat || !chatHistory[activeChat]) return;
        chatHistory[activeChat].pinned = !chatHistory[activeChat].pinned;
        await saveHistory();
        renderContacts();
      }

      async function toggleChatLock() {
        if (!activeChat || !chatHistory[activeChat]) return;
        if (chatHistory[activeChat].lockPin) {
          const check = prompt("چیٹ لاک ختم کرنے کے لیے موجودہ PIN لکھیں:");
          if (check === chatHistory[activeChat].lockPin) {
            delete chatHistory[activeChat].lockPin;
            alert("چیٹ لاک ختم کر دیا گیا۔");
          } else alert("غلط PIN!");
        } else {
          const newLock = prompt(
            "اس چیٹ کو لاک کرنے کے لیے 4 ہندسوں کا PIN لکھیں:",
          );
          if (newLock && /^\d{4}$/.test(newLock.trim())) {
            chatHistory[activeChat].lockPin = newLock.trim();
            alert("یہ چیٹ لاک ہو گئی!");
          }
        }
        await saveHistory();
        renderContacts();
      }

      function toggleInChatSearch() {
        const bar = document.getElementById("in-chat-search-bar");
        const inp = document.getElementById("in-chat-search-input");
        if (bar.style.display === "flex") {
          bar.style.display = "none";
          inp.value = "";
          renderMessages();
        } else {
          bar.style.display = "flex";
          inp.focus();
        }
      }

      async function clearCurrentChatMessages() {
        if (!activeChat || !chatHistory[activeChat]) return;
        if (
          confirm("کیا آپ اس چیٹ کے اندر کے تمام میسجز صاف کرنا چاہتے ہیں؟")
        ) {
          chatHistory[activeChat].msgs = [];
          await saveHistory();
          renderMessages();
          renderContacts();
        }
      }

      function exportCurrentChat() {
        if (!activeChat || !chatHistory[activeChat]) return;
        const lines = [
          "==========================================",
          "ITMS Messenger — Chat Backup",
          "ملکیت: امیر مسلم",
          `Chat With: ${chatHistory[activeChat].name || activeChat}`,
          "==========================================\n",
        ];
        (chatHistory[activeChat].msgs || []).forEach((m) => {
          const who =
            m.sender === "me" ? currentUsername : m.senderName || activeChat;
          lines.push(
            `[${formatTime(m.ts)}] ${who}: ${m.type === "text" ? m.content : "[" + m.type + "]"}`,
          );
        });
        const blob = new Blob([lines.join("\n")], {
          type: "text/plain;charset=utf-8",
        });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `ITMS_Chat_${chatHistory[activeChat].name || activeChat}.txt`;
        a.click();
      }

      function handleMessagesScroll() {
        const box = document.getElementById("messages");
        const btn = document.getElementById("scroll-bottom-btn");
        btn.style.display =
          box.scrollHeight - box.scrollTop - box.clientHeight > 140
            ? "inline-flex"
            : "none";
      }
      function scrollToBottomSmooth() {
        const box = document.getElementById("messages");
        box.scrollTo({ top: box.scrollHeight, behavior: "smooth" });
      }

      function openSettingsModal() {
        document.getElementById("settings-modal").style.display = "flex";
        document.getElementById("settings-dp-name").innerText = currentUsername;
        document.getElementById("my-bio-input").value =
          USER_PROFILES[currentUsername]?.bio || "";
        document.getElementById("pref-font-size").value =
          privacyPrefs.fontSize || "14.5px";
        document.getElementById("pref-disappear").value = String(
          privacyPrefs.disappearMs || 0,
        );
        document.getElementById("pref-voice-preview").checked =
          privacyPrefs.voicePreview !== false;
        document.getElementById("pref-blur-shield").checked = Boolean(
          privacyPrefs.blurShield,
        );
        document.getElementById("pref-auto-theme").checked = Boolean(
          privacyPrefs.autoTheme,
        );
        document.getElementById("pref-read-receipts").checked =
          privacyPrefs.readReceipts !== false;
        document.getElementById("pref-data-saver").checked =
          privacyPrefs.dataSaver !== false;
        document.getElementById("pref-sound").checked =
          privacyPrefs.sound !== false;
        document.getElementById("pref-enter").checked =
          privacyPrefs.enterSend !== false;
        document.getElementById("pin-setup-btn").innerText = privacyPrefs.pin
          ? "تبدیل / ختم"
          : "سیٹ کریں";
        const kb = (bytesUsedSession / 1024).toFixed(1);
        document.getElementById("data-meter-info").innerText =
          `آج کا ڈیٹا استعمال: ${kb} KB`;
        refreshAllAvatars();
      }
      function closeSettingsModal() {
        document.getElementById("settings-modal").style.display = "none";
      }

      function savePrivacyPrefs() {
        privacyPrefs.fontSize = document.getElementById("pref-font-size").value;
        privacyPrefs.disappearMs = Number(
          document.getElementById("pref-disappear").value,
        );
        privacyPrefs.voicePreview =
          document.getElementById("pref-voice-preview").checked;
        privacyPrefs.blurShield =
          document.getElementById("pref-blur-shield").checked;
        privacyPrefs.autoTheme =
          document.getElementById("pref-auto-theme").checked;
        privacyPrefs.readReceipts =
          document.getElementById("pref-read-receipts").checked;
        privacyPrefs.dataSaver =
          document.getElementById("pref-data-saver").checked;
        privacyPrefs.sound = document.getElementById("pref-sound").checked;
        privacyPrefs.enterSend = document.getElementById("pref-enter").checked;
        localStorage.setItem("itms_privacy", JSON.stringify(privacyPrefs));
        document.documentElement.style.setProperty(
          "--msg-font-size",
          privacyPrefs.fontSize,
        );
        saveHistory();
      }

      function configureAppPin() {
        if (privacyPrefs.pin) {
          const action = prompt(
            "PIN ختم کرنے کے لیے 0 لکھیں، یا نیا 4 ہندسوں کا PIN لکھیں:",
          );
          if (action === "0") {
            privacyPrefs.pin = "";
            alert("اسکرین لاک ختم کر دیا گیا۔");
          } else if (action && /^\d{4}$/.test(action.trim())) {
            privacyPrefs.pin = action.trim();
            alert("نیا PIN محفوظ ہو گیا!");
          }
        } else {
          const newPin = prompt("4 ہندسوں کا نیا PIN کوڈ لکھیں:");
          if (newPin && /^\d{4}$/.test(newPin.trim())) {
            privacyPrefs.pin = newPin.trim();
            alert("اسکرین لاک فعال ہو گیا!");
          }
        }
        localStorage.setItem("itms_privacy", JSON.stringify(privacyPrefs));
      }

      async function clearAllChats() {
        if (confirm("کیا آپ واقعی تمام چیٹس صاف کرنا چاہتے ہیں؟")) {
          chatHistory = {};
          ensureBuiltInChats();
          await saveHistory();
          activeChat = "";
          document.getElementById("chat-with").innerText = texts[lang].noChat;
          document.getElementById("chat-avatar").style.display = "none";
          document.getElementById("call-btns").style.display = "none";
          document.getElementById("messages").innerHTML = "";
          document.getElementById("empty-chat-watermark").style.display =
            "flex";
          renderContacts();
        }
      }

      function compressImage(file, maxDim = 780, quality = 0.62) {
        return new Promise((resolve) => {
          const img = new Image();
          const url = URL.createObjectURL(file);
          img.onload = () => {
            const canvas = document.createElement("canvas");
            let w = img.width,
              h = img.height;
            if (w > maxDim || h > maxDim) {
              if (w > h) {
                h = Math.round((h * maxDim) / w);
                w = maxDim;
              } else {
                w = Math.round((w * maxDim) / h);
                h = maxDim;
              }
            }
            canvas.width = w;
            canvas.height = h;
            canvas.getContext("2d").drawImage(img, 0, 0, w, h);
            URL.revokeObjectURL(url);
            resolve(canvas.toDataURL("image/webp", quality));
          };
          img.src = url;
        });
      }

      async function sendFile() {
        const fileInput = document.getElementById("file-input");
        const file = fileInput.files[0];
        if (!file || !activeChat) return;
        const banner = document.getElementById("compress-banner");
        try {
          if (file.type.startsWith("image/")) {
            banner.style.display = "block";
            banner.innerText = "تصویر کو الٹرا لائٹ بنایا جا رہا ہے...";
            const compressed = await compressImage(file);
            banner.style.display = "none";
            await sendPayload({
              type: "image",
              content: compressed,
              fileName: file.name,
              mediaRevealed: true,
            });
          } else {
            if (file.size > 4 * 1024 * 1024) alert("فائل 4MB سے چھوٹی رکھیں!");
            else {
              const reader = new FileReader();
              reader.onload = () =>
                sendPayload({
                  type: file.type.startsWith("video/") ? "video" : "file",
                  content: reader.result,
                  fileName: file.name,
                  mediaRevealed: true,
                });
              reader.readAsDataURL(file);
            }
          }
        } catch (e) {
          banner.style.display = "none";
        }
        fileInput.value = "";
      }

      /* Calls with Duration Timer, Mic/Cam Toggles & Ringtone */
      function startCallDurationTimer() {
        clearInterval(callSecondsInterval);
        callDurationSec = 0;
        document.getElementById("call-status").innerText = "کال جاری ہے";
        callSecondsInterval = setInterval(() => {
          callDurationSec++;
          const m = String(Math.floor(callDurationSec / 60)).padStart(2, "0");
          const s = String(callDurationSec % 60).padStart(2, "0");
          document.getElementById("call-timer-display").innerText = `${m}:${s}`;
        }, 1000);
      }

      function toggleCallMic() {
        if (!localStream) return;
        const track = localStream.getAudioTracks()[0];
        if (track) {
          track.enabled = !track.enabled;
          document.getElementById("btn-toggle-mic").innerText = track.enabled
            ? "مائیک بند"
            : "مائیک چالو";
        }
      }

      function toggleCallCam() {
        if (!localStream) return;
        const track = localStream.getVideoTracks()[0];
        if (track) {
          track.enabled = !track.enabled;
          document.getElementById("btn-toggle-cam").innerText = track.enabled
            ? "کیمرہ بند"
            : "کیمرہ چالو";
        }
      }

      async function startCall(withVideo) {
        if (
          !activeChat ||
          activeChat === currentUsername ||
          chatHistory[activeChat]?.isGroup
        )
          return;
        try {
          localStream = await navigator.mediaDevices.getUserMedia({
            video: withVideo,
            audio: true,
          });
          document.getElementById("call-modal").style.display = "flex";
          document.getElementById("call-status").innerText =
            "کال ملائی جا رہی ہے...";
          document.getElementById("call-timer-display").innerText = "00:00";
          document.getElementById("local-video").srcObject = localStream;
          pc = new RTCPeerConnection({
            iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
          });
          localStream.getTracks().forEach((t) => pc.addTrack(t, localStream));
          pc.ontrack = (e) => {
            document.getElementById("remote-video").srcObject = e.streams[0];
          };
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          await new Promise((r) => setTimeout(r, 1100));
          await pushToUserInbox(activeChat, {
            kind: "call-offer",
            sdp: pc.localDescription,
            withVideo,
          });
        } catch (e) {
          alert("کیمرہ یا مائیکروفون کی اجازت دیں!");
        }
      }

      async function acceptIncomingCall() {
        stopIncomingRingtone();
        document.getElementById("incoming-call-modal").style.display = "none";
        if (!incomingOfferData) return;
        const caller = incomingOfferData.from;
        activeChat = caller;
        try {
          localStream = await navigator.mediaDevices.getUserMedia({
            video: incomingOfferData.withVideo,
            audio: true,
          });
        } catch (e) {
          localStream = await navigator.mediaDevices.getUserMedia({
            video: false,
            audio: true,
          });
        }
        document.getElementById("call-modal").style.display = "flex";
        document.getElementById("local-video").srcObject = localStream;
        pc = new RTCPeerConnection({
          iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
        });
        localStream.getTracks().forEach((t) => pc.addTrack(t, localStream));
        pc.ontrack = (e) => {
          document.getElementById("remote-video").srcObject = e.streams[0];
        };
        await pc.setRemoteDescription(
          new RTCSessionDescription(incomingOfferData.sdp),
        );
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await new Promise((r) => setTimeout(r, 1100));
        await pushToUserInbox(caller, {
          kind: "call-answer",
          sdp: pc.localDescription,
        });
        startCallDurationTimer();
        incomingOfferData = null;
      }

      async function rejectIncomingCall() {
        stopIncomingRingtone();
        document.getElementById("incoming-call-modal").style.display = "none";
        if (incomingOfferData) {
          await pushToUserInbox(incomingOfferData.from, { kind: "call-end" });
          incomingOfferData = null;
        }
      }

      async function endCall(notifyOther = true) {
        stopIncomingRingtone();
        clearInterval(callSecondsInterval);
        if (notifyOther && activeChat)
          try {
            await pushToUserInbox(activeChat, { kind: "call-end" });
          } catch (e) {}
        if (pc) {
          pc.close();
          pc = null;
        }
        if (localStream) {
          localStream.getTracks().forEach((t) => t.stop());
          localStream = null;
        }
        document.getElementById("call-modal").style.display = "none";
      }

      // async function openAdminPanel() {
      //   if (currentUsername !== ADMIN_USERNAME) return;
      //   document.getElementById("admin-modal").style.display = "flex";
      //   document.getElementById("admin-wa-link-input").value = SUPPORT_WA_URL;
      //   await syncUsersFromCloud();
      //   renderAdminUsers();
      // }
      // function closeAdminPanel() {
      //   document.getElementById("admin-modal").style.display = "none";
      // }

      // async function publishAnnouncement() {
      //   const txt = document
      //     .getElementById("admin-announce-input")
      //     .value.trim();
      //   try {
      //     await fetch(FIREBASE_ANNOUNCE_URL, {
      //       method: "PUT",
      //       headers: { "Content-Type": "application/json" },
      //       body: JSON.stringify({ text: txt, time: Date.now() }),
      //     });
      //     alert(
      //       txt
      //         ? "اعلان تمام ممبران کو بھیج دیا گیا!"
      //         : "اعلان ختم کر دیا گیا۔",
      //     );
      //   } catch (e) {}
      // }

      // function renderAdminUsers() {
      //   const list = document.getElementById("admin-users-list");
      //   list.innerHTML = "";
      //   Object.keys(ALLOWED_USERS).forEach((u) => {
      //     const row = document.createElement("div");
      //     row.className = "admin-user-row";
      //     row.innerHTML = `
      //       <div><strong style="color:var(--accent)">${u}</strong> <span style="font-size:12px; color:var(--text-secondary)">(${ALLOWED_USERS[u]})</span></div>
      //       <div style="display:flex; gap:5px">
      //         <button class="glass-pill-btn" onclick="adminChangePass('${u}')">پاس ورڈ</button>
      //         ${u !== ADMIN_USERNAME ? `<button class="glass-pill-btn" style="color:var(--danger)" onclick="adminRemoveUser('${u}')">ریموو</button>` : ""}
      //       </div>`;
      //     list.appendChild(row);
      //   });
      // }

      // async function adminAddUser() {
      //   const u = document
      //     .getElementById("new-u-name")
      //     .value.trim()
      //     .toLowerCase()
      //     .replace(/[^a-z0-9_]/g, "");
      //   const p = document.getElementById("new-u-pass").value.trim();
      //   if (!u || !p) return;
      //   ALLOWED_USERS[u] = p;
      //   document.getElementById("new-u-name").value = "";
      //   document.getElementById("new-u-pass").value = "";
      //   renderAdminUsers();
      //   await saveUsersToCloud();
      // }

      // async function adminChangePass(u) {
      //   const np = prompt(u + " کا نیا پاس ورڈ:", ALLOWED_USERS[u]);
      //   if (np && np.trim()) {
      //     ALLOWED_USERS[u] = np.trim();
      //     renderAdminUsers();
      //     await saveUsersToCloud();
      //   }
      // }

      // async function adminRemoveUser(u) {
      //   if (confirm("کیا آپ واقعی " + u + " کو ختم کرنا چاہتے ہیں؟")) {
      //     delete ALLOWED_USERS[u];
      //     renderAdminUsers();
      //     await saveUsersToCloud();
      //   }
      // }

      async function syncSubAdminsFromCloud() {
        if (window.location.protocol === "file:") return;
        try {
          const res = await fetch(FIREBASE_SUBADMINS_URL);
          const data = await res.json();
          SUB_ADMINS = data && typeof data === "object" ? data : {};
          localStorage.setItem(
            "itms_subadmins_cache",
            JSON.stringify(SUB_ADMINS),
          );
        } catch (e) {}
      }

      async function openAdminPanel() {
        await syncSubAdminsFromCloud();
        const isMainAdmin = currentUsername === ADMIN_USERNAME;
        const isSubAdmin = Boolean(SUB_ADMINS[currentUsername]);
        if (!isMainAdmin && !isSubAdmin) return;

        document.getElementById("admin-modal").style.display = "flex";
        document.getElementById("main-admin-only-controls").style.display =
          isMainAdmin ? "block" : "none";
        document.getElementById("admin-wa-link-input").value = SUPPORT_WA_URL;
        await syncUsersFromCloud();
        renderAdminUsers();
      }
      function closeAdminPanel() {
        document.getElementById("admin-modal").style.display = "none";
      }

      async function toggleSubAdminRole(u) {
        if (currentUsername !== ADMIN_USERNAME || u === ADMIN_USERNAME) return;
        if (SUB_ADMINS[u]) delete SUB_ADMINS[u];
        else SUB_ADMINS[u] = true;
        localStorage.setItem(
          "itms_subadmins_cache",
          JSON.stringify(SUB_ADMINS),
        );
        renderAdminUsers();
        try {
          await fetch(FIREBASE_SUBADMINS_URL, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(SUB_ADMINS),
          });
        } catch (e) {}
      }

      function renderAdminUsers() {
        const list = document.getElementById("admin-users-list");
        list.innerHTML = "";
        const isMainAdmin = currentUsername === ADMIN_USERNAME;

        if (!isMainAdmin) {
          list.innerHTML = `<p style="font-size:12.5px; color:var(--text-secondary); text-align:center; padding:12px">آپ کو صرف نئے ممبرز ایڈ کرنے کا اختیار حاصل ہے۔</p>`;
          return;
        }

        Object.keys(ALLOWED_USERS).forEach((u) => {
          const isSub = Boolean(SUB_ADMINS[u]);
          const row = document.createElement("div");
          row.className = "admin-user-row";
          row.innerHTML = `
            <div>
              <strong style="color:var(--accent)">${u}</strong>
              ${isSub ? `<span style="font-size:10.5px; background:rgba(251,191,36,0.2); color:var(--warning); padding:1px 6px; border-radius:6px; margin-right:4px">Sub-Admin</span>` : ""}
              <span style="font-size:12px; color:var(--text-secondary); display:block">پاس ورڈ: ${ALLOWED_USERS[u]}</span>
            </div>
            <div style="display:flex; gap:4px; flex-wrap:wrap; justify-content:flex-end">
              ${u !== ADMIN_USERNAME ? `<button class="glass-pill-btn" style="color:var(--warning)" onclick="toggleSubAdminRole('${u}')">${isSub ? "ایڈمن ہٹائیں" : "ایڈمن بنائیں"}</button>` : ""}
              <button class="glass-pill-btn" onclick="adminChangePass('${u}')">پاس ورڈ</button>
              ${u !== ADMIN_USERNAME ? `<button class="glass-pill-btn" style="color:var(--danger)" onclick="adminRemoveUser('${u}')">ریموو</button>` : ""}
            </div>`;
          list.appendChild(row);
        });
      }

      async function adminAddUser() {
        const u = document
          .getElementById("new-u-name")
          .value.trim()
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, "");
        const p = document.getElementById("new-u-pass").value.trim();
        if (!u || !p) return;
        await syncUsersFromCloud();
        if (ALLOWED_USERS[u]) {
          alert(
            "یہ یوزر نیم پہلے سے موجود ہے! آپ پرانے ممبر کو تبدیل نہیں کر سکتے۔",
          );
          return;
        }
        ALLOWED_USERS[u] = p;
        document.getElementById("new-u-name").value = "";
        document.getElementById("new-u-pass").value = "";
        renderAdminUsers();
        await saveUsersToCloud();
        if (currentUsername !== ADMIN_USERNAME)
          alert(`نیا ممبر (${u}) کامیابی سے ایڈ ہو گیا!`);
      }

      async function adminChangePass(u) {
        if (currentUsername !== ADMIN_USERNAME) return;
        const np = prompt(u + " کا نیا پاس ورڈ:", ALLOWED_USERS[u]);
        if (np && np.trim()) {
          ALLOWED_USERS[u] = np.trim();
          renderAdminUsers();
          await saveUsersToCloud();
        }
      }

      async function adminRemoveUser(u) {
        if (currentUsername !== ADMIN_USERNAME) return;
        if (confirm("کیا آپ واقعی " + u + " کو ختم کرنا چاہتے ہیں؟")) {
          delete ALLOWED_USERS[u];
          delete SUB_ADMINS[u];
          renderAdminUsers();
          await saveUsersToCloud();
        }
      }

      function logout() {
        localStorage.removeItem("itms_saved_user");
        localStorage.removeItem("itms_saved_pass");
        location.reload();
      }

      async function deleteCurrentChat() {
        if (!activeChat || activeChat === currentUsername) return;
        if (confirm("کیا آپ واقعی یہ پوری چیٹ ڈیلیٹ کرنا چاہتے ہیں؟")) {
          delete chatHistory[activeChat];
          await saveHistory();
          activeChat = "";
          document.getElementById("chat-with").innerText = texts[lang].noChat;
          document.getElementById("chat-avatar").style.display = "none";
          document.getElementById("call-btns").style.display = "none";
          document.getElementById("admin-support-bar").style.display = "none";
          document.getElementById("messages").innerHTML = "";
          document.getElementById("empty-chat-watermark").style.display =
            "flex";
          closeChatMobile();
          renderContacts();
        }
      }

      async function connectToUser() {
        const targetRaw = document
          .getElementById("target-username")
          .value.trim()
          .toLowerCase();
        if (!targetRaw) return;
        await syncUsersFromCloud();
        if (!ALLOWED_USERS[targetRaw] && window.location.protocol !== "file:") {
          alert(texts[lang].unavailable);
          return;
        }
        if (!chatHistory[targetRaw])
          chatHistory[targetRaw] = { name: targetRaw, msgs: [] };
        await saveHistory();
        selectChat(targetRaw);
        document.getElementById("target-username").value = "";
      }

      function selectChatSubtitle(id) {
        const chat = chatHistory[id];
        const sub = document.getElementById("chat-subtitle");
        if (id === currentUsername) {
          sub.innerText = "100% آف لائن اور محفوظ نوٹ پیڈ";
          sub.style.color = "var(--text-secondary)";
        } else if (id === ADMIN_USERNAME) {
          sub.innerText = "بانی و ایڈمن • آفیشل سپورٹ چیٹ";
          sub.style.color = "var(--success)";
        } else if (chat?.isGroup) {
          sub.innerText = `گروپ (${chat.members.length} ممبران): ${chat.members.join(", ")}`;
          sub.style.color = "var(--text-secondary)";
        } else if (isUserOnline(id)) {
          sub.innerText = "● آن لائن (Online)";
          sub.style.color = "var(--success)";
        } else {
          sub.innerText =
            USER_PROFILES[id]?.bio || "ITMS Messenger • ملکیت: امیر مسلم";
          sub.style.color = "var(--text-secondary)";
        }
      }

      function selectChat(id) {
        if (chatHistory[id]?.lockPin) {
          const entered = prompt(
            `${chatHistory[id].name || id} کی چیٹ لاک ہے، PIN درج کریں:`,
          );
          if (entered !== chatHistory[id].lockPin) return alert("غلط PIN!");
        }
        activeChat = id;
        const chat = chatHistory[id];
        const isSelf = id === currentUsername;
        const isGrp = Boolean(chat?.isGroup);

        document.getElementById("chat-with").innerText = isSelf
          ? "Saved Notes (ذاتی نوٹ پیڈ)"
          : chat?.name || id;
        selectChatSubtitle(id);

        document.getElementById("admin-support-bar").style.display =
          id === ADMIN_USERNAME && currentUsername !== ADMIN_USERNAME
            ? "flex"
            : "none";

        const av = document.getElementById("chat-avatar");
        av.style.display = "flex";
        av.innerHTML = renderAvatarContent(id);

        document.getElementById("call-btns").style.display = "flex";
        document.getElementById("hdr-audio-call-btn").style.display = isGrp
          ? "none"
          : "inline-flex";
        document.getElementById("hdr-video-call-btn").style.display = isGrp
          ? "none"
          : "inline-flex";
        document.getElementById("menu-group-info-btn").style.display = isGrp
          ? "flex"
          : "none";

        document.getElementById("empty-chat-watermark").style.display = "none";
        document.getElementById("main-container").classList.add("chat-open");
        document.getElementById("msg-input").value = draftsMap[id] || "";
        cancelReplyMode();
        discardVoicePreview();
        updatePinnedBanner();
        markActiveChatAsSeen();
        renderMessages();
        renderContacts();
      }

      function closeChatMobile() {
        document.getElementById("main-container").classList.remove("chat-open");
      }

      function handleInputKey(e) {
        if (e.key === "Enter" && privacyPrefs.enterSend !== false) sendText();
      }

      async function sendPayload(payload) {
        if (!activeChat) return;
        triggerHaptic();
        const now = Date.now();
        const msgId =
          currentUsername +
          "_" +
          now +
          "_" +
          Math.random().toString(36).substr(2, 5);
        const msgObj = {
          ...payload,
          msgId,
          replyTo: activeReplyQuote || null,
          sender: "me",
          senderName: currentUsername,
          ts: now,
          status: activeChat === currentUsername ? "seen" : "sent",
          mediaRevealed: true,
        };
        chatHistory[activeChat].msgs.push(msgObj);
        cancelReplyMode();
        await saveHistory();
        renderMessages();
        renderContacts();
        if (activeChat !== currentUsername) {
          try {
            await broadcastToActiveChat({
              kind: "msg",
              msgId,
              replyTo: msgObj.replyTo,
              ...payload,
            });
          } catch (e) {}
        }
      }

      function sendText() {
        const input = document.getElementById("msg-input");
        const text = input.value.trim();
        if (!text || !activeChat) return;
        sendPayload({ type: "text", content: text });
        input.value = "";
        document.getElementById("calc-preview-bar").style.display = "none";
        delete draftsMap[activeChat];
        localStorage.setItem("itms_drafts", JSON.stringify(draftsMap));
      }

      function toggleRecord() {
        if (!activeChat) return;
        const btn = document.getElementById("mic-btn");
        const recBar = document.getElementById("live-recording-bar");
        if (!mediaRecorder || mediaRecorder.state === "inactive") {
          navigator.mediaDevices
            .getUserMedia({
              audio: {
                echoCancellation: true,
                noiseSuppression: true,
                sampleRate: 16000,
              },
            })
            .then((stream) => {
              triggerHaptic();
              audioStream = stream;
              let mimeType = MediaRecorder.isTypeSupported(
                "audio/webm;codecs=opus",
              )
                ? "audio/webm;codecs=opus"
                : MediaRecorder.isTypeSupported("audio/mp4")
                  ? "audio/mp4"
                  : "";
              mediaRecorder = new MediaRecorder(
                stream,
                mimeType
                  ? { mimeType, audioBitsPerSecond: 20000 }
                  : { audioBitsPerSecond: 20000 },
              );
              audioChunks = [];
              mediaRecorder.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) audioChunks.push(e.data);
              };
              mediaRecorder.onstop = async () => {
                clearInterval(recTimerInterval);
                recBar.style.display = "none";
                const rawBlob = new Blob(audioChunks, {
                  type: mediaRecorder.mimeType || "audio/mp4",
                });
                audioStream.getTracks().forEach((t) => t.stop());
                if (rawBlob.size < 400) return;

                const activeMode = voiceChangerMode;
                const finalBlob = await transformVoicePitch(
                  rawBlob,
                  activeMode,
                );
                const fxLabels = {
                  normal: "",
                  girl: "لڑکی کی آواز",
                  kid: "بچے کی آواز",
                };

                const reader = new FileReader();
                reader.onload = () => {
                  const payloadObj = {
                    type: "audio",
                    content: reader.result,
                    voiceFx: fxLabels[activeMode],
                    mediaRevealed: true,
                  };
                  if (privacyPrefs.voicePreview !== false) {
                    pendingVoiceData = payloadObj;
                    document.getElementById("voice-preview-tag").innerText =
                      fxLabels[activeMode]
                        ? `پریویو (${fxLabels[activeMode]}):`
                        : "وائس پریویو:";
                    document.getElementById("voice-preview-audio").src =
                      reader.result;
                    document.getElementById("voice-preview-bar").style.display =
                      "flex";
                  } else {
                    sendPayload(payloadObj);
                  }
                };
                reader.readAsDataURL(finalBlob);
              };
              mediaRecorder.start(250);
              btn.classList.add("recording");
              recSeconds = 0;
              document.getElementById("rec-timer-text").innerText = "00:00";
              recBar.style.display = "flex";
              recTimerInterval = setInterval(() => {
                recSeconds++;
                const m = String(Math.floor(recSeconds / 60)).padStart(2, "0");
                const s = String(recSeconds % 60).padStart(2, "0");
                document.getElementById("rec-timer-text").innerText =
                  `${m}:${s}`;
              }, 1000);
            })
            .catch(() => alert("مائیکروفون کی اجازت دیں!"));
        } else {
          mediaRecorder.stop();
          btn.classList.remove("recording");
        }
      }

      function toggleVoiceSpeed(btn, audioId) {
        const aud = document.getElementById(audioId);
        if (!aud) return;
        const speeds = [1, 1.5, 2];
        const next =
          speeds[(speeds.indexOf(aud.playbackRate) + 1) % speeds.length];
        aud.playbackRate = next;
        btn.innerText = next + "x";
      }

      function formatTime(ts) {
        if (!ts) return "";
        return new Date(ts).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
      }

      function getDateBadgeText(ts) {
        if (!ts) return "";
        const d = new Date(ts);
        const now = new Date();
        if (d.toDateString() === now.toDateString()) return "آج (Today)";
        const yest = new Date(now);
        yest.setDate(now.getDate() - 1);
        if (d.toDateString() === yest.toDateString()) return "کل (Yesterday)";
        return d.toLocaleDateString();
      }

      function linkifySafe(text) {
        const esc = text
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");
        return esc
          .replace(
            /(https?:\/\/[^\s]+)/g,
            '<a href="$1" target="_blank" rel="noopener" onclick="event.stopPropagation()">$1</a>',
          )
          .replace(
            /(\+?\d{10,14})/g,
            '<a href="tel:$1" onclick="event.stopPropagation()">$1</a>',
          );
      }

      function renderContacts() {
        const list = document.getElementById("contact-list");
        list.innerHTML = "";
        const filterText = (
          document.getElementById("target-username")?.value || ""
        )
          .trim()
          .toLowerCase();
        const ids = Object.keys(chatHistory).sort(
          (a, b) =>
            (chatHistory[b].pinned ? 1 : 0) - (chatHistory[a].pinned ? 1 : 0),
        );

        const pinSvg = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2.2"><line x1="12" y1="17" x2="12" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/></svg>`;
        const lockSvg = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" stroke-width="2.2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;

        ids.forEach((id) => {
          const chat = chatHistory[id];
          if (chatFilter === "groups" && !chat.isGroup) return;
          if (chatFilter === "unread" && !(chat.unread > 0)) return;
          if (chatFilter === "pinned" && !chat.pinned) return;

          const titleLabel =
            id === currentUsername ? "Saved Notes (ذاتی نوٹ)" : chat.name;
          if (
            filterText &&
            !id.includes(filterText) &&
            !(titleLabel || "").toLowerCase().includes(filterText)
          )
            return;

          const lastMsg =
            chat.msgs && chat.msgs.length
              ? chat.msgs[chat.msgs.length - 1]
              : null;
          let preview = chat.isGroup
            ? `${chat.members?.length || 0} ممبران`
            : "نیا رابطہ";
          if (lastMsg) {
            const prefix =
              chat.isGroup && lastMsg.sender === "them"
                ? `${lastMsg.senderName}: `
                : "";
            if (lastMsg.type === "text") preview = prefix + lastMsg.content;
            else if (lastMsg.type === "poll")
              preview = prefix + `پول: ${lastMsg.pollQuestion}`;
            else if (lastMsg.type === "audio")
              preview =
                prefix +
                (lastMsg.voiceFx ? `وائس (${lastMsg.voiceFx})` : "وائس میسج");
            else if (lastMsg.viewOnce) preview = prefix + "View Once تصویر";
            else if (lastMsg.type === "image") preview = prefix + "تصویر";
            else if (lastMsg.type === "video") preview = prefix + "ویڈیو";
            else preview = prefix + "فائل";
          }

          const onlineBadge =
            !chat.isGroup && id !== currentUsername && isUserOnline(id)
              ? `<span class="online-dot"></span>`
              : "";

          const div = document.createElement("div");
          div.className = "contact-item" + (activeChat === id ? " active" : "");
          div.innerHTML = `
            <div class="contact-meta">
              <div class="avatar-wrapper">
                <div class="avatar-circle" style="width:38px; height:38px; font-size:14px">${renderAvatarContent(id)}</div>
                ${onlineBadge}
              </div>
              <div style="min-width:0">
                <strong style="display:flex; align-items:center; gap:5px; font-size:13.5px">${titleLabel} ${chat.pinned ? pinSvg : ""} ${chat.lockPin ? lockSvg : ""}</strong>
                <div class="contact-last-msg gulzar-bidi" dir="auto">${preview}</div>
              </div>
            </div>
            <div>${chat.unread > 0 ? `<span class="unread-pill">${chat.unread}</span>` : ""}</div>
          `;
          div.onclick = () => selectChat(id);
          list.appendChild(div);
        });
      }

      function renderMessages() {
        const box = document.getElementById("messages");
        box.innerHTML = "";
        const q = (document.getElementById("in-chat-search-input")?.value || "")
          .trim()
          .toLowerCase();
        const isGroupChat = Boolean(chatHistory[activeChat]?.isGroup);
        let lastDateBadge = "";

        (chatHistory[activeChat]?.msgs || []).forEach((m, idx) => {
          if (q && m.type === "text" && !m.content.toLowerCase().includes(q))
            return;

          const dateLabel = getDateBadgeText(m.ts);
          if (dateLabel && dateLabel !== lastDateBadge) {
            lastDateBadge = dateLabel;
            const sep = document.createElement("div");
            sep.className = "date-divider";
            sep.innerText = dateLabel;
            box.appendChild(sep);
          }

          const div = document.createElement("div");
          div.id = "msg_" + (m.msgId || idx);
          div.className =
            "msg " +
            (m.sender === "me" ? "sent" : "received") +
            (m.deleted ? " deleted-msg" : "");
          div.onclick = (e) => handleBubbleClick(e, idx);

          const senderTagHtml =
            isGroupChat && m.sender === "them" && m.senderName
              ? `<span class="group-sender-tag">${m.senderName}</span>`
              : "";
          const tickHtml =
            m.sender === "me" && !m.deleted
              ? getTickSvg(m.status || "sent")
              : "";
          const starHtml = m.starred
            ? `<span class="msg-meta-tag">★</span>`
            : "";
          const editHtml = m.edited
            ? `<span class="msg-meta-tag">(edited)</span>`
            : "";
          const reactionHtml = m.reaction
            ? `<span class="msg-reaction-badge">${m.reaction}</span>`
            : "";
          const quoteHtml = m.replyTo
            ? `<div class="reply-quote-box gulzar-bidi" dir="auto">${m.replyTo}</div>`
            : "";
          const footerTag = `<div class="msg-footer">${starHtml}${editHtml}<span class="msg-meta-tag">${formatTime(m.ts)}</span>${tickHtml}</div>${reactionHtml}`;

          const isLazyBlocked =
            privacyPrefs.dataSaver !== false &&
            m.sender === "them" &&
            !m.mediaRevealed &&
            (m.type === "audio" ||
              m.type === "video" ||
              (m.type === "image" && !m.viewOnce));

          if (m.viewOnce) {
            if (m.sender === "me") {
              div.innerHTML = `${senderTagHtml}${quoteHtml}<div class="view-once-pill">آپ نے View Once تصویر بھیجی</div>${footerTag}`;
            } else if (m.opened) {
              div.innerHTML = `${senderTagHtml}${quoteHtml}<div class="view-once-pill opened">یہ تصویر دیکھی جا چکی ہے</div>${footerTag}`;
            } else {
              div.innerHTML = `${senderTagHtml}${quoteHtml}<div class="view-once-pill" onclick="event.stopPropagation(); openViewOncePhoto(${idx})">تصویر دیکھنے کے لیے کلک کریں</div>${footerTag}`;
            }
          } else if (m.type === "poll") {
            const totalVotes = m.pollOptions.reduce(
              (sum, o) => sum + (o.voters?.length || 0),
              0,
            );
            const optsHtml = m.pollOptions
              .map((opt, oIdx) => {
                const count = opt.voters?.length || 0;
                const votedByMe = (opt.voters || []).includes(currentUsername);
                return `<button class="poll-opt-btn ${votedByMe ? "voted" : ""}" onclick="event.stopPropagation(); voteOnPoll(${idx}, ${oIdx})">
                  <span>${opt.label}</span>
                  <strong style="color:var(--accent)">${count} ووٹ</strong>
                </button>`;
              })
              .join("");
            div.innerHTML = `${senderTagHtml}${quoteHtml}<div class="poll-card"><div class="poll-title gulzar-bidi">${m.pollQuestion}</div>${optsHtml}<small style="color:var(--text-secondary)">کل ووٹ: ${totalVotes}</small></div>${footerTag}`;
          } else if (isLazyBlocked) {
            const labelMap = {
              audio: "وائس نوٹ لوڈ کریں",
              video: "ویڈیو لوڈ کریں",
              image: "تصویر لوڈ کریں",
            };
            div.innerHTML = `${senderTagHtml}${quoteHtml}<div class="lazy-media-placeholder" onclick="event.stopPropagation(); revealLazyMedia(${idx})">⬇ ${labelMap[m.type] || "فائل لوڈ کریں"}</div>${footerTag}`;
          } else if (m.type === "text") {
            div.innerHTML = `${senderTagHtml}${quoteHtml}<span class="msg-body" dir="auto">${linkifySafe(m.content)}</span>${footerTag}`;
          } else if (m.type === "audio") {
            const audId = "aud_" + idx;
            const fxBadge = m.voiceFx
              ? `<div style="font-size:10.5px; color:var(--accent); font-weight:700; margin-bottom:2px">${m.voiceFx}</div>`
              : "";
            div.innerHTML = `${senderTagHtml}${quoteHtml}${fxBadge}
              <div class="voice-player-box" onclick="event.stopPropagation()">
                <audio id="${audId}" controls playsinline preload="none" src="${m.content}" style="max-width:170px; height:32px"></audio>
                <button class="voice-speed-btn" onclick="toggleVoiceSpeed(this, '${audId}')">1x</button>
              </div>${footerTag}`;
          } else if (m.type === "image") {
            div.innerHTML = `${senderTagHtml}${quoteHtml}<img src="${m.content}" alt="${m.fileName}" loading="lazy" onclick="event.stopPropagation(); zoomFullImage('${m.content}')" style="max-width:100%; border-radius:12px"><a href="${m.content}" download="${m.fileName}" onclick="event.stopPropagation()" style="color:var(--accent); font-size:12px">ڈاؤن لوڈ</a>${footerTag}`;
          } else if (m.type === "video") {
            div.innerHTML = `${senderTagHtml}${quoteHtml}<video controls playsinline preload="none" src="${m.content}" style="max-width:230px; border-radius:12px"></video>${footerTag}`;
          } else {
            div.innerHTML = `${senderTagHtml}${quoteHtml}<a href="${m.content}" download="${m.fileName}" onclick="event.stopPropagation()" style="color:var(--accent)">${m.fileName}</a>${footerTag}`;
          }
          box.appendChild(div);
        });
        box.scrollTop = box.scrollHeight;
      }
    {/* </script> */}