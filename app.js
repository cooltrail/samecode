(() => {
  const PEER_PREFIX = "samecode-v1-";
  const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const MAX_PEOPLE = 6;
  const MAX_CHAT_TEXT = 400;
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

  const homeEl = document.getElementById("home");
  const callEl = document.getElementById("call");
  const nameInput = document.getElementById("name-input");
  const codeInput = document.getElementById("code-input");
  const createBtn = document.getElementById("create-btn");
  const joinForm = document.getElementById("join-form");
  const homeError = document.getElementById("home-error");
  const roomCodeEl = document.getElementById("room-code");
  const statusLine = document.getElementById("status-line");
  const videoGrid = document.getElementById("video-grid");
  const copyBtn = document.getElementById("copy-btn");
  const copyLinkBtn = document.getElementById("copy-link-btn");
  const muteBtn = document.getElementById("mute-btn");
  const camBtn = document.getElementById("cam-btn");
  const shareBtn = document.getElementById("share-btn");
  const chatBtn = document.getElementById("chat-btn");
  const chatBadge = document.getElementById("chat-badge");
  const leaveBtn = document.getElementById("leave-btn");
  const callError = document.getElementById("call-error");
  const chatPanel = document.getElementById("chat-panel");
  const chatTitle = document.getElementById("chat-title");
  const chatCloseBtn = document.getElementById("chat-close-btn");
  const chatTabRoom = document.getElementById("chat-tab-room");
  const chatTabPrivate = document.getElementById("chat-tab-private");
  const chatPeople = document.getElementById("chat-people");
  const chatPrivateBanner = document.getElementById("chat-private-banner");
  const chatLog = document.getElementById("chat-log");
  const stickerPicker = document.getElementById("sticker-picker");
  const stickerBtn = document.getElementById("sticker-btn");
  const chatForm = document.getElementById("chat-form");
  const chatInput = document.getElementById("chat-input");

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
  };

  nameInput.value = localStorage.getItem("samecode-name") || "";

  const params = new URLSearchParams(location.search);
  const linkedRoom = (params.get("room") || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (linkedRoom) codeInput.value = linkedRoom;

  renderStickerPicker();

  createBtn.addEventListener("click", () => startRoom({ create: true }));
  joinForm.addEventListener("submit", (event) => {
    event.preventDefault();
    startRoom({ create: false });
  });
  copyBtn.addEventListener("click", () => copyText(state.code, copyBtn, "Copy code"));
  copyLinkBtn.addEventListener("click", () => {
    const url = new URL(location.href);
    url.searchParams.set("room", state.code);
    copyText(url.toString(), copyLinkBtn, "Copy link");
  });
  muteBtn.addEventListener("click", toggleMute);
  camBtn.addEventListener("click", toggleCamera);
  shareBtn.addEventListener("click", toggleScreenShare);
  chatBtn.addEventListener("click", toggleChatPanel);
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

  function isPhoneLayout() {
    return window.matchMedia("(max-width: 860px)").matches;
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
      updateControlButtons();

      if (create) {
        await openHostPeer(code);
      } else {
        await openGuestPeer(code);
      }

      homeEl.hidden = true;
      callEl.hidden = false;
      roomCodeEl.textContent = state.code;
      addLocalTile();
      resetChatState();
      setChatOpen(!isPhoneLayout());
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
    const conn = peer.connect(hostId, { reliable: true });
    state.hostConn = conn;

    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("No room found with that code. Check the code and try again.")), 20000);
      conn.on("open", () => {
        clearTimeout(timer);
        conn.send({ type: "hello", name: state.name, sharing: state.sharing });
        resolve();
      });
      conn.on("error", () => {
        clearTimeout(timer);
        reject(new Error("No room found with that code. Check the code and try again."));
      });
      peer.on("error", (error) => {
        if (error?.type === "peer-unavailable") {
          clearTimeout(timer);
          reject(new Error("No room found with that code. Check the code and try again."));
        }
      });
    });

    conn.on("data", (message) => onHostMessage(message));
    conn.on("close", () => {
      if (!callEl.hidden) setStatus("The host left. You can keep talking, but new people cannot join this code.");
    });
  }

  function wirePeer(peer) {
    peer.on("call", (call) => {
      call.answer(state.localStream);
      attachMediaCall(call, true);
    });

    peer.on("connection", (conn) => {
      if (!state.isHost) return;
      conn.on("open", () => {
        if (state.members.size >= MAX_PEOPLE) {
          conn.send({ type: "full" });
          conn.close();
          return;
        }
        state.dataConns.set(conn.peer, conn);
      });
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
    if (message.type === "hello") {
      const name = String(message.name || "Guest").slice(0, 24);
      state.members.set(conn.peer, name);
      setPeerSharing(conn.peer, Boolean(message.sharing));
      const others = [...state.members.entries()]
        .filter(([id]) => id !== conn.peer)
        .map(([id, memberName]) => ({ id, name: memberName, sharing: state.sharingPeers.has(id) || (id === state.peer?.id && state.sharing) }));
      conn.send({ type: "welcome", peers: others, sharing: sharingList() });
      broadcast({ type: "peer-joined", id: conn.peer, name, sharing: Boolean(message.sharing) }, conn.peer);
      refreshStatus();
      refreshChatUi();
    }
    if (message.type === "sharing") {
      setPeerSharing(conn.peer, Boolean(message.on));
      broadcast({ type: "sharing", id: conn.peer, on: Boolean(message.on) }, conn.peer);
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
    if (message.type === "welcome") {
      for (const person of message.peers || []) {
        state.members.set(person.id, person.name || "Guest");
        setPeerSharing(person.id, Boolean(person.sharing));
        callPeer(person.id);
      }
      for (const id of message.sharing || []) setPeerSharing(id, true);
      refreshStatus();
      refreshChatUi();
    }
    if (message.type === "peer-joined") {
      state.members.set(message.id, message.name || "Guest");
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
    if (message.type === "chat") {
      receiveChat(sanitizeChat(message, message.from));
    }
  }

  function callPeer(peerId) {
    if (!state.peer || peerId === state.peer.id || state.mediaCalls.has(peerId)) return;
    const call = state.peer.call(peerId, state.localStream, {
      metadata: { name: state.name, sharing: state.sharing },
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

  function dropMember(peerId, notifyHost = true) {
    if (!peerId || peerId === state.peer?.id) return;
    state.members.delete(peerId);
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
    if (state.isHost && notifyHost) broadcast({ type: "peer-left", id: peerId });
    refreshStatus();
    refreshChatUi();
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
      tile.innerHTML = `<video autoplay playsinline></video><div class="tile-fallback" hidden>Camera off</div><div class="tile-name"></div>`;
      videoGrid.appendChild(tile);
    }
    const video = tile.querySelector("video");
    video.srcObject = stream;
    video.muted = local;
    video.play().catch(() => {});
    tile.querySelector(".tile-name").textContent = name;
    const sharing = local ? state.sharing : state.sharingPeers.has(id);
    tile.classList.toggle("sharing", sharing);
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
    state.muted = !state.muted;
    state.cameraStream?.getAudioTracks().forEach((track) => {
      track.enabled = !state.muted;
    });
    updateControlButtons();
  }

  function toggleCamera() {
    const tracks = state.cameraStream?.getVideoTracks() || [];
    if (!tracks.length) return;
    state.cameraOff = !state.cameraOff;
    tracks.forEach((track) => {
      track.enabled = !state.cameraOff;
    });
    updateControlButtons();
    updateLocalFallback();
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
    await startScreenShare();
  }

  async function startScreenShare() {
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
    muteBtn.setAttribute("aria-pressed", String(state.muted));
    muteBtn.textContent = state.muted ? "Unmute" : "Mute";
    camBtn.setAttribute("aria-pressed", String(state.cameraOff));
    camBtn.textContent = state.cameraOff ? "Camera on" : "Camera off";
    shareBtn.setAttribute("aria-pressed", String(state.sharing));
    shareBtn.textContent = state.sharing ? "Stop sharing" : "Share screen";
    chatBtn.setAttribute("aria-pressed", String(state.chatOpen));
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
    state.chatMode = "private";
    state.privatePeerId = peerId;
    markVisibleChatRead();
    refreshChatUi();
    chatInput.focus();
  }

  function toggleStickerPicker() {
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
          button.textContent = name;
          const unread = state.unreadPrivate.get(id) || 0;
          if (unread) {
            const badge = document.createElement("span");
            badge.className = "person-unread";
            badge.textContent = unread > 9 ? "9+" : String(unread);
            button.appendChild(badge);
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

    renderChatLog();
    updateChatBadge();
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
    if (chat.scope === "room") {
      if (fromId !== state.peer.id) receiveChat(chat);
      broadcast(chat, fromId);
      return;
    }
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
    state.sharingPeers.clear();
    state.code = "";
    state.muted = false;
    state.cameraOff = false;
    videoGrid.innerHTML = "";
    showCallError("");
    resetChatState();
    setChatOpen(false);
    updateControlButtons();

    if (showHome) {
      callEl.hidden = true;
      homeEl.hidden = false;
      history.replaceState({}, "", location.pathname);
      setStatus("Connecting…");
    }
  }
})();
