import { describe, expect, it } from "vitest";
import {
  celularStoreProduct,
  mobileComfortCombo,
  mobileComfortSeparatePrice,
  shouldOfferMobileComfortCombo,
  storeProducts,
} from "@/lib/store-products";

describe("Combo Mobile + Comfort", () => {
  it("fica fora da lista da Loja (sem cartão próprio) e o riscado é a soma", () => {
    expect(storeProducts).toHaveLength(5);
    expect(storeProducts.some((product) => product.title === mobileComfortCombo.title)).toBe(false);
    expect(storeProducts.find((product) => product.id === "vyron-steam")?.price).toBe("R$ 59,90");
    expect(mobileComfortCombo.price).toBe("R$ 89,90");
    expect(mobileComfortSeparatePrice()).toBe("R$ 99,80");
  });

  it("os 4 casos: combo só sem nenhum dos dois; destino do Celular por caso", () => {
    // sem nada
    expect(shouldOfferMobileComfortCombo(false, false)).toBe(true);
    expect(celularStoreProduct(false, false)).toBe("mobile");
    // só Comfort
    expect(shouldOfferMobileComfortCombo(false, true)).toBe(false);
    expect(celularStoreProduct(false, true)).toBe("mobile");
    // só Mobile
    expect(shouldOfferMobileComfortCombo(true, false)).toBe(false);
    expect(celularStoreProduct(true, false)).toBe("comfort");
    // com os dois
    expect(shouldOfferMobileComfortCombo(true, true)).toBe(false);
    expect(celularStoreProduct(true, true)).toBeNull();
  });
});
