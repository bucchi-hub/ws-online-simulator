"use client";

import { useMemo, useState } from "react";

type Card = { id: number; name: string; level: number; cost: number; power: number; color: string };

const starterDeck: Card[] = [
  { id: 1, name: "はじまりの一歩", level: 0, cost: 0, power: 2500, color: "yellow" },
  { id: 2, name: "仲間との約束", level: 0, cost: 0, power: 2000, color: "blue" },
  { id: 3, name: "放課後のひととき", level: 1, cost: 0, power: 4500, color: "green" },
  { id: 4, name: "全力のアタック", level: 1, cost: 1, power: 5500, color: "red" },
  { id: 5, name: "未来への誓い", level: 2, cost: 1, power: 8000, color: "yellow" },
  { id: 6, name: "最後の切り札", level: 3, cost: 2, power: 10000, color: "blue" }
];

const initialHand = starterDeck.slice(0, 5);
const initialDeck = Array.from({ length: 45 }, (_, i) => starterDeck[i % starterDeck.length]);

export default function Home() {
  const [deck, setDeck] = useState<Card[]>(initialDeck);
  const [hand, setHand] = useState<Card[]>(initialHand);
  const [clock, setClock] = useState<Card[]>([]);
  const [stock, setStock] = useState<Card[]>([]);
  const [level, setLevel] = useState<Card[]>([]);
  const [memory, setMemory] = useState<Card[]>([]);
  const [waiting, setWaiting] = useState<Card[]>([]);
  const [stage, setStage] = useState<(Card | null)[]>([null, null, null, null, null]);
  const [phase, setPhase] = useState("スタンドフェイズ");
  const [turn, setTurn] = useState(1);
  const [message, setMessage] = useState("対戦準備完了。カードを引いてターンを進めましょう。");

  const topCard = useMemo(() => deck[deck.length - 1], [deck]);

  function draw(count = 1) {
    if (deck.length === 0) {
      setMessage("山札がありません。リフレッシュ処理は今後実装します。");
      return;
    }
    const actual = Math.min(count, deck.length);
    setHand((current) => [...current, ...deck.slice(-actual).reverse()]);
    setDeck((current) => current.slice(0, -actual));
    setMessage(`${actual}枚引きました。`);
  }

  function playCard(card: Card) {
    const slot = [2, 3, 4, 0, 1].find((index) => stage[index] === null) ?? -1;
    if (slot < 0) {
      setMessage("舞台に空き枠がありません。");
      return;
    }
    setHand((current) => current.filter((item) => item.id !== card.id));
    setStage((current) => current.map((item, index) => index === slot ? card : item));
    setMessage(`「${card.name}」を舞台に置きました（仮動作）。`);
  }

  function movePhase() {
    const phases = ["スタンドフェイズ", "ドローフェイズ", "クロックフェイズ", "メインフェイズ", "クライマックスフェイズ", "アタックフェイズ", "エンドフェイズ"];
    const next = (phases.indexOf(phase) + 1) % phases.length;
    if (phases[next] === "ドローフェイズ") draw();
    if (phases[next] === "スタンドフェイズ") setTurn((value) => value + 1);
    setPhase(phases[next]);
    setMessage(`フェイズを「${phases[next]}」に進めました。`);
  }

  function addClock() {
    if (!hand.length) return setMessage("手札がありません。");
    const card = hand[0];
    setHand((current) => current.slice(1));
    setClock((current) => [...current, card]);
    setMessage("手札1枚をクロックに置きました（仮動作）。");
  }

  function reset() {
    setDeck(initialDeck);
    setHand(initialHand);
    setClock([]);
    setStock([]);
    setLevel([]);
    setMemory([]);
    setWaiting([]);
    setStage([null, null, null, null, null]);
    setPhase("スタンドフェイズ");
    setTurn(1);
    setMessage("盤面を初期状態に戻しました。");
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">WEISS SCHWARZ · PLAYTEST</p>
          <h1>ヴァイスシュヴァルツ <span>オンライン対戦</span></h1>
        </div>
        <div className="top-actions">
          <span className="status"><i /> ローカルテスト</span>
          <button className="secondary" onClick={reset}>盤面リセット</button>
        </div>
      </header>

      <section className="notice">
        <strong>開発版プレビュー</strong>
        <span>表示中のカード名・数値は動作確認用の仮データです。公式カード画像・カード効果・総合ルール処理はまだ接続していません。</span>
      </section>

      <section className="toolbar">
        <div><small>TURN</small><b>{turn}</b></div>
        <div><small>PHASE</small><b>{phase}</b></div>
        <div className="toolbar-actions">
          <button onClick={() => draw()}>1枚ドロー</button>
          <button onClick={movePhase}>次のフェイズ →</button>
          <button className="secondary" onClick={addClock}>手札をクロックへ</button>
        </div>
      </section>

      <section className="board">
        <div className="opponent">
          <div className="player-label"><span>対戦相手</span><small>準備中 · CPU / オンライン未接続</small></div>
          <div className="playmat opponent-mat">
            <div className="stock-rail"><StackZone title="ストック" count={0} /></div>
            <div className="left-zones">
              <div className="mat-zone climax-zone">クライマックス</div>
              <PileZone title="レベル" cards={[]} />
              <PileZone title="クロック" cards={[]} />
            </div>
            <div className="stage-grid">
              {[0,1,2,3,4].map((slot) => <div className={"stage-slot slot-" + slot} key={slot}><span>{slot < 2 ? "後列" : "前列"}<b>□</b></span></div>)}
            </div>
            <div className="right-rail">
              <PileZone title="思い出" cards={[]} />
              <Zone title="山札" count={50} />
              <PileZone title="控え室" cards={[]} />
            </div>
          </div>
        </div>
        <div className="center-divider"><span>YOUR FIELD</span></div>
        <div className="my-field">
          <div className="player-label"><span>あなた</span><small>ターン {turn}</small></div>
          <div className="playmat">
            <div className="stock-rail"><StackZone title="ストック" count={stock.length} /></div>
            <div className="left-zones">
              <div className="mat-zone climax-zone">クライマックス</div>
              <PileZone title="レベル" cards={level} />
              <PileZone title="クロック" cards={clock} />
            </div>
            <div className="stage-grid">
              {stage.map((card, index) => (
                <div className={"stage-slot slot-" + index} key={index}>
                  {card ? <CardTile card={card} onClick={() => {
                    setStage((current) => current.map((item, i) => i === index ? null : item));
                    setWaiting((current) => [...current, card]);
                    setMessage("舞台のカードを控え室へ移動しました。");
                  }} /> : <span>{index < 2 ? "後列" : "前列"}<b>＋</b></span>}
                </div>
              ))}
            </div>
            <div className="right-rail">
              <PileZone title="思い出" cards={memory} />
              <Zone title="山札" count={deck.length} hint={topCard ? "上から引く" : "空"} />
              <PileZone title="控え室" cards={waiting} />
            </div>
          </div>
        </div>
      </section>

      <section className="hand-panel">
        <div className="hand-heading"><div><h2>手札</h2><span>{hand.length} 枚</span></div><p>カードを選択すると舞台に配置します（仮動作）</p></div>
        <div className="hand-cards">
          {hand.map((card, index) => <CardTile key={card.id + "-" + index} card={card} onClick={() => playCard(card)} />)}
          {hand.length === 0 && <p className="empty-hand">手札がありません。「1枚ドロー」を押してください。</p>}
        </div>
      </section>

      <footer className="log"><span>LOG</span>{message}</footer>
    </main>
  );
}

