"use client";

import { useMemo, useState } from "react";
import type { DragEvent } from "react";

type Card = { id: number; name: string; level: number; cost: number; power: number; color: string; soul?: number; isClimax?: boolean };

const starterDeck: Card[] = [
  { id: 1, name: "はじまりの一歩", level: 0, cost: 0, power: 2500, color: "yellow" },
  { id: 2, name: "仲間との約束", level: 0, cost: 0, power: 2000, color: "blue" },
  { id: 3, name: "放課後のひととき", level: 1, cost: 0, power: 4500, color: "green" },
  { id: 4, name: "全力のアタック", level: 1, cost: 1, power: 5500, color: "red" },
  { id: 5, name: "未来への誓い", level: 2, cost: 1, power: 8000, color: "yellow" },
  { id: 6, name: "最後の切り札", level: 3, cost: 2, power: 10000, color: "blue" }
];

const initialDeck = Array.from({ length: 50 }, (_, i) => ({ ...starterDeck[i % starterDeck.length], id: i + 1 }));
const initialHand = initialDeck.slice(0, 5);
const TURN_PHASES = ["スタンドフェイズ", "ドローフェイズ", "クロックフェイズ", "メインフェイズ", "クライマックスフェイズ", "アタックフェイズ", "エンドフェイズ"];

