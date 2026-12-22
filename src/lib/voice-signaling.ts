// Base WebRTC da voz da sala (mesh, até 4 pessoas).
//
// Nada aqui conecta sozinho: sem VITE_VYRON_SIGNALING_URL configurada, o
// cliente nem é criado e a tela continua honesta ("transmissão entra quando
// o servidor estiver ligado"). Com a URL, ele entra na sala pelo código,
// troca offer/answer/ICE pelo WebSocket de sinalização e manda o stream do
// microfone já capturado (getUserMedia na tela da sala) pra cada par.
//
// Protocolo (JSON no WebSocket) — o servidor mínimo em
// ~/workspace/vyron-signaling/ fala exatamente isso:
//   cliente -> { type: "join", room, peerId, name, token? }
//   servidor -> { type: "joined", room, selfId, peers: [{ peerId, name }] }
//   servidor -> { type: "peer-joined", peer: { peerId, name } }
//   servidor -> { type: "peer-left", peerId }
//   cliente -> { type: "signal", to, data }   (data: offer/answer/ice)
//   servidor -> { type: "signal", from, data }
//   servidor -> { type: "error", code, message }
//
// Quem acabou de entrar oferece (offer) pra quem já estava; quem já estava
// só responde. Isso evita glare sem precisar de perfect negotiation.
// Cada RTCPeerConnection nasce com um transceiver de áudio sendrecv, então
// ligar/desligar/trocar o microfone depois é só replaceTrack, sem
// renegociar — e dá pra ouvir a sala mesmo com o mic desligado.

export type VoiceStatus = "unconfigured" | "connecting" | "connected" | "error" | "closed";

export type VoiceConfig = {
  /** URL ws:// ou wss:// do servidor de sinalização, ou null sem servidor. */
  signalingUrl: string | null;
  /** Token opcional (só dev: valor VITE_ vai no bundle, não é segredo). */
  token: string | null;
  iceServers: RTCIceServer[];
};

type EnvLike = Record<string, string | undefined>;

const DEFAULT_STUN: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }];

export function readVoiceConfig(env: EnvLike = import.meta.env as EnvLike): VoiceConfig {
  const rawUrl = env.VITE_VYRON_SIGNALING_URL?.trim();
  let signalingUrl: string | null = null;
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === "ws:" || parsed.protocol === "wss:") signalingUrl = rawUrl;
    } catch {
      signalingUrl = null;
    }
  }

  let iceServers: RTCIceServer[] = DEFAULT_STUN;
  const rawIce = env.VITE_VYRON_ICE_SERVERS?.trim();
  if (rawIce) {
    try {
      const parsed: unknown = JSON.parse(rawIce);
      const validUrls = (urls: unknown): boolean =>
        (typeof urls === "string" && urls.trim().length > 0) ||
        (Array.isArray(urls) && urls.length > 0 && urls.every((u) => typeof u === "string" && u.trim()));
      if (
        Array.isArray(parsed) &&
        parsed.length > 0 &&
        parsed.every((s) => s && typeof s === "object" && validUrls((s as { urls?: unknown }).urls))
      ) {
        iceServers = parsed as RTCIceServer[];
      }
    } catch {
      // JSON inválido: mantém o STUN padrão em vez de quebrar a sala.
    }
  } else if (env.VITE_VYRON_STUN_URLS?.trim()) {
    const urls = env.VITE_VYRON_STUN_URLS.split(",").map((u) => u.trim()).filter(Boolean);
    if (urls.length > 0) iceServers = [{ urls }];
  }

  return { signalingUrl, token: env.VITE_VYRON_SIGNALING_TOKEN?.trim() || null, iceServers };
}

export type SignalData =
  | { kind: "offer" | "answer"; sdp: string }
  | { kind: "ice"; candidate: RTCIceCandidateInit | null };

type ServerMessage =
  | { type: "joined"; room: string; selfId: string; peers: { peerId: string; name: string }[] }
  | { type: "peer-joined"; peer: { peerId: string; name: string } }
  | { type: "peer-left"; peerId: string }
  | { type: "signal"; from: string; data: SignalData }
  | { type: "error"; code: string; message: string };