function Zone({ title, count, hint }: { title: string; count: string | number; hint?: string }) {
  return <div className="zone"><span>{title}</span><b>{count}</b>{hint && <small>{hint}</small>}</div>;
}

function StackZone({ title, count }: { title: string; count: number }) {
  return (
    <div className="stack-zone">
      <span>{title}</span>
      <div className="stack-cards" aria-label={`${count}枚の裏向きカード`}>
        {Array.from({ length: Math.min(count, 8) }, (_, index) => (
          <div className="card-back" key={index} style={{ transform: `translate(${index * 2}px, ${-index * 2}px)` }} />
        ))}
        {count === 0 && <small>カードなし</small>}
      </div>
      <strong>{count}</strong>
    </div>
  );
}
function PileZone({ title, cards }: { title: string; cards: Card[] }) {
  return (
    <div className="pile-zone">
      <span>{title}</span>
      <div className="pile-cards">
        {cards.slice(-4).map((card, index) => (
          <div className={`pile-card ${card.color}`} key={`${card.id}-${index}`} title={card.name}>
            <b>{card.name}</b>
            <small>Lv.{card.level}</small>
          </div>
        ))}
        {cards.length === 0 && <small className="pile-empty">カードなし</small>}
      </div>
      <strong>{cards.length}</strong>
    </div>
  );
}

function CardTile({ card, onClick }: { card: Card; onClick: () => void }) {
  return <button className={`card-tile ${card.color}`} onClick={onClick} title={card.name}>
    <span className="card-rarity">DEMO</span><strong>{card.name}</strong><span className="card-art">◇</span>
    <span className="card-stats"><b>Lv.{card.level}</b><b>{card.power.toLocaleString()}</b></span>
    <span className="card-caption">コスト {card.cost} · 仮カード</span>
  </button>;
}
