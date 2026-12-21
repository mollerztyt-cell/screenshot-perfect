import { describe, expect, it, vi } from "vitest";
import {
  parseServerMessage,
  readVoiceConfig,
  RoomVoiceClient,
  type PeerConnectionLike,
  type WebSocketLike,
} from "@/lib/voice-signaling";

describe("readVoiceConfig", () => {
  it("sem URL não configura servidor (nada conecta)", () => {
    expect(readVoiceConfig({}).signalingUrl).toBeNull();
    expect(readVoiceConfig({ VITE_VYRON_SIGNALING_URL: "https://exemplo.com" }).signalingUrl).toBeNull();
    expect(readVoiceConfig({ VITE_VYRON_SIGNALING_URL: "lixo" }).signalingUrl).toBeNull();
  });

  it("aceita ws/wss e lê ICE customizado", () => {
    const config = readVoiceConfig({
      VITE_VYRON_SIGNALING_URL: "wss://voz.exemplo.com/ws",
      VITE_VYRON_ICE_SERVERS: JSON.stringify([
        { urls: "stun:stun.exemplo.com:3478" },
        { urls: "turn:turn.exemplo.com:3478", username: "u", credential: "c" },
      ]),
    });
    expect(config.signalingUrl).toBe("wss://voz.exemplo.com/ws");
    expect(config.iceServers).toHaveLength(2);
  });

  it("ICE inválido cai no STUN padrão", () => {
    const config = readVoiceConfig({ VITE_VYRON_ICE_SERVERS: "{quebrado" });
    expect(config.iceServers[0].urls).toContain("stun:");
  });
});

describe("parseServerMessage", () => {
  it("aceita mensagens do protocolo e rejeita o resto", () => {
    expect(parseServerMessage(JSON.stringify({ type: "peer-left", peerId: "a" }))?.type).toBe("peer-left");
    expect(
      parseServerMessage(JSON.stringify({ type: "signal", from: "a", data: { kind: "offer", sdp: "x" } }))?.type,
    ).toBe("signal");
    expect(parseServerMessage(JSON.stringify({ type: "signal", from: "a", data: { kind: "offer" } }))).toBeNull();
    expect(parseServerMessage("não é json")).toBeNull();
    expect(parseServerMessage(JSON.stringify({ type: "desconhecido" }))).toBeNull();
  });
});

class FakeSocket implements WebSocketLike {
  readyState = 0;
  sent: Record<string, unknown>[] = [];
  onopen: WebSocketLike["onopen"] = null;
  onmessage: WebSocketLike["onmessage"] = null;
  onclose: WebSocketLike["onclose"] = null;
  onerror: WebSocketLike["onerror"] = null;
  send(data: string) {
    this.sent.push(JSON.parse(data));
  }
  close() {
    this.readyState = 3;
    this.onclose?.();
  }
  open() {
    this.readyState = 1;
    this.onopen?.();
  }
  receive(message: unknown) {
    this.onmessage?.({ data: JSON.stringify(message) });
  }
}

class FakePeerConnection implements PeerConnectionLike {
  connectionState = "new";
  localDescription: RTCSessionDescriptionInit | null = null;
  remoteDescription: RTCSessionDescriptionInit | null = null;
  replacedTracks: (MediaStreamTrack | null)[] = [];
  iceAdded: RTCIceCandidateInit[] = [];
  closed = false;
  onicecandidate: PeerConnectionLike["onicecandidate"] = null;
  ontrack: PeerConnectionLike["ontrack"] = null;
  onconnectionstatechange: PeerConnectionLike["onconnectionstatechange"] = null;
  addTransceiver() {
    return {
      sender: {
        replaceTrack: async (track: MediaStreamTrack | null) => {
          this.replacedTracks.push(track);
        },
      },
    };
  }
  async createOffer() {
    return { type: "offer" as RTCSdpType, sdp: "offer-sdp" };
  }
  async createAnswer() {
    return { type: "answer" as RTCSdpType, sdp: "answer-sdp" };
  }
  async setLocalDescription(desc: RTCSessionDescriptionInit) {
    this.localDescription = desc;
  }
  async setRemoteDescription(desc: RTCSessionDescriptionInit) {
    this.remoteDescription = desc;
  }
  async addIceCandidate(candidate: RTCIceCandidateInit) {
    this.iceAdded.push(candidate);
  }
  close() {
    this.closed = true;
  }
}

