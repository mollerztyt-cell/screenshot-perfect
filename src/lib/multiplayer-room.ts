import { getValidSession, supabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase";

/**
 * Sala multiplayer de verdade sem servidor próprio: sinalização WebRTC,
 * presença e chat pelo Supabase Realtime (broadcast + presence, protocolo
 * Phoenix direto, igual presence.ts). Vídeo/voz/controle vão P2P.
 *
 * Host compartilha a tela (getDisplayMedia; no Electron o main escolhe a
 * tela), convidado recebe o vídeo, manda mic e o estado do controle por
 * datachannel pro host aplicar no PC dele (driver virtual).
 * STUN público; redes com NAT simétrico podem precisar de TURN depois.
 */

export type RoomRole = "host" | "guest";
export type RoomPeer = { id: string; name: string; role: RoomRole };
export type GamepadState = { buttons: number[]; axes: number[] };
export type RoomStatus = "connecting" | "connected" | "error" | "closed";

const STUN: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }];

export function normalizeRoomCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
}

function topicFor(code: string) {
  return `realtime:vyron-room-${normalizeRoomCode(code)}`;
}

function wsUrl() {
  return `${SUPABASE_URL.replace(/^http/, "ws")}/realtime/v1/websocket?apikey=${encodeURIComponent(SUPABASE_ANON_KEY)}&vsn=1.0.0`;
}

type Meta = Record<string, unknown>;
export function peersFromPresence(raw: unknown): RoomPeer[] {
  if (!raw || typeof raw !== "object") return [];
  const peers: RoomPeer[] = [];
  for (const [id, entry] of Object.entries(raw as Record<string, unknown>)) {
    const metas =
      entry && typeof entry === "object" && Array.isArray((entry as Meta)["metas"])
        ? ((entry as Meta)["metas"] as unknown[])
        : [];
    for (const meta of metas) {
      if (!meta || typeof meta !== "object") continue;
      const m = meta as Meta;
      if (typeof m["name"] === "string" && (m["role"] === "host" || m["role"] === "guest")) {
        peers.push({ id, name: m["name"], role: m["role"] });
        break;
      }
    }
  }
  return peers;
}

/** Procura o host da sala pelo código (presença), sem entrar de verdade. */
export async function probeRoom(code: string, timeoutMs = 5000): Promise<RoomPeer | null> {
  if (!supabaseConfigured || typeof window === "undefined") return null;
  const session = await getValidSession();
  if (!session) return null;
  return new Promise((resolve) => {
    const topic = topicFor(code);
    const socket = new WebSocket(wsUrl());
    let ref = 0;
    const done = (peer: RoomPeer | null) => {
      window.clearTimeout(timer);
      socket.close();
      resolve(peer);
    };
    const timer = window.setTimeout(() => done(null), timeoutMs);
    socket.onopen = () =>
      socket.send(
        JSON.stringify({
          topic,
          event: "phx_join",
          payload: {
            config: { broadcast: { ack: false, self: false }, presence: { key: `probe-${Math.random().toString(36).slice(2)}` }, private: false },
            access_token: session.access_token,
          },
          ref: String(++ref),
        }),
      );
    socket.onmessage = (message) => {
      try {
        const frame = JSON.parse(String(message.data)) as { topic?: string; event?: string; payload?: unknown };
        if (frame.topic !== topic) return;
        if (frame.event === "presence_state") {
          const host = peersFromPresence(frame.payload).find((p) => p.role === "host");
          if (host) done(host);
        }
      } catch { /* frame inválido */ }
    };
    socket.onerror = () => done(null);
  });
}

type Signal = { kind: "offer" | "answer"; sdp: string } | { kind: "ice"; candidate: RTCIceCandidateInit | null };

export type RoomClientOptions = {
  code: string;
  name: string;
  role: RoomRole;
  onStatus?: (status: RoomStatus, detail?: string) => void;
  onPeers?: (peers: RoomPeer[]) => void;
  onChat?: (from: string, name: string, text: string) => void;
  onRemoteStream?: (peerId: string, stream: MediaStream | null) => void;
  onGamepad?: (peerId: string, state: GamepadState) => void;
  onRoomInfo?: (info: { name: string; game: string }) => void;
};

type PeerEntry = {
  pc: RTCPeerConnection;
  audioSender: RTCRtpSender;
  videoSender: RTCRtpSender | null;
  channel: RTCDataChannel | null;
  pendingIce: RTCIceCandidateInit[];
  makingOffer: boolean;
};

export class MultiplayerRoomClient {
  private socket: WebSocket | null = null;
  private peers = new Map<string, PeerEntry>();
  private peerInfo = new Map<string, RoomPeer>();
  private ref = 0;
  private closed = false;
  private heartbeat: number | undefined;
  private micStream: MediaStream | null = null;
  private screenStream: MediaStream | null = null;
  readonly peerId: string;