export function parseServerMessage(raw: unknown): ServerMessage | null {
  if (typeof raw !== "string") return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const msg = parsed as Record<string, unknown>;
  const validPeer = (peer: unknown): boolean =>
    !!peer &&
    typeof peer === "object" &&
    typeof (peer as { peerId?: unknown }).peerId === "string" &&
    typeof (peer as { name?: unknown }).name === "string";
  switch (msg.type) {
    case "joined":
      return typeof msg.room === "string" &&
        typeof msg.selfId === "string" &&
        Array.isArray(msg.peers) &&
        msg.peers.every(validPeer)
        ? (msg as ServerMessage)
        : null;
    case "peer-joined":
      return validPeer(msg.peer) ? (msg as ServerMessage) : null;
    case "peer-left":
      return typeof msg.peerId === "string" ? (msg as ServerMessage) : null;
    case "signal": {
      const data = msg.data as Record<string, unknown> | undefined;
      if (typeof msg.from !== "string" || !data) return null;
      if ((data.kind === "offer" || data.kind === "answer") && typeof data.sdp === "string") {
        return msg as ServerMessage;
      }
      if (
        data.kind === "ice" &&
        (data.candidate === null ||
          (!!data.candidate &&
            typeof data.candidate === "object" &&
            typeof (data.candidate as { candidate?: unknown }).candidate === "string"))
      ) {
        return msg as ServerMessage;
      }
      return null;
    }
    case "error":
      return typeof msg.code === "string" && typeof msg.message === "string"
        ? (msg as ServerMessage)
        : null;
    default:
      return null;
  }
}