export default function Home() {
  const [deck, setDeck] = useState<Card[]>(initialDeck);
  const [opponentDeck, setOpponentDeck] = useState<Card[]>(initialDeck.map((card) => ({ ...card })));
  const [opponentClock, setOpponentClock] = useState<Card[]>([]);
  const [opponentLevel, setOpponentLevel] = useState<Card[]>([]);
  const [opponentWaiting, setOpponentWaiting] = useState<Card[]>([]);
  const [restedCardIds, setRestedCardIds] = useState<number[]>([]);
  const [hand, setHand] = useState<Card[]>(initialHand);
  const [clock, setClock] = useState<Card[]>([]);
  const [stock, setStock] = useState<Card[]>([]);
  const [level, setLevel] = useState<Card[]>([]);
  const [memory, setMemory] = useState<Card[]>([]);
  const [waiting, setWaiting] = useState<Card[]>([]);
  const [stage, setStage] = useState<(Card | null)[]>([null, null, null, null, null]);
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);
  const [dragOverSlot, setDragOverSlot] = useState<number | null>(null);
  const [phase, setPhase] = useState("スタンドフェイズ");
  const [turn, setTurn] = useState(1);
  const [clockPlacedThisPhase, setClockPlacedThisPhase] = useState(false);
  const [levelUpPending, setLevelUpPending] = useState(false);
  const [pendingClockDraw, setPendingClockDraw] = useState(false);
  const [attackInProgress, setAttackInProgress] = useState(false);
  const [message, setMessage] = useState("対戦準備完了。次のフェイズからルールに沿って進行します。");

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

  function placeCard(card: Card, slot: number) {
    if (phase !== "メインフェイズ") { setMessage("キャラの登場・配置はメインフェイズに行えます。"); return; }
    if (!hand.some((item) => item.id === card.id)) return;
    const currentCard = stage[slot];
    if (currentCard && !window.confirm(`この枠には「${currentCard.name}」が置かれています。控え室へ移動して、「${card.name}」を配置しますか？`)) {
      setMessage("カードの入れ替えをキャンセルしました。");
      return;
    }
    setHand((current) => current.filter((item) => item.id !== card.id));
    if (currentCard) setWaiting((current) => [...current, currentCard]);
    setStage((current) => current.map((item, index) => index === slot ? card : item));
    setSelectedCardId(null);
    setDragOverSlot(null);
    setMessage(currentCard
      ? `「${currentCard.name}」を控え室へ移動し、「${card.name}」を配置しました。`
      : `「${card.name}」を${slot < 2 ? "後列" : "前列"}に配置しました。`);
  }

  function handleStageDrop(event: DragEvent<HTMLDivElement>, slot: number) {
    event.preventDefault();
    setDragOverSlot(null);
    const cardId = Number(event.dataTransfer.getData("text/plain"));
    const card = hand.find((item) => item.id === cardId);
    if (card) placeCard(card, slot);
  }

  function handleStageDragOver(event: DragEvent<HTMLDivElement>, slot: number) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setDragOverSlot(slot);
  }

  function movePhase() {
    const currentIndex = TURN_PHASES.indexOf(phase);
    if (phase === "エンドフェイズ" && hand.length > 7) {
      setMessage(`手札が${hand.length}枚あります。7枚以下になるまで手札を選んで控え室へ捨ててください。`);
      return;
    }
    const nextPhase = TURN_PHASES[(currentIndex + 1) % TURN_PHASES.length];
    if (phase === "エンドフェイズ") {
      setTurn((value) => value + 1);
      setClockPlacedThisPhase(false);
    }
    setPhase(nextPhase);
    if (nextPhase === "スタンドフェイズ") setRestedCardIds([]);
    setSelectedCardId(null);
    if (nextPhase === "スタンドフェイズ") {
      setMessage("スタンドフェイズ：自分の舞台のキャラをスタンドします（状態管理は次段階で追加します）。");
    } else if (nextPhase === "ドローフェイズ") {
      draw(1);
    } else if (nextPhase === "クロックフェイズ") {
      setClockPlacedThisPhase(false);
      setMessage("クロックフェイズ：手札から任意で1枚クロックに置けます。置いた場合は山札から2枚引きます。");
    } else if (nextPhase === "メインフェイズ") {
      setMessage("メインフェイズ：キャラの登場・配置などを行えます。");
    } else if (nextPhase === "クライマックスフェイズ") {
      setMessage("クライマックスフェイズ：クライマックスを使用できます（カード種別の実装は次段階です）。");
    } else if (nextPhase === "アタックフェイズ") {
      setMessage("アタックフェイズ：前列のスタンド状態のキャラをクリックするとアタックします。相手の場は現在空のためダイレクトアタックになります。");
    } else {
      setMessage("エンドフェイズ：手札が8枚以上なら7枚になるまで控え室へ置きます。");
    }
  }

  function attackCard(card: Card, slot: number) {
    if (phase !== "アタックフェイズ") {
      setMessage("アタックできるのはアタックフェイズです。");
      return;
    }
    if (slot < 2) {
      setMessage("アタックできるのは前列のキャラです。");
      return;
    }
    if (restedCardIds.includes(card.id)) {
      setMessage("このキャラはすでにレストしているためアタックできません。");
      return;
    }
    if (attackInProgress) return;
    if (deck.length === 0) {
      setMessage("山札がないためトリガーチェックを行えません。先にリフレッシュ処理が必要です。");
      return;
    }
    if (opponentDeck.length === 0) {
      setMessage("対戦相手の山札がありません。ダメージ処理を行えません。");
      return;
    }

    setAttackInProgress(true);
    setRestedCardIds((current) => [...current, card.id]);

    // 現在の相手フィールドは空なので、この試作段階ではダイレクトアタックとして処理します。
    const triggerCard = deck[deck.length - 1];
    setDeck((current) => current.slice(0, -1));
    setStock((current) => [...current, triggerCard]);

    const soul = Math.max(0, (card.soul ?? 1) + 1);
    let remainingDeck = [...opponentDeck];
    const revealed: Card[] = [];
    let cancelled = false;
    for (let i = 0; i < soul && remainingDeck.length > 0; i += 1) {
      const revealedCard = remainingDeck[remainingDeck.length - 1];
      remainingDeck = remainingDeck.slice(0, -1);
      revealed.push(revealedCard);
      if (revealedCard.isClimax) {
        cancelled = true;
        break;
      }
    }
    setOpponentDeck(remainingDeck);
    const updatedOpponentClock = [...opponentClock, ...revealed];
    let remainingOpponentClock = [...updatedOpponentClock];
    const opponentLevelsGained: Card[] = [];
    const opponentWaitingGained: Card[] = [];
    while (remainingOpponentClock.length >= 7) {
      const firstSeven = remainingOpponentClock.slice(0, 7);
      opponentLevelsGained.push(firstSeven[0]);
      opponentWaitingGained.push(...firstSeven.slice(1));
      remainingOpponentClock = remainingOpponentClock.slice(7);
    }
    setOpponentClock(remainingOpponentClock);
    if (opponentLevelsGained.length) setOpponentLevel((current) => [...current, ...opponentLevelsGained]);
    if (opponentWaitingGained.length) setOpponentWaiting((current) => [...current, ...opponentWaitingGained]);
    setAttackInProgress(false);
    setMessage(
      `「${card.name}」がダイレクトアタック。トリガーチェックで「${triggerCard.name}」をストックへ。` +
      (revealed.length === 0 ? "相手にダメージは入りません。" :
        cancelled ? `相手が「${revealed[revealed.length - 1].name}」でダメージをキャンセルしました（${revealed.length}枚をクロックへ）。` :
        `相手に${revealed.length}点のダメージ。`)
    );
  }

  function addClock() {
    if (phase !== "クロックフェイズ") return setMessage("クロックにカードを置けるのはクロックフェイズです。");
    if (clockPlacedThisPhase) return setMessage("このクロックフェイズでは、すでにクロックにカードを置いています。");
    if (selectedCardId === null) return setMessage("クロックに置く手札を先にクリックして選択してください。");
    const card = hand.find((item) => item.id === selectedCardId);
    if (!card) return setMessage("選択中のカードが手札にありません。");
    setHand((current) => current.filter((item) => item.id !== card.id));
    const updatedClock = [...clock, card];
    setClock(updatedClock);
    setClockPlacedThisPhase(true);
    setSelectedCardId(null);
    if (updatedClock.length >= 7) {
      setLevelUpPending(true);
      setPendingClockDraw(true);
      setMessage("クロックが7枚になりました。下から7枚のうち1枚をレベルに選んでください。レベルアップ後に2枚引きます。");
    } else {
      draw(2);
      setMessage(`「${card.name}」をクロックに置き、山札から2枚引きました。`);
    }
  }

  function resolveLevelUp(selectedCard: Card) {
    if (!levelUpPending) return;
    const firstSeven = clock.slice(0, 7);
    if (!firstSeven.some((item) => item.id === selectedCard.id)) return;
    const remainingClock = clock.slice(7);
    setLevel((current) => [...current, selectedCard]);
    setWaiting((current) => [...current, ...firstSeven.filter((item) => item.id !== selectedCard.id)]);
    setClock(remainingClock);
    if (remainingClock.length >= 7) {
      setLevelUpPending(true);
      setMessage("レベルアップしました。クロックがまだ7枚以上あるため、次の7枚からレベルに置くカードを選んでください。");
      return;
    }
    setLevelUpPending(false);
    if (pendingClockDraw) {
      setPendingClockDraw(false);
      draw(2);
      setMessage(`「${selectedCard.name}」をレベルに置き、残り6枚を控え室へ移動しました。その後、山札から2枚引きました。`);
    } else {
      setMessage(`「${selectedCard.name}」をレベルに置き、残り6枚を控え室へ移動しました。`);
    }
  }

  function discardSelected() {
    if (phase !== "エンドフェイズ") return setMessage("手札の上限調整はエンドフェイズに行います。");
    if (selectedCardId === null) return setMessage("控え室に置く手札をクリックして選択してください。");
    if (hand.length <= 7) return setMessage("手札はすでに7枚以下です。");
    const card = hand.find((item) => item.id === selectedCardId);
    if (!card) return;
    setHand((current) => current.filter((item) => item.id !== card.id));
    setWaiting((current) => [...current, card]);
    setSelectedCardId(null);
    setMessage(`「${card.name}」を控え室に置きました。`);
  }

  function reset() {
    setDeck(initialDeck);
    setOpponentDeck(initialDeck.map((card) => ({ ...card })));
    setOpponentClock([]);
    setOpponentLevel([]);
    setOpponentWaiting([]);
    setRestedCardIds([]);
    setAttackInProgress(false);
    setHand(initialHand);
    setClock([]);
    setLevelUpPending(false);
    setPendingClockDraw(false);
    setStock([]);
    setLevel([]);
    setMemory([]);
    setWaiting([]);
    setStage([null, null, null, null, null]);
    setSelectedCardId(null);
    setDragOverSlot(null);
    setPhase("スタンドフェイズ");
    setTurn(1);
    setClockPlacedThisPhase(false);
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
          <button onClick={movePhase}>次のフェイズ →</button>
          <button className="secondary" onClick={addClock} disabled={phase !== "クロックフェイズ" || clockPlacedThisPhase}>選択カードをクロックへ</button>
          <button className="secondary" onClick={discardSelected} disabled={phase !== "エンドフェイズ" || hand.length <= 7}>選択カードを控え室へ</button>
        </div>
      </section>

      <section className="board">
        <div className="opponent">
          <div className="player-label"><span>対戦相手</span><small>準備中 · CPU / オンライン未接続</small></div>
          <div className="playmat opponent-mat">
            <div className="stock-rail"><StackZone title="ストック" count={0} /></div>
            <div className="left-zones"><div className="mat-zone climax-zone">クライマックス</div></div>
            <div className="stage-grid">
              {[0,1,2,3,4].map((slot) => <div className={"stage-slot slot-" + slot} key={slot}><span>{slot < 2 ? "後列" : "前列"}<b>□</b></span></div>)}
            </div>
            <div className="under-stage-zones"><PileZone title="クロック" cards={opponentClock} /><PileZone title="レベル" cards={opponentLevel} /></div>
            <div className="right-rail">
              <PileZone title="控え室" cards={opponentWaiting} />
              <Zone title="山札" count={opponentDeck.length} />
              <PileZone title="思い出" cards={[]} />
            </div>
          </div>
        </div>
        <div className="center-divider"><span>YOUR FIELD</span></div>
        <div className="my-field">
          <div className="player-label"><span>あなた</span><small>ターン {turn}</small></div>
          <div className="playmat">
            <div className="stock-rail"><StackZone title="ストック" count={stock.length} /></div>
            <div className="left-zones"><div className="mat-zone climax-zone">クライマックス</div></div>
            <div className="stage-grid">
              {stage.map((card, index) => (
                <div
                  className={`stage-slot slot-${index}${selectedCardId !== null && !card ? " drop-ready" : ""}${dragOverSlot === index ? " drag-over" : ""}`}
                  key={index}
                  onClick={() => {
                    if (!card && selectedCardId !== null) {
                      const selected = hand.find((item) => item.id === selectedCardId);
                      if (selected) placeCard(selected, index);
                    }
                  }}
                  onDragOver={(event) => handleStageDragOver(event, index)}
                  onDragLeave={() => setDragOverSlot((current) => current === index ? null : current)}
                  onDrop={(event) => handleStageDrop(event, index)}
                >
                  {card ? <CardTile card={card} rested={restedCardIds.includes(card.id)} onClick={() => {
                    if (phase === "アタックフェイズ") {
                      attackCard(card, index);
                      return;
                    }
                    if (selectedCardId !== null) {
                      const selected = hand.find((item) => item.id === selectedCardId);
                      if (selected) placeCard(selected, index);
                      return;
                    }
                    if (phase !== "メインフェイズ") {
                      setMessage("舞台のカードを控え室へ移動できるのはメインフェイズです。");
                      return;
                    }
                    setStage((current) => current.map((item, i) => i === index ? null : item));
                    setWaiting((current) => [...current, card]);
                    setMessage("舞台のカードを控え室へ移動しました。");
                  }} rested={restedCardIds.includes(card.id)} /> : <span>{index < 2 ? "後列" : "前列"}<b>{selectedCardId !== null ? "ここに配置" : "＋"}</b></span>}
                </div>
              ))}
            </div>
            <div className="under-stage-zones"><PileZone title="レベル" cards={level} /><PileZone title="クロック" cards={clock} /></div>
            <div className="right-rail">
              <PileZone title="思い出" cards={memory} />
              <Zone title="山札" count={deck.length} hint={topCard ? "上から引く" : "空"} />
              <PileZone title="控え室" cards={waiting} />
            </div>
          </div>
        </div>
      </section>

      <section className="hand-panel">
        <div className="hand-heading"><div><h2>手札</h2><span>{hand.length} 枚</span></div><p>メインフェイズ：カードを選択して舞台へ。クロックフェイズ：クロックに置くカードを選択。エンドフェイズ：8枚以上なら7枚になるまで選択して控え室へ。</p></div>
        <div className="hand-cards">
          {hand.map((card, index) => <CardTile
            key={card.id + "-" + index}
            card={card}
            selected={selectedCardId === card.id}
            draggable
            onDragStart={(event) => {
              event.dataTransfer.setData("text/plain", String(card.id));
              event.dataTransfer.effectAllowed = "move";
              setSelectedCardId(card.id);
            }}
            onClick={() => {
              setSelectedCardId((current) => current === card.id ? null : card.id);
              setMessage(selectedCardId === card.id ? "カードの選択を解除しました。" : `「${card.name}」を選択しました。配置先の空き枠を選んでください。`);
            }}
          />)}
          {hand.length === 0 && <p className="empty-hand">手札がありません。「1枚ドロー」を押してください。</p>}
        </div>
      </section>

      {levelUpPending && (
        <div className="level-up-backdrop">
          <section className="level-up-dialog" role="dialog" aria-modal="true" aria-labelledby="level-up-title">
            <h2 id="level-up-title">レベルアップ</h2>
            <p>クロックの下から7枚のうち、レベル置場に置くカードを1枚選んでください。残り6枚は控え室へ移動します。</p>
            <div className="level-up-cards">
              {clock.slice(0, 7).map((card) => (
                <CardTile key={card.id} card={card} onClick={() => resolveLevelUp(card)} />
              ))}
            </div>
          </section>
        </div>
      )}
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

function CardTile({ card, onClick, selected = false, draggable = false, rested = false, onDragStart }: { card: Card; onClick: () => void; selected?: boolean; draggable?: boolean; rested?: boolean; onDragStart?: (event: DragEvent<HTMLButtonElement>) => void }) {
  return <button className={`card-tile ${card.color}${selected ? " selected" : ""}${rested ? " rested" : ""}`} onClick={(event) => { event.stopPropagation(); onClick(); }} draggable={draggable} onDragStart={onDragStart} title={card.name}>
    <span className="card-rarity">DEMO</span><strong>{card.name}</strong><span className="card-art">◇</span>
    <span className="card-stats"><b>Lv.{card.level}</b><b>{card.power.toLocaleString()}</b></span>
    <span className="card-caption">コスト {card.cost} · 仮カード</span>
  </button>;
}