function makeClient() {
  const socket = new FakeSocket();
  const pcs: FakePeerConnection[] = [];
  const statuses: string[] = [];
  const client = new RoomVoiceClient({
    config: { signalingUrl: "ws://localhost:8787", token: null, iceServers: [] },
    room: "ABCDEF",
    peerId: "eu-1",
    name: "gbzin#8466",
    onStatus: (status) => statuses.push(status),
    createWebSocket: () => socket,
    createPeerConnection: () => {
      const pc = new FakePeerConnection();
      pcs.push(pc);
      return pc;
    },
    maxReconnects: 0,
  });
  return { client, socket, pcs, statuses };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("RoomVoiceClient", () => {
  it("sem URL configurada não abre socket", () => {
    const createWebSocket = vi.fn();
    const client = new RoomVoiceClient({
      config: { signalingUrl: null, token: null, iceServers: [] },
      room: "ABCDEF",
      peerId: "eu-1",
      name: "gbzin#8466",
      createWebSocket,
    });
    client.connect();
    expect(createWebSocket).not.toHaveBeenCalled();
    expect(client.status).toBe("unconfigured");
  });

  it("entra na sala e oferece pra quem já estava", async () => {
    const { client, socket, statuses } = makeClient();
    client.connect();
    socket.open();
    expect(socket.sent[0]).toMatchObject({ type: "join", room: "ABCDEF", peerId: "eu-1" });
    socket.receive({
      type: "joined",
      room: "ABCDEF",
      selfId: "eu-1",
      peers: [{ peerId: "outro-1", name: "Rafa#2048" }],
    });
    await tick();
    expect(statuses).toContain("connected");
    expect(client.peerCount).toBe(1);
    expect(socket.sent[1]).toMatchObject({
      type: "signal",
      to: "outro-1",
      data: { kind: "offer", sdp: "offer-sdp" },
    });
    client.close();
  });

  it("responde offer, enfileira ICE até ter descrição remota e troca o mic via replaceTrack", async () => {
    const { client, socket, pcs } = makeClient();
    client.connect();
    socket.open();
    socket.receive({ type: "joined", room: "ABCDEF", selfId: "eu-1", peers: [] });
    socket.receive({ type: "peer-joined", peer: { peerId: "outro-1", name: "Rafa#2048" } });
    // ICE antes do offer: fica na fila.
    socket.receive({
      type: "signal",
      from: "outro-1",
      data: { kind: "ice", candidate: { candidate: "candidate:1" } },
    });
    await tick();
    expect(pcs[0].iceAdded).toHaveLength(0);
    socket.receive({
      type: "signal",
      from: "outro-1",
      data: { kind: "offer", sdp: "offer-dele" },
    });
    await tick();
    expect(pcs[0].iceAdded).toHaveLength(1);
    expect(socket.sent.at(-1)).toMatchObject({
      type: "signal",
      to: "outro-1",
      data: { kind: "answer", sdp: "answer-sdp" },
    });

    const track = { kind: "audio" } as MediaStreamTrack;
    client.setLocalStream({ getAudioTracks: () => [track] } as unknown as MediaStream);
    client.setLocalStream(null);
    await tick();
    expect(pcs[0].replacedTracks).toEqual([track, null]);

    socket.receive({ type: "peer-left", peerId: "outro-1" });
    expect(client.peerCount).toBe(0);
    expect(pcs[0].closed).toBe(true);
    client.close();
  });
});