// Superfícies mínimas pra poder testar com fakes, sem navegador.
export type WebSocketLike = {
  readyState: number;
  send(data: string): void;
  close(): void;
  onopen: (() => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
};

export type PeerConnectionLike = {
  connectionState: string;
  localDescription: RTCSessionDescriptionInit | null;
  remoteDescription: RTCSessionDescriptionInit | null;
  addTransceiver(kind: string, init?: RTCRtpTransceiverInit): { sender: { replaceTrack(track: MediaStreamTrack | null): Promise<void> } };
  createOffer(): Promise<RTCSessionDescriptionInit>;
  createAnswer(): Promise<RTCSessionDescriptionInit>;
  setLocalDescription(desc: RTCSessionDescriptionInit): Promise<void>;
  setRemoteDescription(desc: RTCSessionDescriptionInit): Promise<void>;
  addIceCandidate(candidate: RTCIceCandidateInit): Promise<void>;
  close(): void;
  onicecandidate: ((event: { candidate: RTCIceCandidate | null }) => void) | null;
  ontrack: ((event: { track: MediaStreamTrack; streams: readonly MediaStream[] }) => void) | null;
  onconnectionstatechange: (() => void) | null;
};

export type RoomVoiceOptions = {
  config: VoiceConfig;
  room: string;
  peerId: string;
  name: string;
  onStatus?: (status: VoiceStatus, peerCount: number, detail?: string) => void;
  onRemoteStream?: (peerId: string, stream: MediaStream | null) => void;
  createWebSocket?: (url: string) => WebSocketLike;
  createPeerConnection?: (config: RTCConfiguration) => PeerConnectionLike;
  /** Tentativas de reconexão do WebSocket antes de desistir (padrão 5). */
  maxReconnects?: number;
};

type PeerEntry = {
  pc: PeerConnectionLike;
  sender: { replaceTrack(track: MediaStreamTrack | null): Promise<void> };
  pendingIce: RTCIceCandidateInit[];
};

const WS_OPEN = 1;

export class RoomVoiceClient {
  private readonly options: RoomVoiceOptions;
  private socket: WebSocketLike | null = null;
  private peers = new Map<string, PeerEntry>();
  private localStream: MediaStream | null = null;
  private closed = false;
  private reconnects = 0;
  private joinedAt: number | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  status: VoiceStatus = "closed";

  constructor(options: RoomVoiceOptions) {
    this.options = options;
  }

  get peerCount(): number {
    return this.peers.size;
  }

  connect(): void {
    if (!this.options.config.signalingUrl) {
      this.setStatus("unconfigured");
      return;
    }
    if (this.socket || this.closed) return;
    this.setStatus("connecting");
    const create =
      this.options.createWebSocket ?? ((url: string) => new WebSocket(url) as unknown as WebSocketLike);
    let socket: WebSocketLike;
    try {
      socket = create(this.options.config.signalingUrl);
    } catch {
      // Construtor lançou (URL recusada pelo navegador etc.): erro na tela,
      // não exceção subindo pro efeito da sala e derrubando a página.
      this.setStatus("error", "Não consegui conectar no servidor de voz.");
      return;
    }
    this.socket = socket;
    socket.onopen = () => {
      this.send({
        type: "join",
        room: this.options.room,
        peerId: this.options.peerId,
        name: this.options.name,
        ...(this.options.config.token ? { token: this.options.config.token } : {}),
      });
    };
    socket.onmessage = (event) => {
      if (this.closed) return;
      const msg = parseServerMessage(event.data);
      if (msg) {
        void this.handleMessage(msg).catch(() => {
          if (!this.closed) this.setStatus("error", "Não consegui conectar no servidor de voz.");
        });
      }
    };
    socket.onerror = () => {
      // O onclose vem logo depois e cuida da reconexão/status.
    };
    socket.onclose = () => {
      if (this.socket === socket) this.socket = null;
      socket.onmessage = null;
      socket.onopen = null;
      this.dropAllPeers();
      if (this.closed) return;
      // Só zera a contagem se a conexão ficou estável um tempo: servidor
      // que aceita, entra e cai em seguida não pode reconectar pra sempre
      // (o reset no "joined" sozinho permitia esse loop infinito).
      if (this.joinedAt !== null && Date.now() - this.joinedAt > 30_000) this.reconnects = 0;
      this.joinedAt = null;
      const max = this.options.maxReconnects ?? 5;
      if (this.reconnects < max) {
        const delay = Math.min(1000 * 2 ** this.reconnects, 15_000);
        this.reconnects += 1;
        this.setStatus("connecting", "Reconectando no servidor de voz…");
        this.reconnectTimer = setTimeout(() => this.connect(), delay);
      } else {
        this.setStatus("error", "Não consegui conectar no servidor de voz.");
      }
    };
  }

  /** Stream do microfone capturado na tela (ou null ao desligar/trocar). */
  setLocalStream(stream: MediaStream | null): void {
    this.localStream = stream;
    const track = stream?.getAudioTracks()[0] ?? null;
    for (const entry of this.peers.values()) {
      void entry.sender.replaceTrack(track).catch(() => {});
    }
  }

  close(): void {
    this.closed = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    this.dropAllPeers();
    if (this.socket) {
      // Sem handlers, mensagem atrasada não recria par depois de fechar.
      this.socket.onmessage = null;
      this.socket.onopen = null;
      this.socket.onclose = null;
      this.socket.onerror = null;
      this.socket.close();
      this.socket = null;
    }
    this.setStatus("closed");
  }

  private setStatus(status: VoiceStatus, detail?: string): void {
    this.status = status;
    this.options.onStatus?.(status, this.peers.size, detail);
  }

  private send(message: Record<string, unknown>): void {
    if (this.socket && this.socket.readyState === WS_OPEN) {
      this.socket.send(JSON.stringify(message));
    }
  }

  private signal(to: string, data: SignalData): void {
    this.send({ type: "signal", to, data });
  }

  private async handleMessage(msg: ServerMessage): Promise<void> {
    if (this.closed) return;
    switch (msg.type) {
      case "joined": {
        this.joinedAt = Date.now();
        this.setStatus("connected");
        // Quem entra oferece pra quem já estava na sala.
        for (const peer of msg.peers) {
          if (peer.peerId === this.options.peerId) continue;
          const entry = this.ensurePeer(peer.peerId);
          await this.makeOffer(peer.peerId, entry);
        }
        this.setStatus("connected");
        break;
      }
      case "peer-joined":
        // Quem já estava só espera o offer de quem entrou.
        if (msg.peer.peerId !== this.options.peerId) {
          this.ensurePeer(msg.peer.peerId);
          this.setStatus("connected");
        }
        break;
      case "peer-left":
        this.dropPeer(msg.peerId, false);
        // Não ressuscita "connected" se já estava reconectando/com erro.
        if (this.status === "connected") this.setStatus("connected");
        break;
      case "signal":
        await this.handleSignal(msg.from, msg.data);
        break;
      case "error":
        this.setStatus("error", msg.message);
        break;
    }
  }

  private ensurePeer(peerId: string): PeerEntry {
    const existing = this.peers.get(peerId);
    if (existing) return existing;
    const create =
      this.options.createPeerConnection ??
      ((config: RTCConfiguration) => new RTCPeerConnection(config) as unknown as PeerConnectionLike);
    const pc = create({ iceServers: this.options.config.iceServers });
    const transceiver = pc.addTransceiver("audio", { direction: "sendrecv" });
    const entry: PeerEntry = { pc, sender: transceiver.sender, pendingIce: [] };
    const track = this.localStream?.getAudioTracks()[0] ?? null;
    if (track) void entry.sender.replaceTrack(track).catch(() => {});
    pc.onicecandidate = (event) => {
      this.signal(peerId, { kind: "ice", candidate: event.candidate?.toJSON() ?? null });
    };
    pc.ontrack = (event) => {
      const stream =
        event.streams[0] ??
        (typeof MediaStream !== "undefined" ? new MediaStream([event.track]) : null);
      if (stream) this.options.onRemoteStream?.(peerId, stream);
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed" || pc.connectionState === "closed") {
        this.dropPeer(peerId);
      }
    };
    this.peers.set(peerId, entry);
    return entry;
  }

  private async makeOffer(peerId: string, entry: PeerEntry): Promise<void> {
    try {
      const offer = await entry.pc.createOffer();
      await entry.pc.setLocalDescription(offer);
      if (this.peers.get(peerId) === entry && entry.pc.localDescription?.sdp) {
        this.signal(peerId, { kind: "offer", sdp: entry.pc.localDescription.sdp });
      }
    } catch {
      // Par caiu no meio da negociação; o peer-left/connectionstate limpa.
    }
  }

  private async handleSignal(from: string, data: SignalData): Promise<void> {
    const isNew = !this.peers.has(from);
    const entry = this.ensurePeer(from);
    if (isNew && this.status === "connected") this.setStatus("connected");
    try {
      if (data.kind === "offer") {
        await entry.pc.setRemoteDescription({ type: "offer", sdp: data.sdp });
        await this.flushIce(entry);
        const answer = await entry.pc.createAnswer();
        await entry.pc.setLocalDescription(answer);
        if (this.peers.get(from) === entry && entry.pc.localDescription?.sdp) {
          this.signal(from, { kind: "answer", sdp: entry.pc.localDescription.sdp });
        }
      } else if (data.kind === "answer") {
        await entry.pc.setRemoteDescription({ type: "answer", sdp: data.sdp });
        await this.flushIce(entry);
      } else if (data.candidate) {
        if (entry.pc.remoteDescription) {
          await entry.pc.addIceCandidate(data.candidate);
        } else {
          entry.pendingIce.push(data.candidate);
        }
      }
    } catch {
      // Sinalização inválida/atrasada de um par não derruba a sala.
    }
  }

  private async flushIce(entry: PeerEntry): Promise<void> {
    const queued = entry.pendingIce.splice(0);
    for (const candidate of queued) {
      await entry.pc.addIceCandidate(candidate).catch(() => {});
    }
  }

  private dropPeer(peerId: string, notify = true): void {
    const entry = this.peers.get(peerId);
    if (!entry) return;
    this.peers.delete(peerId);
    entry.pc.onicecandidate = null;
    entry.pc.ontrack = null;
    entry.pc.onconnectionstatechange = null;
    entry.pc.close();
    this.options.onRemoteStream?.(peerId, null);
    // Par que cai sozinho (connectionstate failed/closed) também atualiza
    // a contagem na tela, sem esperar o próximo evento de status.
    if (notify && !this.closed && this.status === "connected") this.setStatus("connected");
  }

  private dropAllPeers(): void {
    for (const peerId of [...this.peers.keys()]) this.dropPeer(peerId, false);
  }
}
