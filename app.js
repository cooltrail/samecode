(() => {
  const PEER_PREFIX = "samecode-v1-";
  const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const MAX_PEOPLE = 6;
  const MAX_CHAT_TEXT = 400;
  const MAX_STATUS_TEXT = 40;
  const STATUS_PRESETS = [
    "I'm studying",
    "I'm gaming",
    "Be right back",
    "I'm working",
    "On a break",
    "Listening",
  ];
  const STICKERS = [
    { id: "wave", emoji: "👋", label: "Wave" },
    { id: "heart", emoji: "❤️", label: "Heart" },
    { id: "laugh", emoji: "😂", label: "Laugh" },
    { id: "fire", emoji: "🔥", label: "Fire" },
    { id: "thumbs", emoji: "👍", label: "Nice" },
    { id: "party", emoji: "🎉", label: "Party" },
    { id: "cool", emoji: "😎", label: "Cool" },
    { id: "sad", emoji: "😢", label: "Sad" },
    { id: "coffee", emoji: "☕", label: "Coffee" },
    { id: "sparkle", emoji: "✨", label: "Sparkle" },
    { id: "rocket", emoji: "🚀", label: "Rocket" },
    { id: "trophy", emoji: "🏆", label: "Win" },
  ];
  const STICKER_IDS = new Set(STICKERS.map((sticker) => sticker.id));
  const FEATURES = [
    { id: "chat", label: "Chat" },
    { id: "privateChat", label: "Private chat" },
    { id: "stickers", label: "Stickers" },
    { id: "screenShare", label: "Screen share" },
    { id: "statuses", label: "Statuses" },
    { id: "camera", label: "Camera" },
    { id: "microphone", label: "Microphone" },
  ];
  const FEATURE_IDS = FEATURES.map((feature) => feature.id);

  const homeEl = document.getElementById("home");
  const callEl = document.getElementById("call");
  const nameInput = document.getElementById("name-input");
  const codeInput = document.getElementById("code-input");
  const createPassInput = document.getElementById("create-pass-input");
  const joinPassInput = document.getElementById("join-pass-input");
  const createPresetList = document.getElementById("create-preset-list");
  const createBtn = document.getElementById("create-btn");
  const joinForm = document.getElementById("join-form");
  const homeError = document.getElementById("home-error");
  const roomCodeEl = document.getElementById("room-code");
  const roomPassLine = document.getElementById("room-pass-line");
  const roomPassValue = document.getElementById("room-pass-value");
  const copyPassBtn = document.getElementById("copy-pass-btn");
  const statusLine = document.getElementById("status-line");
  const videoGrid = document.getElementById("video-grid");
  const copyBtn = document.getElementById("copy-btn");
  const copyLinkBtn = document.getElementById("copy-link-btn");
  const muteBtn = document.getElementById("mute-btn");
  const camBtn = document.getElementById("cam-btn");
  const shareBtn = document.getElementById("share-btn");
  const statusBtn = document.getElementById("status-btn");
  const chatBtn = document.getElementById("chat-btn");
  const chatBadge = document.getElementById("chat-badge");
  const hostBtn = document.getElementById("host-btn");
  const leaveBtn = document.getElementById("leave-btn");
  const permBanner = document.getElementById("perm-banner");
  const callError = document.getElementById("call-error");
  const chatPanel = document.getElementById("chat-panel");
  const chatTitle = document.getElementById("chat-title");
  const chatCloseBtn = document.getElementById("chat-close-btn");
  const chatTabRoom = document.getElementById("chat-tab-room");
  const chatTabPrivate = document.getElementById("chat-tab-private");
  const roomPeople = document.getElementById("room-people");
  const chatPeople = document.getElementById("chat-people");
  const chatPrivateBanner = document.getElementById("chat-private-banner");
  const chatLog = document.getElementById("chat-log");
  const stickerPicker = document.getElementById("sticker-picker");
  const stickerBtn = document.getElementById("sticker-btn");
  const chatForm = document.getElementById("chat-form");
  const chatInput = document.getElementById("chat-input");
  const chatSendBtn = document.getElementById("chat-send-btn");
  const chatLock = document.getElementById("chat-lock");
  const hostPanel = document.getElementById("host-panel");
  const hostCloseBtn = document.getElementById("host-close-btn");
  const hostTabRoom = document.getElementById("host-tab-room");
  const hostTabPerson = document.getElementById("host-tab-person");
  const hostPeople = document.getElementById("host-people");
  const hostPerms = document.getElementById("host-perms");
  const hostNote = document.getElementById("host-note");
  const statusPanel = document.getElementById("status-panel");
  const statusCloseBtn = document.getElementById("status-close-btn");
  const statusCurrent = document.getElementById("status-current");
  const statusPresets = document.getElementById("status-presets");
  const statusForm = document.getElementById("status-form");
  const statusInput = document.getElementById("status-input");
  const statusClearBtn = document.getElementById("status-clear-btn");

  const state = {
    name: "",
    code: "",
    isHost: false,
    peer: null,
    cameraStream: null,
    localStream: null,
    screenStream: null,
    hostConn: null,
    dataConns: new Map(),
    mediaCalls: new Map(),
    members: new Map(),
    statuses: new Map(),
    status: "",
    sharingPeers: new Set(),
    muted: false,
    cameraOff: false,
    sharing: false,
    shareBusy: false,
    chatOpen: false,
    chatMode: "room",
    privatePeerId: "",
    roomMessages: [],
    privateThreads: new Map(),
    seenChatIds: new Set(),
    unreadRoom: 0,
    unreadPrivate: new Map(),
    statusOpen: false,
    hostOpen: false,
    hostMode: "room",
    hostPeerId: "",
    roomPerms: defaultPerms(),
    personPerms: new Map(),
    createPerms: defaultPerms(),
    meetingPass: "",
    joinPass: "",
    authedPeers: new Set(),
  };

  nameInput.value = localStorage.getItem("samecode-name") || "";
  state.status = sanitizeStatus(localStorage.getItem("samecode-status") || "");

  const params = new URLSearchParams(location.search);
  const linkedRoom = (params.get("room") || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (linkedRoom) codeInput.value = linkedRoom;
  stripSecretParams();

  renderStickerPicker();
  renderStatusPresets();
  renderCreatePresets();
  refreshStatusUi();

  createBtn.addEventListener("click", () => startRoom({ create: true }));
  joinForm.addEventListener("submit", (event) => {
    event.preventDefault();
    startRoom({ create: false });
  });
  copyBtn.addEventListener("click", () => copyText(state.code, copyBtn, "Copy code"));
  copyLinkBtn.addEventListener("click", () => {
    copyText(shareUrl(), copyLinkBtn, "Copy link");
  });
  copyPassBtn.addEventListener("click", () => copyText(state.meetingPass, copyPassBtn, "Copy pass"));
  muteBtn.addEventListener("click", toggleMute);
  camBtn.addEventListener("click", toggleCamera);
  shareBtn.addEventListener("click", toggleScreenShare);
  statusBtn.addEventListener("click", toggleStatusPanel);
  statusCloseBtn.addEventListener("click", () => setStatusOpen(false));
  statusPanel.addEventListener("click", (event) => {
    if (event.target === statusPanel) setStatusOpen(false);
  });
  statusForm.addEventListener("submit", (event) => {
    event.preventDefault();
    applyLocalStatus(statusInput.value);
  });
  statusClearBtn.addEventListener("click", () => applyLocalStatus(""));
  chatBtn.addEventListener("click", toggleChatPanel);
  hostBtn.addEventListener("click", toggleHostPanel);
  hostCloseBtn.addEventListener("click", () => setHostOpen(false));
  hostPanel.addEventListener("click", (event) => {
    if (event.target === hostPanel) setHostOpen(false);
  });
  hostTabRoom.addEventListener("click", () => setHostMode("room"));
  hostTabPerson.addEventListener("click", () => setHostMode("person"));
  chatCloseBtn.addEventListener("click", () => setChatOpen(false));
  chatTabRoom.addEventListener("click", () => setChatMode("room"));
  chatTabPrivate.addEventListener("click", () => setChatMode("private"));
  stickerBtn.addEventListener("click", toggleStickerPicker);
  chatForm.addEventListener("submit", (event) => {
    event.preventDefault();
    sendCurrentChat({ text: chatInput.value });
  });
  leaveBtn.addEventListener("click", () => leaveRoom(true));
  window.addEventListener("beforeunload", () => leaveRoom(false));
  window.addEventListener("resize", syncChatLayout);
  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (state.hostOpen) setHostOpen(false);
    else if (state.statusOpen) setStatusOpen(false);
  });

  function showError(message) {
    homeError.hidden = !message;
    homeError.textContent = message || "";
  }

  function showCallError(message) {
    callError.hidden = !message;
    callError.textContent = message || "";
  }

  function setStatus(message) {
    statusLine.textContent = message;
  }

  function makeCode(length = 6) {
    const bytes = crypto.getRandomValues(new Uint8Array(length));
    return Array.from(bytes, (n) => CODE_CHARS[n % CODE_CHARS.length]).join("");
  }

  function makeChatId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function cleanCode(value) {
    return String(value || "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 8);
  }

  function displayName() {
    const typed = nameInput.value.trim();
    return typed || "Guest";
  }

  function sanitizePass(value) {
    return String(value || "").trim().slice(0, 32);
  }

  function stripSecretParams() {
    const url = new URL(location.href);
    let changed = false;
    for (const key of ["pass", "password", "pwd", "meetingPass"]) {
      if (url.searchParams.has(key)) {
        url.searchParams.delete(key);
        changed = true;
      }
    }
    if (changed) history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
  }

  function shareUrl() {
    const url = new URL(location.href);
    url.search = "";
    url.hash = "";
    url.searchParams.set("room", state.code);
    return url.toString();
  }

  function renderCreatePresets() {
    createPresetList.innerHTML = "";
    for (const feature of FEATURES) {
      const row = document.createElement("div");
      row.className = "create-preset";
      const name = document.createElement("div");
      name.className = "create-preset-name";
      name.textContent = feature.label;
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "create-preset-toggle";
      toggle.dataset.feature = feature.id;
      const sync = () => {
        const allowed = Boolean(state.createPerms[feature.id]);
        toggle.setAttribute("aria-pressed", String(allowed));
        toggle.textContent = allowed ? "On" : "Off";
      };
      toggle.addEventListener("click", () => {
        state.createPerms[feature.id] = !state.createPerms[feature.id];
        sync();
      });
      sync();
      row.append(name, toggle);
      createPresetList.appendChild(row);
    }
  }

  function refreshRoomPassUi() {
    const show = Boolean(state.isHost && state.meetingPass);
    roomPassLine.hidden = !show;
    roomPassValue.textContent = show ? state.meetingPass : "";
  }

  function sanitizeStatus(value) {
    return String(value || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, MAX_STATUS_TEXT);
  }

  function statusOf(peerId) {
    if (!peerId) return "";
    if (peerId === state.peer?.id || peerId === "local") return state.status;
    return state.statuses.get(peerId) || "";
  }

  function isPhoneLayout() {
    return window.matchMedia("(max-width: 860px)").matches;
  }

  function defaultPerms() {
    return {
      chat: true,
      privateChat: true,
      stickers: true,
      screenShare: true,
      statuses: true,
      camera: true,
      microphone: true,
    };
  }

  function sanitizePerms(value) {
    const next = defaultPerms();
    if (!value || typeof value !== "object") return next;
    for (const id of FEATURE_IDS) {
      if (typeof value[id] === "boolean") next[id] = value[id];
    }
    return next;
  }

  function sanitizePersonPerms(value) {
    const next = {};
    if (!value || typeof value !== "object") return next;
    for (const id of FEATURE_IDS) {
      if (typeof value[id] === "boolean") next[id] = value[id];
    }
    return next;
  }

  function snapshotPerms() {
    const people = {};
    for (const [id, perms] of state.personPerms) {
      const clean = sanitizePersonPerms(perms);
      if (Object.keys(clean).length) people[id] = clean;
    }
    return {
      type: "perms",
      room: sanitizePerms(state.roomPerms),
      people,
    };
  }

  function applyPermSnapshot(snapshot) {
    state.roomPerms = sanitizePerms(snapshot?.room);
    state.personPerms = new Map();
    const people = snapshot?.people && typeof snapshot.people === "object" ? snapshot.people : {};
    for (const [id, perms] of Object.entries(people)) {
      const clean = sanitizePersonPerms(perms);
      if (Object.keys(clean).length) state.personPerms.set(id, clean);
    }
    enforceLocalPermissions();
    refreshPermissionUi();
  }

  function hostPeerId() {
    if (state.isHost) return state.peer?.id || "";
    return state.code ? PEER_PREFIX + state.code : "";
  }

  function canUse(feature, peerId = state.peer?.id) {
    if (!FEATURE_IDS.includes(feature)) return true;
    if (!peerId) return Boolean(state.roomPerms[feature]);
    if (peerId === hostPeerId()) return true;
    const override = state.personPerms.get(peerId);
    if (override && typeof override[feature] === "boolean") return override[feature];
    return Boolean(state.roomPerms[feature]);
  }

  function blockedFeatureLabels(peerId = state.peer?.id) {
    return FEATURES.filter((feature) => !canUse(feature.id, peerId)).map((feature) => feature.label);
  }

  function sendPerms() {
    if (!state.isHost) return;
    broadcast(snapshotPerms());
  }

  function enforceLocalPermissions() {
    if (!state.peer?.id || state.isHost) {
      refreshPermissionUi();
      return;
    }

    if (!canUse("microphone") && !state.muted) {
      state.muted = true;
      state.cameraStream?.getAudioTracks().forEach((track) => {
        track.enabled = false;
      });
    }

    if (!canUse("camera") && !state.cameraOff) {
      state.cameraOff = true;
      state.cameraStream?.getVideoTracks().forEach((track) => {
        track.enabled = false;
      });
      updateLocalFallback();
    }

    if (!canUse("screenShare") && state.sharing) {
      stopScreenShare();
    }

    if (!canUse("statuses")) {
      if (state.status) {
        state.status = "";
        sendStatusState();
      }
      if (state.statusOpen) setStatusOpen(false);
    }

    if (!canUse("stickers") && !stickerPicker.hidden) setStickerPicker(false);
    if (state.chatMode === "private" && !canUse("privateChat") && canUse("chat")) {
      state.chatMode = "room";
    }

    refreshStatusUi();
    refreshChatUi();
    updateControlButtons();
  }

  function refreshPermissionUi() {
    const labels = blockedFeatureLabels();
    if (!state.isHost && labels.length) {
      permBanner.hidden = false;
      permBanner.textContent = `The host blocked: ${labels.join(", ")}.`;
    } else {
      permBanner.hidden = true;
      permBanner.textContent = "";
    }
    hostBtn.hidden = !state.isHost;
    if (!state.isHost && state.hostOpen) setHostOpen(false);
    if (state.hostOpen) renderHostPanel();
    updateControlButtons();
    refreshChatUi();
  }

  async function getMedia() {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("This browser cannot use a camera or microphone.");
    }
    try {
      return await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: { echoCancellation: true, noiseSuppression: true },
      });
    } catch (error) {
      try {
        return await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      } catch {
        throw new Error("Allow camera and microphone access to join the call.");
      }
    }
  }

  function waitForPeerOpen(peer) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Could not reach the free call network. Check your internet and try again.")), 12000);
      peer.on("open", (id) => {
        clearTimeout(timer);
        resolve(id);
      });
      peer.on("error", (error) => {
        clearTimeout(timer);
        reject(error);
      });
    });
  }

  async function startRoom({ create }) {
    showError("");
    showCallError("");
    if (typeof Peer === "undefined") {
      showError("The call library did not load. Refresh the page and try again.");
      return;
    }

    const code = create ? makeCode() : cleanCode(codeInput.value);
    if (!create && code.length < 4) {
      showError("Enter the room code you were given.");
      return;
    }

    createBtn.disabled = true;
    state.name = displayName();
    localStorage.setItem("samecode-name", nameInput.value.trim());

    try {
      state.cameraStream = await getMedia();
      state.localStream = state.cameraStream;
      state.code = code;
      state.isHost = create;
      state.muted = false;
      state.sharing = false;
      state.cameraOff = !state.cameraStream.getVideoTracks().length;
      state.roomPerms = create ? sanitizePerms(state.createPerms) : defaultPerms();
      state.personPerms = new Map();
      state.hostMode = "room";
      state.hostPeerId = "";
      state.meetingPass = create ? sanitizePass(createPassInput.value) : "";
      state.joinPass = create ? "" : sanitizePass(joinPassInput.value);
      state.authedPeers = new Set();
      updateControlButtons();
      refreshPermissionUi();

      if (create) {
        await openHostPeer(code);
      } else {
        await openGuestPeer(code);
      }

      homeEl.hidden = true;
      callEl.hidden = false;
      roomCodeEl.textContent = state.code;
      refreshRoomPassUi();
      addLocalTile();
      resetChatState();
      setChatOpen(!isPhoneLayout());
      refreshPermissionUi();
      setStatus(create ? "Waiting for someone with this code…" : "Joining the room…");
      history.replaceState({}, "", `?room=${encodeURIComponent(state.code)}`);
    } catch (error) {
      leaveRoom(false);
      const message = error?.type === "unavailable-id"
        ? "That room code is busy. Create a new room."
        : error?.message || "Could not start the call.";
      showError(message);
    } finally {
      createBtn.disabled = false;
    }
  }

  async function openHostPeer(code, attempt = 0) {
    const peer = new Peer(PEER_PREFIX + code, { debug: 0 });
    state.peer = peer;
    try {
      await waitForPeerOpen(peer);
    } catch (error) {
      peer.destroy();
      if (error?.type === "unavailable-id" && attempt < 4) {
        state.code = makeCode();
        return openHostPeer(state.code, attempt + 1);
      }
      throw error;
    }

    state.members.set(peer.id, state.name);
    state.authedPeers.add(peer.id);
    wirePeer(peer);
    setStatus("Waiting for someone with this code…");
  }

  async function openGuestPeer(code) {
    const peer = new Peer({ debug: 0 });
    state.peer = peer;
    await waitForPeerOpen(peer);
    state.members.set(peer.id, state.name);
    wirePeer(peer);

    const hostId = PEER_PREFIX + code;
    let lastError = new Error("No room found with that code. Check the code and try again.");

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const conn = peer.connect(hostId, { reliable: true });
      state.hostConn = conn;
      conn.on("close", () => {
        if (!callEl.hidden) setStatus("The host left. You can keep talking, but new people cannot join this code.");
      });
      try {
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error("No room found with that code. Check the code and try again.")), 12000);
          const fail = (error) => {
            clearTimeout(timer);
            reject(error instanceof Error ? error : new Error("No room found with that code. Check the code and try again."));
          };
          const succeed = () => {
            conn.send({
              type: "hello",
              name: state.name,
              sharing: state.sharing,
              status: state.status,
              pass: state.joinPass,
            });
          };
          const onData = (message) => {
            if (!message || typeof message !== "object") return;
            if (message.type === "welcome") {
              clearTimeout(timer);
              conn.off?.("data", onData);
              conn.on("data", (next) => onHostMessage(next));
              onHostMessage(message);
              resolve();
            } else if (message.type === "auth-failed") {
              clearTimeout(timer);
              reject(new Error(message.needed
                ? "This room needs the meeting pass."
                : "That meeting pass is wrong."));
            } else if (message.type === "full") {
              clearTimeout(timer);
              reject(new Error("That room is full."));
            }
          };
          conn.on("data", onData);
          if (conn.open) succeed();
          else conn.on("open", succeed);
          conn.on("error", () => fail());
          const onPeerError = (error) => {
            if (error?.type === "peer-unavailable") fail();
          };
          peer.on("error", onPeerError);
        });
        return;
      } catch (error) {
        lastError = error;
        try {
          conn.close();
        } catch {
          /* already closed */
        }
        const message = error?.message || "";
        if (message.includes("meeting pass") || message.includes("room is full")) throw error;
        if (attempt < 2) await wait(700);
      }
    }

    throw lastError;
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function wirePeer(peer) {
    peer.on("call", (call) => {
      if (state.isHost && call.peer !== state.peer?.id && !state.authedPeers.has(call.peer)) {
        try {
          call.close();
        } catch {
          /* already closed */
        }
        return;
      }
      call.answer(state.localStream);
      attachMediaCall(call, true);
    });

    peer.on("connection", (conn) => {
      if (!state.isHost) return;
      const onOpen = () => {
        if (state.members.size >= MAX_PEOPLE) {
          conn.send({ type: "full" });
          conn.close();
          return;
        }
      };
      if (conn.open) onOpen();
      else conn.on("open", onOpen);
      conn.on("data", (message) => onGuestMessage(conn, message));
      conn.on("close", () => dropMember(conn.peer));
    });

    peer.on("disconnected", () => {
      if (!peer.destroyed) peer.reconnect();
    });

    peer.on("error", (error) => {
      if (error?.type === "peer-unavailable") return;
      setStatus(error?.message || "A connection problem happened.");
    });
  }

  function sharingList() {
    const ids = [...state.sharingPeers];
    if (state.sharing && state.peer?.id) ids.push(state.peer.id);
    return ids;
  }

  function onGuestMessage(conn, message) {
    if (!message || typeof message !== "object") return;
    if (message.type !== "hello" && !state.authedPeers.has(conn.peer)) return;
    if (message.type === "hello") {
      if (state.members.size >= MAX_PEOPLE && !state.members.has(conn.peer)) {
        conn.send({ type: "full" });
        conn.close();
        return;
      }
      const offered = sanitizePass(message.pass);
      if (state.meetingPass && offered !== state.meetingPass) {
        conn.send({ type: "auth-failed", needed: !offered });
        conn.close();
        return;
      }
      const name = String(message.name || "Guest").slice(0, 24);
      const status = sanitizeStatus(message.status);
      state.authedPeers.add(conn.peer);
      state.dataConns.set(conn.peer, conn);
      state.members.set(conn.peer, name);
      setPeerStatus(conn.peer, status);
      setPeerSharing(conn.peer, Boolean(message.sharing));
      const others = [...state.members.entries()]
        .filter(([id]) => id !== conn.peer)
        .map(([id, memberName]) => ({
          id,
          name: memberName,
          sharing: state.sharingPeers.has(id) || (id === state.peer?.id && state.sharing),
          status: statusOf(id),
        }));
      conn.send({
        type: "welcome",
        peers: others,
        sharing: sharingList(),
        perms: snapshotPerms(),
      });
      broadcast({ type: "peer-joined", id: conn.peer, name, sharing: Boolean(message.sharing), status }, conn.peer);
      refreshStatus();
      refreshChatUi();
      if (state.hostOpen) renderHostPanel();
    }
    if (message.type === "sharing") {
      if (message.on && !canUse("screenShare", conn.peer)) {
        conn.send(snapshotPerms());
        return;
      }
      setPeerSharing(conn.peer, Boolean(message.on));
      broadcast({ type: "sharing", id: conn.peer, on: Boolean(message.on) }, conn.peer);
    }
    if (message.type === "status") {
      if (!canUse("statuses", conn.peer)) {
        setPeerStatus(conn.peer, "");
        broadcast({ type: "status", id: conn.peer, status: "" }, conn.peer);
        conn.send(snapshotPerms());
        return;
      }
      const status = sanitizeStatus(message.status);
      setPeerStatus(conn.peer, status);
      broadcast({ type: "status", id: conn.peer, status }, conn.peer);
    }
    if (message.type === "chat") {
      routeChat(message, conn.peer);
    }
  }

  function onHostMessage(message) {
    if (!message || typeof message !== "object") return;
    if (message.type === "full") {
      leaveRoom(true);
      showError("That room is full.");
      return;
    }
    if (message.type === "auth-failed") {
      leaveRoom(true);
      showError(message.needed ? "This room needs the meeting pass." : "That meeting pass is wrong.");
      return;
    }
    if (message.type === "welcome") {
      for (const person of message.peers || []) {
        state.members.set(person.id, person.name || "Guest");
        setPeerStatus(person.id, person.status);
        setPeerSharing(person.id, Boolean(person.sharing));
        callPeer(person.id);
      }
      for (const id of message.sharing || []) setPeerSharing(id, true);
      if (message.perms) applyPermSnapshot(message.perms);
      refreshStatus();
      refreshChatUi();
    }
    if (message.type === "perms") {
      applyPermSnapshot(message);
    }
    if (message.type === "peer-joined") {
      state.members.set(message.id, message.name || "Guest");
      setPeerStatus(message.id, message.status);
      setPeerSharing(message.id, Boolean(message.sharing));
      refreshStatus();
      refreshChatUi();
    }
    if (message.type === "peer-left") {
      dropMember(message.id, false);
    }
    if (message.type === "rename") {
      state.members.set(message.id, message.name || "Guest");
      updateTileName(message.id, message.name || "Guest");
      refreshChatUi();
    }
    if (message.type === "sharing") {
      setPeerSharing(message.id, Boolean(message.on));
    }
    if (message.type === "status") {
      setPeerStatus(message.id, message.status);
    }
    if (message.type === "chat") {
      receiveChat(sanitizeChat(message, message.from));
    }
  }

  function callPeer(peerId) {
    if (!state.peer || peerId === state.peer.id || state.mediaCalls.has(peerId)) return;
    const call = state.peer.call(peerId, state.localStream, {
      metadata: { name: state.name, sharing: state.sharing, status: state.status },
    });
    if (call) attachMediaCall(call, false);
  }

  function attachMediaCall(call, incoming) {
    const peerId = call.peer;
    const previous = state.mediaCalls.get(peerId);
    state.mediaCalls.set(peerId, call);
    if (incoming && call.metadata?.name) {
      state.members.set(peerId, String(call.metadata.name).slice(0, 24));
    }
    if (incoming && call.metadata?.status) setPeerStatus(peerId, call.metadata.status);
    if (call.metadata?.sharing) setPeerSharing(peerId, true);
    const remoteName = state.members.get(peerId) || "Guest";

    call.on("stream", (stream) => {
      upsertRemoteTile(peerId, stream, state.members.get(peerId) || remoteName);
      refreshStatus();
      refreshChatUi();
    });
    call.on("close", () => {
      if (state.mediaCalls.get(peerId) === call) dropMember(peerId, false);
    });
    call.on("error", () => {
      if (state.mediaCalls.get(peerId) === call) dropMember(peerId, false);
    });
    if (previous && previous !== call) {
      try {
        previous.close();
      } catch {
        /* already closed */
      }
    }
  }

  function broadcast(message, exceptId) {
    for (const [id, conn] of state.dataConns) {
      if (id !== exceptId && conn.open) conn.send(message);
    }
  }

  function sendSharingState() {
    const payload = { type: "sharing", on: state.sharing };
    if (state.isHost) {
      broadcast({ type: "sharing", id: state.peer?.id, on: state.sharing });
    } else if (state.hostConn?.open) {
      state.hostConn.send(payload);
    }
  }

  function sendStatusState() {
    if (!state.peer?.id) return;
    if (state.isHost) {
      broadcast({ type: "status", id: state.peer.id, status: state.status });
    } else if (state.hostConn?.open) {
      state.hostConn.send({ type: "status", status: state.status });
    }
  }

  function dropMember(peerId, notifyHost = true) {
    if (!peerId || peerId === state.peer?.id) return;
    state.members.delete(peerId);
    state.statuses.delete(peerId);
    state.sharingPeers.delete(peerId);
    const call = state.mediaCalls.get(peerId);
    if (call) {
      state.mediaCalls.delete(peerId);
      call.close();
    }
    const conn = state.dataConns.get(peerId);
    if (conn) {
      conn.close();
      state.dataConns.delete(peerId);
    }
    removeTile(peerId);
    if (state.privatePeerId === peerId) {
      state.privatePeerId = "";
    }
    if (state.personPerms.has(peerId))     state.personPerms.delete(peerId);
    state.authedPeers.delete(peerId);
    if (state.hostPeerId === peerId) state.hostPeerId = "";
    if (state.isHost && notifyHost) {
      broadcast({ type: "peer-left", id: peerId });
      sendPerms();
    }
    refreshStatus();
    refreshChatUi();
    if (state.hostOpen) renderHostPanel();
  }

  function addLocalTile() {
    upsertTile("local", state.localStream, localTileName(), true);
    const video = document.querySelector("#tile-local video");
    if (video) video.muted = true;
    updateLocalFallback();
  }

  function localTileName() {
    return state.sharing ? `${state.name} (you, sharing)` : `${state.name} (you)`;
  }

  function upsertRemoteTile(peerId, stream, name) {
    upsertTile(peerId, stream, remoteTileName(peerId, name), false);
  }

  function remoteTileName(peerId, name) {
    return state.sharingPeers.has(peerId) ? `${name} (sharing)` : name;
  }

  function upsertTile(id, stream, name, local) {
    let tile = document.getElementById(`tile-${id}`);
    if (!tile) {
      tile = document.createElement("article");
      tile.className = `tile${local ? " local" : ""}`;
      tile.id = `tile-${id}`;
      tile.innerHTML = `<video autoplay playsinline></video><div class="tile-fallback" hidden>Camera off</div><div class="tile-meta"><div class="tile-name"></div><div class="tile-status" hidden></div></div>`;
      videoGrid.appendChild(tile);
    }
    const video = tile.querySelector("video");
    video.srcObject = stream;
    video.muted = local;
    video.play().catch(() => {});
    tile.querySelector(".tile-name").textContent = name;
    updateTileStatus(local ? "local" : id);
    const sharing = local ? state.sharing : state.sharingPeers.has(id);
    tile.classList.toggle("sharing", sharing);
  }

  function updateTileStatus(tileId) {
    const tile = document.getElementById(`tile-${tileId}`);
    if (!tile) return;
    const statusEl = tile.querySelector(".tile-status");
    if (!statusEl) return;
    const status = statusOf(tileId);
    statusEl.hidden = !status;
    statusEl.textContent = status;
  }

  function updateTileName(peerId, name) {
    const tile = document.getElementById(`tile-${peerId}`);
    if (tile) tile.querySelector(".tile-name").textContent = remoteTileName(peerId, name);
  }

  function setPeerSharing(peerId, sharing) {
    if (!peerId || peerId === state.peer?.id) return;
    if (sharing) state.sharingPeers.add(peerId);
    else state.sharingPeers.delete(peerId);
    const tile = document.getElementById(`tile-${peerId}`);
    if (!tile) return;
    tile.classList.toggle("sharing", sharing);
    const name = state.members.get(peerId) || "Guest";
    tile.querySelector(".tile-name").textContent = remoteTileName(peerId, name);
    updateTileStatus(peerId);
  }

  function setPeerStatus(peerId, status) {
    if (!peerId || peerId === state.peer?.id) return;
    const clean = sanitizeStatus(status);
    if (clean) state.statuses.set(peerId, clean);
    else state.statuses.delete(peerId);
    updateTileStatus(peerId);
    refreshChatUi();
  }

  function removeTile(peerId) {
    document.getElementById(`tile-${peerId}`)?.remove();
  }

  function updateLocalFallback() {
    const tile = document.getElementById("tile-local");
    if (!tile) return;
    const fallback = tile.querySelector(".tile-fallback");
    fallback.hidden = state.sharing || !state.cameraOff;
    tile.classList.toggle("sharing", state.sharing);
    tile.querySelector(".tile-name").textContent = localTileName();
    updateTileStatus("local");
  }

  function refreshStatus() {
    if (state.sharing) {
      setStatus("You are sharing your screen");
      return;
    }
    const count = Math.max(state.members.size, videoGrid.children.length);
    if (count <= 1) {
      setStatus(state.isHost ? "Waiting for someone with this code…" : "Waiting for others…");
    } else {
      setStatus(`${count} people in this room`);
    }
  }

  function toggleMute() {
    if (!canUse("microphone")) {
      showCallError("The host blocked your microphone.");
      return;
    }
    state.muted = !state.muted;
    state.cameraStream?.getAudioTracks().forEach((track) => {
      track.enabled = !state.muted;
    });
    updateControlButtons();
    showCallError("");
  }

  function toggleCamera() {
    if (!canUse("camera")) {
      showCallError("The host blocked your camera.");
      return;
    }
    const tracks = state.cameraStream?.getVideoTracks() || [];
    if (!tracks.length) return;
    state.cameraOff = !state.cameraOff;
    tracks.forEach((track) => {
      track.enabled = !state.cameraOff;
    });
    updateControlButtons();
    updateLocalFallback();
    showCallError("");
  }

  function canShareScreen() {
    return Boolean(navigator.mediaDevices?.getDisplayMedia);
  }

  function buildOutboundStream(videoTrack) {
    const stream = new MediaStream();
    state.cameraStream?.getAudioTracks().forEach((track) => stream.addTrack(track));
    if (videoTrack) stream.addTrack(videoTrack);
    return stream;
  }

  function videoSender(pc) {
    const senders = pc.getSenders();
    return senders.find((sender) => sender.track?.kind === "video")
      || senders.find((sender) => {
        const transceiver = pc.getTransceivers?.().find((item) => item.sender === sender);
        return transceiver?.receiver?.track?.kind === "video";
      });
  }

  async function replaceOutgoingVideo(track) {
    let needsRecall = false;
    for (const call of state.mediaCalls.values()) {
      const pc = call.peerConnection;
      if (!pc) {
        needsRecall = true;
        continue;
      }
      const sender = videoSender(pc);
      try {
        if (sender) {
          await sender.replaceTrack(track || null);
        } else if (track) {
          pc.addTrack(track, state.localStream);
          needsRecall = true;
        }
      } catch {
        needsRecall = true;
      }
    }
    if (needsRecall) recallAllPeers();
  }

  function recallAllPeers() {
    const ids = [...state.mediaCalls.keys()];
    for (const peerId of ids) {
      const old = state.mediaCalls.get(peerId);
      state.mediaCalls.delete(peerId);
      try {
        old?.close();
      } catch {
        /* already closed */
      }
      callPeer(peerId);
    }
  }

  async function toggleScreenShare() {
    if (state.shareBusy) return;
    showCallError("");
    if (state.sharing) {
      await stopScreenShare();
      return;
    }
    if (!canUse("screenShare")) {
      showCallError("The host blocked screen share.");
      return;
    }
    await startScreenShare();
  }

  async function startScreenShare() {
    if (!canUse("screenShare")) {
      showCallError("The host blocked screen share.");
      return;
    }
    if (!canShareScreen()) {
      showCallError("This browser cannot share a screen. Try Chrome, Edge, or Firefox on a computer.");
      return;
    }

    state.shareBusy = true;
    shareBtn.disabled = true;
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: "always" },
        audio: false,
      });
      const screenTrack = screenStream.getVideoTracks()[0];
      if (!screenTrack) {
        screenStream.getTracks().forEach((track) => track.stop());
        showCallError("No screen was available to share.");
        return;
      }

      state.screenStream = screenStream;
      state.sharing = true;
      screenTrack.addEventListener("ended", () => {
        stopScreenShare();
      });

      state.localStream = buildOutboundStream(screenTrack);
      await replaceOutgoingVideo(screenTrack);
      addLocalTile();
      sendSharingState();
      updateControlButtons();
      refreshStatus();
    } catch (error) {
      const name = error?.name || "";
      if (name === "NotAllowedError" || name === "AbortError") {
        showCallError("Screen share was cancelled or blocked.");
      } else if (name === "NotFoundError") {
        showCallError("No screen was available to share.");
      } else if (name === "NotSupportedError" || name === "TypeError") {
        showCallError("This browser cannot share a screen. Try Chrome, Edge, or Firefox on a computer.");
      } else {
        showCallError(error?.message || "Could not start screen share.");
      }
    } finally {
      state.shareBusy = false;
      shareBtn.disabled = false;
    }
  }

  async function stopScreenShare() {
    if (!state.sharing && !state.screenStream) return;
    const screen = state.screenStream;
    state.screenStream = null;
    state.sharing = false;
    screen?.getTracks().forEach((track) => {
      track.onended = null;
      track.stop();
    });

    const cameraTrack = state.cameraStream?.getVideoTracks()[0] || null;
    if (cameraTrack) cameraTrack.enabled = !state.cameraOff;
    state.localStream = buildOutboundStream(cameraTrack);
    await replaceOutgoingVideo(cameraTrack);
    addLocalTile();
    sendSharingState();
    updateControlButtons();
    updateLocalFallback();
    refreshStatus();
    showCallError("");
  }

  function updateControlButtons() {
    const micAllowed = canUse("microphone");
    const camAllowed = canUse("camera");
    const shareAllowed = canUse("screenShare");
    const statusAllowed = canUse("statuses");
    muteBtn.disabled = !micAllowed;
    muteBtn.setAttribute("aria-pressed", String(state.muted || !micAllowed));
    muteBtn.textContent = !micAllowed ? "Mic blocked" : (state.muted ? "Unmute" : "Mute");
    camBtn.disabled = !camAllowed;
    camBtn.setAttribute("aria-pressed", String(state.cameraOff || !camAllowed));
    camBtn.textContent = !camAllowed ? "Camera blocked" : (state.cameraOff ? "Camera on" : "Camera off");
    shareBtn.disabled = state.shareBusy || (!shareAllowed && !state.sharing);
    shareBtn.setAttribute("aria-pressed", String(state.sharing));
    shareBtn.textContent = !shareAllowed ? "Share blocked" : (state.sharing ? "Stop sharing" : "Share screen");
    chatBtn.setAttribute("aria-pressed", String(state.chatOpen));
    statusBtn.disabled = !statusAllowed;
    statusBtn.setAttribute("aria-pressed", String(Boolean(state.status) || state.statusOpen));
    statusBtn.setAttribute("aria-expanded", String(state.statusOpen));
    statusBtn.textContent = !statusAllowed ? "Status blocked" : (state.status ? "Status set" : "Status");
    hostBtn.hidden = !state.isHost;
    hostBtn.setAttribute("aria-pressed", String(state.hostOpen));
    hostBtn.setAttribute("aria-expanded", String(state.hostOpen));
  }

  function renderStatusPresets() {
    statusPresets.innerHTML = "";
    for (const preset of STATUS_PRESETS) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "status-choice";
      button.dataset.status = preset;
      button.textContent = preset;
      button.addEventListener("click", () => applyLocalStatus(preset));
      statusPresets.appendChild(button);
    }
  }

  function refreshStatusUi() {
    statusCurrent.textContent = state.status ? `Showing: ${state.status}` : "No status set.";
    statusInput.value = state.status;
    for (const button of statusPresets.querySelectorAll(".status-choice")) {
      button.setAttribute("aria-pressed", String(button.dataset.status === state.status));
    }
    updateControlButtons();
    updateTileStatus("local");
  }

  function setStatusOpen(open) {
    state.statusOpen = Boolean(open);
    statusPanel.hidden = !state.statusOpen;
    if (state.statusOpen) {
      refreshStatusUi();
      statusInput.focus();
    }
    updateControlButtons();
  }

  function toggleStatusPanel() {
    if (!canUse("statuses")) {
      showCallError("The host blocked statuses.");
      return;
    }
    setStatusOpen(!state.statusOpen);
  }

  function applyLocalStatus(value) {
    if (!canUse("statuses")) {
      showCallError("The host blocked statuses.");
      setStatusOpen(false);
      return;
    }
    state.status = sanitizeStatus(value);
    if (state.status) localStorage.setItem("samecode-status", state.status);
    else localStorage.removeItem("samecode-status");
    refreshStatusUi();
    refreshChatUi();
    sendStatusState();
    setStatusOpen(false);
  }

  function renderStickerPicker() {
    stickerPicker.innerHTML = "";
    for (const sticker of STICKERS) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "sticker-choice";
      button.dataset.sticker = sticker.id;
      button.title = sticker.label;
      button.setAttribute("aria-label", `Send ${sticker.label} sticker`);
      button.textContent = sticker.emoji;
      button.addEventListener("click", () => {
        if (!canUse("stickers")) {
          showCallError("The host blocked stickers.");
          return;
        }
        sendCurrentChat({ sticker: sticker.id });
        setStickerPicker(false);
      });
      stickerPicker.appendChild(button);
    }
  }

  function stickerById(id) {
    return STICKERS.find((sticker) => sticker.id === id) || null;
  }

  function resetChatState() {
    state.chatMode = "room";
    state.privatePeerId = "";
    state.roomMessages = [];
    state.privateThreads = new Map();
    state.seenChatIds = new Set();
    state.unreadRoom = 0;
    state.unreadPrivate = new Map();
    chatInput.value = "";
    setStickerPicker(false);
    refreshChatUi();
  }

  function otherMembers() {
    return [...state.members.entries()].filter(([id]) => id !== state.peer?.id);
  }

  function threadKey(peerId) {
    return peerId || "";
  }

  function getPrivateThread(peerId) {
    const key = threadKey(peerId);
    if (!state.privateThreads.has(key)) state.privateThreads.set(key, []);
    return state.privateThreads.get(key);
  }

  function unreadTotal() {
    let total = state.unreadRoom;
    for (const count of state.unreadPrivate.values()) total += count;
    return total;
  }

  function setChatOpen(open) {
    state.chatOpen = Boolean(open);
    chatPanel.hidden = !state.chatOpen;
    callEl.classList.toggle("chat-closed", !state.chatOpen);
    if (state.chatOpen) {
      markVisibleChatRead();
    }
    updateControlButtons();
    updateChatBadge();
    refreshChatUi();
  }

  function toggleChatPanel() {
    setChatOpen(!state.chatOpen);
  }

  function syncChatLayout() {
    if (callEl.hidden) return;
    if (!isPhoneLayout() && !state.chatOpen) setChatOpen(true);
  }

  function setChatMode(mode) {
    if (mode === "private" && !canUse("privateChat")) {
      showCallError("The host blocked private chat.");
      state.chatMode = "room";
      refreshChatUi();
      return;
    }
    state.chatMode = mode === "private" ? "private" : "room";
    if (state.chatMode === "private" && !state.privatePeerId) {
      const first = otherMembers()[0];
      if (first) state.privatePeerId = first[0];
    }
    markVisibleChatRead();
    refreshChatUi();
    chatInput.focus();
  }

  function selectPrivatePeer(peerId) {
    if (!canUse("privateChat")) {
      showCallError("The host blocked private chat.");
      return;
    }
    state.chatMode = "private";
    state.privatePeerId = peerId;
    markVisibleChatRead();
    refreshChatUi();
    chatInput.focus();
  }

  function toggleStickerPicker() {
    if (!canUse("stickers")) {
      showCallError("The host blocked stickers.");
      return;
    }
    setStickerPicker(stickerPicker.hidden);
  }

  function setStickerPicker(open) {
    stickerPicker.hidden = !open;
    stickerBtn.setAttribute("aria-expanded", String(open));
  }

  function markVisibleChatRead() {
    if (!state.chatOpen) return;
    if (state.chatMode === "room") {
      state.unreadRoom = 0;
    } else if (state.privatePeerId) {
      state.unreadPrivate.set(state.privatePeerId, 0);
    }
    updateChatBadge();
  }

  function updateChatBadge() {
    const total = unreadTotal();
    chatBadge.hidden = total <= 0;
    chatBadge.textContent = total > 9 ? "9+" : String(total);
  }

  function refreshChatUi() {
    const others = otherMembers();
    chatTabRoom.setAttribute("aria-selected", String(state.chatMode === "room"));
    chatTabPrivate.setAttribute("aria-selected", String(state.chatMode === "private"));

    renderRoomPeople();

    if (state.chatMode === "private") {
      chatPeople.hidden = false;
      chatPeople.innerHTML = "";
      if (!others.length) {
        const empty = document.createElement("p");
        empty.className = "chat-empty";
        empty.textContent = "Wait for someone to join, then pick them for a private chat.";
        chatPeople.appendChild(empty);
      } else {
        for (const [id, name] of others) {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "chat-person";
          button.setAttribute("aria-pressed", String(state.privatePeerId === id));
          const nameEl = document.createElement("span");
          nameEl.className = "chat-person-name";
          nameEl.textContent = name;
          button.appendChild(nameEl);
          const unread = state.unreadPrivate.get(id) || 0;
          if (unread) {
            const badge = document.createElement("span");
            badge.className = "person-unread";
            badge.textContent = unread > 9 ? "9+" : String(unread);
            nameEl.appendChild(badge);
          }
          const personStatus = statusOf(id);
          if (personStatus) {
            const statusEl = document.createElement("span");
            statusEl.className = "chat-person-status";
            statusEl.textContent = personStatus;
            button.appendChild(statusEl);
          }
          button.addEventListener("click", () => selectPrivatePeer(id));
          chatPeople.appendChild(button);
        }
      }
      const peerName = state.members.get(state.privatePeerId);
      if (state.privatePeerId && peerName) {
        chatTitle.textContent = `Private with ${peerName}`;
        chatPrivateBanner.hidden = false;
        chatPrivateBanner.textContent = `Only you and ${peerName} can see this chat.`;
        chatInput.placeholder = `Private message to ${peerName}`;
        chatInput.disabled = false;
      } else {
        chatTitle.textContent = "Private chat";
        chatPrivateBanner.hidden = false;
        chatPrivateBanner.textContent = "Pick one person. The rest of the room will not see these messages.";
        chatInput.placeholder = "Pick a person first";
        chatInput.disabled = true;
      }
    } else {
      chatPeople.hidden = true;
      chatPrivateBanner.hidden = true;
      chatTitle.textContent = "Room chat";
      chatInput.placeholder = "Message everyone";
      chatInput.disabled = false;
    }

    const roomAllowed = canUse("chat");
    const privateAllowed = canUse("privateChat");
    const stickersAllowed = canUse("stickers");
    const canSend = state.chatMode === "private" ? privateAllowed && Boolean(state.privatePeerId) : roomAllowed;
    chatTabPrivate.disabled = !privateAllowed;
    stickerBtn.disabled = !stickersAllowed || !canSend;
    chatInput.disabled = !canSend;
    chatSendBtn.disabled = !canSend;
    if (!canSend) {
      if (state.chatMode === "private" && !privateAllowed) {
        chatInput.placeholder = "Private chat is blocked";
        chatLock.hidden = false;
        chatLock.textContent = "The host blocked private chat.";
      } else if (state.chatMode !== "private" && !roomAllowed) {
        chatInput.placeholder = "Room chat is blocked";
        chatLock.hidden = false;
        chatLock.textContent = "The host blocked room chat.";
      } else if (!stickersAllowed && !chatInput.value) {
        chatLock.hidden = stickersAllowed;
      }
    } else if (!stickersAllowed) {
      chatLock.hidden = false;
      chatLock.textContent = "The host blocked stickers.";
    } else {
      chatLock.hidden = true;
      chatLock.textContent = "";
    }

    renderChatLog();
    updateChatBadge();
  }

  function renderRoomPeople() {
    roomPeople.hidden = state.chatMode !== "room";
    roomPeople.innerHTML = "";
    if (state.chatMode !== "room") return;

    const people = [];
    if (state.peer?.id) people.push([state.peer.id, `${state.name} (you)`]);
    for (const [id, name] of otherMembers()) people.push([id, name]);

    if (!people.length) {
      const empty = document.createElement("p");
      empty.className = "chat-empty";
      empty.textContent = "People in this room will show up here.";
      roomPeople.appendChild(empty);
      return;
    }

    for (const [id, name] of people) {
      const row = document.createElement("div");
      row.className = "room-person";
      const nameEl = document.createElement("div");
      nameEl.className = "room-person-name";
      nameEl.textContent = name;
      row.appendChild(nameEl);
      const personStatus = statusOf(id);
      if (personStatus) {
        const statusEl = document.createElement("div");
        statusEl.className = "room-person-status";
        statusEl.textContent = personStatus;
        row.appendChild(statusEl);
      }
      roomPeople.appendChild(row);
    }
  }

  function currentMessages() {
    if (state.chatMode === "private") {
      return state.privatePeerId ? getPrivateThread(state.privatePeerId) : [];
    }
    return state.roomMessages;
  }

  function renderChatLog() {
    const messages = currentMessages();
    chatLog.innerHTML = "";
    if (!messages.length) {
      const empty = document.createElement("p");
      empty.className = "chat-empty";
      empty.textContent = state.chatMode === "private"
        ? (state.privatePeerId ? "No private messages yet. Say hello or send a sticker." : "Choose someone in the room for a private chat.")
        : "No room messages yet. Everyone here can see this chat.";
      chatLog.appendChild(empty);
      return;
    }

    for (const message of messages) {
      chatLog.appendChild(renderChatMessage(message));
    }
    chatLog.scrollTop = chatLog.scrollHeight;
  }

  function renderChatMessage(message) {
    const mine = message.from === state.peer?.id;
    const item = document.createElement("article");
    item.className = `chat-msg${mine ? " mine" : ""}${message.scope === "private" ? " private" : ""}`;

    const meta = document.createElement("div");
    meta.className = "chat-meta";
    const who = document.createElement("span");
    if (message.scope === "private") {
      const otherName = mine
        ? (state.members.get(message.to) || "them")
        : (message.name || "Guest");
      who.textContent = mine ? `Private to ${otherName}` : `Private from ${otherName}`;
    } else {
      who.textContent = mine ? "You" : (message.name || "Guest");
    }
    const time = document.createElement("span");
    time.textContent = formatChatTime(message.ts);
    meta.append(who, time);
    item.appendChild(meta);

    const sticker = stickerById(message.sticker);
    if (sticker) {
      const stickerEl = document.createElement("div");
      stickerEl.className = "chat-sticker";
      stickerEl.title = sticker.label;
      stickerEl.textContent = sticker.emoji;
      item.appendChild(stickerEl);
    }
    if (message.text) {
      const text = document.createElement("p");
      text.className = "chat-text";
      text.textContent = message.text;
      item.appendChild(text);
    }
    return item;
  }

  function formatChatTime(ts) {
    const date = new Date(Number(ts) || Date.now());
    return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }

  function sanitizeChat(message, fromId) {
    const from = String(fromId || message.from || "");
    const scope = message.scope === "private" ? "private" : "room";
    const sticker = STICKER_IDS.has(message.sticker) ? message.sticker : "";
    const text = String(message.text || "").trim().slice(0, MAX_CHAT_TEXT);
    return {
      type: "chat",
      id: String(message.id || makeChatId()).slice(0, 80),
      scope,
      from,
      to: scope === "private" ? String(message.to || "") : "",
      name: String(state.members.get(from) || message.name || "Guest").slice(0, 24),
      text,
      sticker,
      ts: Number(message.ts) || Date.now(),
    };
  }

  function sendCurrentChat({ text = "", sticker = "" }) {
    const cleanText = String(text || "").trim().slice(0, MAX_CHAT_TEXT);
    const cleanSticker = STICKER_IDS.has(sticker) ? sticker : "";
    if (!cleanText && !cleanSticker) return;
    if (!state.peer?.id) return;
    if (state.chatMode === "private" && !canUse("privateChat")) {
      showCallError("The host blocked private chat.");
      return;
    }
    if (state.chatMode !== "private" && !canUse("chat")) {
      showCallError("The host blocked room chat.");
      return;
    }
    if (cleanSticker && !canUse("stickers")) {
      showCallError("The host blocked stickers.");
      return;
    }
    if (state.chatMode === "private" && !state.privatePeerId) {
      showCallError("Pick a person for private chat first.");
      return;
    }

    const payload = {
      type: "chat",
      id: makeChatId(),
      scope: state.chatMode === "private" ? "private" : "room",
      from: state.peer.id,
      to: state.chatMode === "private" ? state.privatePeerId : "",
      name: state.name,
      text: cleanText,
      sticker: cleanSticker,
      ts: Date.now(),
    };

    receiveChat(payload, true);
    transmitChat(payload);
    chatInput.value = "";
    showCallError("");
  }

  function transmitChat(payload) {
    if (state.isHost) {
      routeChat(payload, state.peer.id);
      return;
    }
    if (state.hostConn?.open) {
      state.hostConn.send(payload);
      return;
    }
    showCallError("Chat needs the room host to stay connected.");
  }

  function routeChat(message, fromId) {
    if (!state.isHost) return;
    const chat = sanitizeChat(message, fromId);
    if (!chat.text && !chat.sticker) return;
    if (chat.sticker && !canUse("stickers", fromId)) return;
    if (chat.scope === "room") {
      if (!canUse("chat", fromId)) return;
      if (fromId !== state.peer.id) receiveChat(chat);
      broadcast(chat, fromId);
      return;
    }
    if (!canUse("privateChat", fromId)) return;
    if (!chat.to || chat.to === fromId) return;
    if (chat.to === state.peer.id) {
      receiveChat(chat);
      return;
    }
    const conn = state.dataConns.get(chat.to);
    if (conn?.open) conn.send(chat);
  }

  function receiveChat(message, local = false) {
    const chat = local ? message : sanitizeChat(message, message.from);
    if (!chat?.id || state.seenChatIds.has(chat.id)) return;
    if (!chat.text && !chat.sticker) return;
    if (chat.scope === "private") {
      const mine = chat.from === state.peer?.id;
      const forMe = chat.to === state.peer?.id;
      if (!mine && !forMe) return;
    }

    state.seenChatIds.add(chat.id);
    if (chat.scope === "private") {
      const otherId = chat.from === state.peer?.id ? chat.to : chat.from;
      getPrivateThread(otherId).push(chat);
      const viewing = state.chatOpen && state.chatMode === "private" && state.privatePeerId === otherId;
      if (!local && !viewing) {
        state.unreadPrivate.set(otherId, (state.unreadPrivate.get(otherId) || 0) + 1);
      }
    } else {
      state.roomMessages.push(chat);
      const viewing = state.chatOpen && state.chatMode === "room";
      if (!local && !viewing) state.unreadRoom += 1;
    }
    refreshChatUi();
  }

  function setHostOpen(open) {
    if (open && !state.isHost) return;
    state.hostOpen = Boolean(open) && state.isHost;
    hostPanel.hidden = !state.hostOpen;
    if (state.hostOpen) renderHostPanel();
    updateControlButtons();
  }

  function toggleHostPanel() {
    if (!state.isHost) return;
    setHostOpen(!state.hostOpen);
  }

  function setHostMode(mode) {
    state.hostMode = mode === "person" ? "person" : "room";
    if (state.hostMode === "person" && !state.hostPeerId) {
      const first = otherMembers()[0];
      if (first) state.hostPeerId = first[0];
    }
    renderHostPanel();
  }

  function renderHostPanel() {
    if (!state.isHost) return;
    hostTabRoom.setAttribute("aria-selected", String(state.hostMode === "room"));
    hostTabPerson.setAttribute("aria-selected", String(state.hostMode === "person"));
    const others = otherMembers();
    hostPeople.hidden = state.hostMode !== "person";
    hostPeople.innerHTML = "";

    if (state.hostMode === "person") {
      if (!others.length) {
        const empty = document.createElement("p");
        empty.className = "chat-empty";
        empty.textContent = "Wait for someone to join, then grant or block features for that person.";
        hostPeople.appendChild(empty);
        hostPerms.innerHTML = "";
        hostNote.textContent = "Person permissions appear after a guest joins.";
        return;
      }
      if (!others.some(([id]) => id === state.hostPeerId)) {
        state.hostPeerId = others[0][0];
      }
      for (const [id, name] of others) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "host-person";
        button.setAttribute("aria-pressed", String(state.hostPeerId === id));
        button.textContent = name;
        button.addEventListener("click", () => {
          state.hostPeerId = id;
          renderHostPanel();
        });
        hostPeople.appendChild(button);
      }
      const personName = state.members.get(state.hostPeerId) || "this person";
      hostNote.textContent = `Grant lets ${personName} use a feature even if it is off for everyone. Block stops only ${personName}.`;
    } else {
      hostNote.textContent = "Everyone follows these room switches unless you grant or block a person.";
    }

    hostPerms.innerHTML = "";
    for (const feature of FEATURES) {
      hostPerms.appendChild(renderHostPermRow(feature));
    }
  }

  function renderHostPermRow(feature) {
    const row = document.createElement("div");
    row.className = "host-perm";
    const top = document.createElement("div");
    top.className = "host-perm-top";
    const name = document.createElement("div");
    name.className = "host-perm-name";
    name.textContent = feature.label;
    const stateEl = document.createElement("div");
    stateEl.className = "host-perm-state";
    top.append(name, stateEl);
    row.appendChild(top);

    const actions = document.createElement("div");
    actions.className = "host-perm-actions";

    if (state.hostMode === "room") {
      const allowed = Boolean(state.roomPerms[feature.id]);
      stateEl.textContent = allowed ? "On for guests" : "Off for guests";
      stateEl.classList.add(allowed ? "on" : "off");
      actions.appendChild(hostChoiceButton(allowed ? "Turn off" : "Turn on", true, () => {
        setRoomFeature(feature.id, !allowed);
      }, allowed ? "block" : ""));
    } else {
      const peerId = state.hostPeerId;
      const override = state.personPerms.get(peerId) || {};
      const hasOverride = typeof override[feature.id] === "boolean";
      const allowed = canUse(feature.id, peerId);
      const roomAllowed = Boolean(state.roomPerms[feature.id]);
      if (!hasOverride) {
        stateEl.textContent = roomAllowed ? "Using room: on" : "Using room: off";
      } else {
        stateEl.textContent = allowed ? "Granted for this person" : "Blocked for this person";
      }
      stateEl.classList.add(allowed ? "on" : "off");
      actions.appendChild(hostChoiceButton("Use room", !hasOverride, () => setPersonFeature(peerId, feature.id, null)));
      actions.appendChild(hostChoiceButton("Grant", hasOverride && override[feature.id] === true, () => setPersonFeature(peerId, feature.id, true)));
      actions.appendChild(hostChoiceButton("Block", hasOverride && override[feature.id] === false, () => setPersonFeature(peerId, feature.id, false), "block"));
    }

    row.appendChild(actions);
    return row;
  }

  function hostChoiceButton(label, pressed, onClick, extraClass = "") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `host-choice${extraClass ? ` ${extraClass}` : ""}`;
    button.textContent = label;
    button.setAttribute("aria-pressed", String(Boolean(pressed)));
    button.addEventListener("click", onClick);
    return button;
  }

  function setRoomFeature(feature, allowed) {
    if (!state.isHost || !FEATURE_IDS.includes(feature)) return;
    state.roomPerms[feature] = Boolean(allowed);
    sendPerms();
    enforceRemoteBlocks();
    renderHostPanel();
    refreshChatUi();
  }

  function setPersonFeature(peerId, feature, value) {
    if (!state.isHost || !peerId || !FEATURE_IDS.includes(feature)) return;
    const current = { ...(state.personPerms.get(peerId) || {}) };
    if (value === null) delete current[feature];
    else current[feature] = Boolean(value);
    if (Object.keys(current).length) state.personPerms.set(peerId, current);
    else state.personPerms.delete(peerId);
    sendPerms();
    enforceRemoteBlocks();
    renderHostPanel();
    refreshChatUi();
  }

  function enforceRemoteBlocks() {
    if (!state.isHost) return;
    for (const peerId of state.members.keys()) {
      if (peerId === state.peer?.id) continue;
      if (!canUse("screenShare", peerId) && state.sharingPeers.has(peerId)) {
        setPeerSharing(peerId, false);
        broadcast({ type: "sharing", id: peerId, on: false });
      }
      if (!canUse("statuses", peerId) && state.statuses.has(peerId)) {
        setPeerStatus(peerId, "");
        broadcast({ type: "status", id: peerId, status: "" });
      }
    }
  }

  async function copyText(text, button, resetLabel) {
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = "Copied";
      setTimeout(() => {
        button.textContent = resetLabel;
      }, 1200);
    } catch {
      button.textContent = "Copy failed";
    }
  }

  function stopStream(stream) {
    stream?.getTracks().forEach((track) => track.stop());
  }

  function leaveRoom(showHome) {
    for (const call of state.mediaCalls.values()) call.close();
    for (const conn of state.dataConns.values()) conn.close();
    state.hostConn?.close();
    state.peer?.destroy();
    state.sharing = false;
    state.shareBusy = false;
    stopStream(state.screenStream);
    stopStream(state.cameraStream);
    if (state.localStream && state.localStream !== state.cameraStream) stopStream(state.localStream);

    state.peer = null;
    state.cameraStream = null;
    state.localStream = null;
    state.screenStream = null;
    state.hostConn = null;
    state.dataConns.clear();
    state.mediaCalls.clear();
    state.members.clear();
    state.statuses.clear();
    state.sharingPeers.clear();
    state.code = "";
    state.muted = false;
    state.cameraOff = false;
    state.meetingPass = "";
    state.joinPass = "";
    state.authedPeers.clear();
    refreshRoomPassUi();
    videoGrid.innerHTML = "";
    showCallError("");
    resetChatState();
    setChatOpen(false);
    setStatusOpen(false);
    setHostOpen(false);
    state.roomPerms = defaultPerms();
    state.personPerms = new Map();
    state.hostMode = "room";
    state.hostPeerId = "";
    hostBtn.hidden = true;
    permBanner.hidden = true;
    chatLock.hidden = true;
    updateControlButtons();
    refreshPermissionUi();

    if (showHome) {
      callEl.hidden = true;
      homeEl.hidden = false;
      history.replaceState({}, "", location.pathname);
      setStatus("Connecting…");
    }
  }
})();