  constructor(private options: RoomClientOptions) {
    this.peerId = `${options.role}-${Math.random().toString(36).slice(2, 10)}`;
  }

  private send(event: string, payload: unknown) {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ topic: topicFor(this.options.code), event, payload, ref: String(++this.ref) }));
    }
  }

  private broadcast(event: string, payload: Record<string, unknown>) {
    this.send("broadcast", { type: "broadcast", event, payload: { from: this.peerId, ...payload } });
  }

  async connect(): Promise<void> {
    if (!supabaseConfigured) {
      this.options.onStatus?.("error", "Supabase não configurado.");
      return;
    }
    const session = await getValidSession();
    if (!session) {
      this.options.onStatus?.("error", "Entre com sua conta pra usar o multiplayer.");
      return;
    }
    this.options.onStatus?.("connecting");
    const socket = new WebSocket(wsUrl());
    this.socket = socket;
    socket.onopen = () => {
      this.send("phx_join", {
        config: { broadcast: { ack: false, self: false }, presence: { key: this.peerId }, private: false },
        access_token: session.access_token,
      });
      this.heartbeat = window.setInterval(
        () => socket.readyState === WebSocket.OPEN && socket.send(JSON.stringify({ topic: "phoenix", event: "heartbeat", payload: {}, ref: String(++this.ref) })),
        25_000,
      );
    };
    socket.onmessage = (message) => {
      if (this.closed) return;
      let frame: { topic?: string; event?: string; payload?: Record<string, unknown> };
      try { frame = JSON.parse(String(message.data)) as typeof frame; } catch { return; }
      if (frame.topic !== topicFor(this.options.code)) return;
      if (frame.event === "phx_reply" && frame.payload?.["status"] === "ok") {
        this.send("presence", {
          type: "presence",
          event: "track",
          payload: { name: this.options.name, role: this.options.role, online_at: new Date().toISOString() },
        });
        this.options.onStatus?.("connected");
      } else if (frame.event === "presence_state") {
        this.syncPeers(peersFromPresence(frame.payload));
      } else if (frame.event === "presence_diff") {
        const diff = frame.payload as { joins?: unknown; leaves?: unknown };
        const next = new Map(this.peerInfo);
        for (const p of peersFromPresence(diff.leaves)) next.delete(p.id);
        for (const p of peersFromPresence(diff.joins)) next.set(p.id, p);
        this.syncPeers([...next.values()]);
      } else if (frame.event === "broadcast") {
        const payload = (frame.payload?.["payload"] ?? {}) as Record<string, unknown>;
        const event = frame.payload?.["event"];
        if (payload["from"] === this.peerId) return;
        if (event === "signal" && payload["to"] === this.peerId) {
          void this.handleSignal(String(payload["from"]), payload["data"] as Signal).catch(() => {});
        } else if (event === "room-info" && typeof payload["game"] === "string") {
          this.options.onRoomInfo?.({ name: String(payload["name"] ?? ""), game: payload["game"] });
        } else if (event === "chat" && typeof payload["text"] === "string") {
          this.options.onChat?.(String(payload["from"]), String(payload["name"] ?? "Jogador"), payload["text"].slice(0, 500));
        }
      }
    };
    socket.onclose = () => {
      window.clearInterval(this.heartbeat);
      if (!this.closed) this.options.onStatus?.("error", "Conexão da sala caiu. Saia e entre de novo.");
    };
    socket.onerror = () => socket.close();
  }

  private syncPeers(peers: RoomPeer[]) {
    this.peerInfo = new Map(peers.filter((p) => p.id !== this.peerId).map((p) => [p.id, p]));
    this.options.onPeers?.([...this.peerInfo.values()]);
    for (const peer of this.peerInfo.values()) {
      if (!this.peers.has(peer.id)) {
        const entry = this.createPeer(peer.id);
        // Um lado oferece (id menor) pra não dar glare.
        if (this.peerId < peer.id) void this.offer(peer.id, entry).catch(() => {});
      }
    }
    for (const id of [...this.peers.keys()]) {
      if (!this.peerInfo.has(id)) this.dropPeer(id);
    }
  }

  private createPeer(peerId: string): PeerEntry {
    const pc = new RTCPeerConnection({ iceServers: STUN });
    const audio = pc.addTransceiver("audio", { direction: "sendrecv" });
    let videoSender: RTCRtpSender | null = null;
    if (this.options.role === "host") {
      videoSender = pc.addTransceiver("video", { direction: "sendonly" }).sender;
      const track = this.screenStream?.getVideoTracks()[0];
      if (track) void videoSender.replaceTrack(track);
    } else {
      pc.addTransceiver("video", { direction: "recvonly" });
    }
    const mic = this.micStream?.getAudioTracks()[0];
    if (mic) void audio.sender.replaceTrack(mic);
    const entry: PeerEntry = { pc, audioSender: audio.sender, videoSender, channel: null, pendingIce: [], makingOffer: false };
    // Convidado abre o canal do controle; host recebe.
    if (this.options.role === "guest") {
      entry.channel = pc.createDataChannel("pad", { ordered: false, maxRetransmits: 0 });
    }
    pc.ondatachannel = (event) => {
      entry.channel = event.channel;
      event.channel.onmessage = (msg) => {
        try {
          const state = JSON.parse(String(msg.data)) as GamepadState;
          if (Array.isArray(state.buttons) && Array.isArray(state.axes)) {
            this.options.onGamepad?.(peerId, {
              buttons: state.buttons.slice(0, 17).map((b) => Math.min(1, Math.max(0, Number(b) || 0))),
              axes: state.axes.slice(0, 4).map((a) => Math.min(1, Math.max(-1, Number(a) || 0))),
            });
          }
        } catch { /* pacote inválido */ }
      };
    };
    pc.onicecandidate = (event) => {
      this.broadcast("signal", { to: peerId, data: { kind: "ice", candidate: event.candidate?.toJSON() ?? null } });
    };
    pc.ontrack = (event) => {
      const stream = event.streams[0] ?? new MediaStream([event.track]);
      this.options.onRemoteStream?.(peerId, stream);
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed") pc.restartIce();
    };
    this.peers.set(peerId, entry);
    return entry;
  }

  private async offer(peerId: string, entry: PeerEntry) {
    if (entry.makingOffer || entry.pc.signalingState !== "stable") return;
    entry.makingOffer = true;
    try {
      const desc = await entry.pc.createOffer();
      await entry.pc.setLocalDescription(desc);
      this.broadcast("signal", { to: peerId, data: { kind: "offer", sdp: desc.sdp ?? "" } });
    } finally {
      entry.makingOffer = false;
    }
  }

  private async handleSignal(peerId: string, data: Signal) {
    if (!data) return;
    const entry = this.peers.get(peerId) ?? this.createPeer(peerId);
    if (data.kind === "ice") {
      if (data.candidate) {
        if (entry.pc.remoteDescription) await entry.pc.addIceCandidate(data.candidate).catch(() => {});
        else entry.pendingIce.push(data.candidate);
      }
      return;
    }
    await entry.pc.setRemoteDescription({ type: data.kind, sdp: data.sdp });
    for (const candidate of entry.pendingIce.splice(0)) {
      await entry.pc.addIceCandidate(candidate).catch(() => {});
    }
    if (data.kind === "offer") {
      const answer = await entry.pc.createAnswer();
      await entry.pc.setLocalDescription(answer);
      this.broadcast("signal", { to: peerId, data: { kind: "answer", sdp: answer.sdp ?? "" } });
    }
  }

  private dropPeer(peerId: string) {
    const entry = this.peers.get(peerId);
    entry?.channel?.close();
    entry?.pc.close();
    this.peers.delete(peerId);
    this.options.onRemoteStream?.(peerId, null);
  }

  setMicStream(stream: MediaStream | null) {
    this.micStream = stream;
    const track = stream?.getAudioTracks()[0] ?? null;
    for (const entry of this.peers.values()) void entry.audioSender.replaceTrack(track);
  }

  setScreenStream(stream: MediaStream | null) {
    this.screenStream = stream;
    const track = stream?.getVideoTracks()[0] ?? null;
    for (const [peerId, entry] of this.peers) {
      if (entry.videoSender) void entry.videoSender.replaceTrack(track);
      else if (track) {
        entry.videoSender = entry.pc.addTransceiver("video", { direction: "sendonly" }).sender;
        void entry.videoSender.replaceTrack(track);
        void this.offer(peerId, entry).catch(() => {});
      }
    }
  }

  sendRoomInfo(info: { name: string; game: string }) {
    this.broadcast("room-info", { ...info });
  }

  sendChat(text: string) {
    this.broadcast("chat", { name: this.options.name, text: text.slice(0, 500) });
  }

  sendGamepad(state: GamepadState) {
    for (const entry of this.peers.values()) {
      if (entry.channel?.readyState === "open") {
        entry.channel.send(JSON.stringify(state));
      }
    }
  }

  close() {
    this.closed = true;
    window.clearInterval(this.heartbeat);
    for (const id of [...this.peers.keys()]) this.dropPeer(id);
    this.send("presence", { type: "presence", event: "untrack", payload: {} });
    this.socket?.close();
    this.socket = null;
    this.options.onStatus?.("closed");
  }
}
