import { Link } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import { usePrice } from "./access";
import { PLANS, type PlanId } from "./plans";

const ORDER = [PLANS.legacy, PLANS.infinity] as const;
const tintOf = (tint: string) => ({ "--pl-tint": tint }) as CSSProperties;

/** Legacy ou Infinity, com o preço de cada um. Serve a Loja e o checkout. */
export function PlanPicker({
  plan,
  onPick,
  name,
  disabled = false,
}: {
  plan: PlanId;
  onPick: (plan: PlanId) => void;
  /** Um por tela, pros dois botões se conhecerem. */
  name: string;
  disabled?: boolean;
}) {
  const prices = { legacy: usePrice("legacy"), infinity: usePrice("infinity") };
  return (
    <fieldset className="pl-pick" disabled={disabled}>
      <legend className="sr-only">Escolha o seu Vyron</legend>
      {ORDER.map((item) => (
        <label
          key={item.id}
          className="pl-card"
          data-on={plan === item.id || undefined}
          style={tintOf(item.tint)}
        >
          <input
            type="radio"
            name={name}
            value={item.id}
            checked={plan === item.id}
            onChange={() => onPick(item.id)}
          />
          <b>{item.name}</b>
          <small>{item.line}</small>
          <strong>{prices[item.id]}</strong>
        </label>
      ))}
    </fieldset>
  );
}

/** O que vem em cada plano, lado a lado. */
export function PlanTable({ owned }: { owned: PlanId | null }) {
  const prices = { legacy: usePrice("legacy"), infinity: usePrice("infinity") };
  const upgrade = usePrice("infinity-upgrade");
  return (
    <div className="pl-table">
      {ORDER.map((item) => {
        const has = owned === "infinity" || owned === item.id;
        return (
          <section key={item.id} style={tintOf(item.tint)} aria-label={`Vyron ${item.name}`}>
            <h3>{item.name}</h3>
            <ul>
              {item.items.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
            {has ? (
              <p className="pl-mine">Já é seu</p>
            ) : (
              <Link to="/comprar" search={{ produto: item.id }} className="pl-buy">
                {owned === "legacy" ? "Passar pro Infinity" : `Quero o ${item.name}`} ·{" "}
                {owned === "legacy" ? upgrade : prices[item.id]}
              </Link>
            )}
          </section>
        );
      })}
    </div>
  );
}
