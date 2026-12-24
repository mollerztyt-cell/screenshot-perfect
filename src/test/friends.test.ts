import { describe, expect, it } from "vitest";
import {
  EXAMPLE_PROFILES,
  acceptOutgoingRequest,
  acceptRequest,
  appendMessage,
  cancelRequest,
  declineRequest,
  defaultFriendsState,
  parseFriendsState,
  sendRequest,
  unfriend,
} from "@/lib/friends";

const spellsinger = { id: "spellsinger#3431", name: "SPELLSINGER", tag: "3431", online: false };
const nozes = { id: "nozes#4666", name: "Nozes", tag: "4666", online: true };
const real = { id: "ana#1234", name: "Ana", tag: "1234", online: true };

describe("amigos (estado local)", () => {
  it("começa vazio, sem pedido simulado", () => {
    const state = defaultFriendsState();
    expect(EXAMPLE_PROFILES).toEqual([]);
    expect(state.incoming).toEqual([]);
    expect(state.friends).toEqual([]);
    expect(state.selectedId).toBeNull();
  });

  it("aceitar move o pedido pra amigos e seleciona a conversa", () => {
    const state = acceptRequest({ ...defaultFriendsState(), incoming: [spellsinger] }, spellsinger.id);
    expect(state.incoming).toEqual([]);
    expect(state.friends).toEqual([spellsinger]);
    expect(state.selectedId).toBe(spellsinger.id);
    // Aceitar de novo não duplica.
    expect(acceptRequest(state, spellsinger.id).friends).toHaveLength(1);
  });

  it("recusar remove o pedido sem criar amizade", () => {
    const state = declineRequest({ ...defaultFriendsState(), incoming: [spellsinger] }, spellsinger.id);
    expect(state.incoming).toEqual([]);
    expect(state.friends).toEqual([]);
  });

  it("enviar/cancelar pedido, sem duplicar nem pedir pra amigo", () => {
    let state = sendRequest(defaultFriendsState(), nozes);
    expect(state.outgoing).toEqual([nozes]);
    state = sendRequest(state, nozes);
    expect(state.outgoing).toHaveLength(1);
    state = cancelRequest(state, nozes.id);
    expect(state.outgoing).toEqual([]);

    const withFriend = acceptRequest({ ...defaultFriendsState(), incoming: [spellsinger] }, spellsinger.id);
    expect(sendRequest(withFriend, spellsinger).outgoing).toEqual([]);
  });

  it("simulação: perfil de exemplo aceita o pedido enviado", () => {
    const sent = sendRequest(defaultFriendsState(), nozes);
    const accepted = acceptOutgoingRequest(sent, nozes.id);
    expect(accepted.outgoing).toEqual([]);
    expect(accepted.friends).toEqual([nozes]);
    expect(accepted.selectedId).toBe(nozes.id);
    // Cancelou antes dos 3s: o aceite simulado não ressuscita o pedido.
    expect(acceptOutgoingRequest(cancelRequest(sent, nozes.id), nozes.id).friends).toEqual([]);
  });

  it("mensagem só pra amigo, com texto limpo; desfazer apaga a conversa", () => {
    let state = acceptRequest({ ...defaultFriendsState(), incoming: [spellsinger] }, spellsinger.id);
    state = appendMessage(state, spellsinger.id, "  oi!  ", 123);
    expect(state.messages[spellsinger.id]).toHaveLength(1);
    expect(state.messages[spellsinger.id][0]).toMatchObject({
      from: "me",
      text: "oi!",
      at: 123,
    });
    expect(appendMessage(state, spellsinger.id, "   ")).toBe(state);
    expect(appendMessage(state, nozes.id, "oi")).toBe(state);

    state = unfriend(state, spellsinger.id);
    expect(state.friends).toEqual([]);
    expect(state.messages[spellsinger.id]).toBeUndefined();
    expect(state.selectedId).toBeNull();
  });

  it("parse restaura o salvo e descarta o inválido", () => {
    const saved = acceptRequest({ ...defaultFriendsState(), friends: [real] }, real.id);
    const restored = parseFriendsState(JSON.stringify(saved));
    expect(restored.friends).toEqual([real]);
    expect(restored.selectedId).toBeNull();

    expect(parseFriendsState("{quebrado")).toEqual(defaultFriendsState());
    const dirty = parseFriendsState(
      JSON.stringify({
        incoming: [{ id: 1 }, real, real, spellsinger],
        friends: "não",
        messages: { x: [{ id: "1", from: "me", text: "oi", at: 1 }, { lixo: true }] },
        selectedId: "ninguem#0000",
      }),
    );
    expect(dirty.incoming).toEqual([real]);
    expect(dirty.friends).toEqual([]);
    expect(dirty.messages.x).toHaveLength(1);
    expect(dirty.selectedId).toBeNull();
  });

  it("migra pedidos enviados da tela antiga", () => {
    const state = parseFriendsState(null, JSON.stringify(["Nozes#4666", "ninguem#1"]));
    expect(state.outgoing).toEqual([]);
    expect(state.incoming).toEqual([]);
  });
});
