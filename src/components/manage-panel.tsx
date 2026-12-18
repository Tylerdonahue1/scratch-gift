"use client";

import { useState } from "react";
import { formatDollars } from "@/domain/money";

interface Addon {
  key: string;
  label: string;
  status: string;
}

interface Manage {
  giftId: string;
  status: string;
  giverName: string;
  recipientFirstName: string;
  amountCents: number;
  poolLabel: string;
  openLabel: string;
  giftUrl: string;
  replayUrl: string;
  addons: Addon[];
  canRefund: boolean;
  canRevoke: boolean;
  canUnlock: boolean;
  canRemind: boolean;
  brandName: string | null;
  riskHold: boolean;
  handoffUrl?: string;
}

async function act(token: string, action: string): Promise<Manage> {
  const response = await fetch(`/api/m/${token}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action }),
  });
  return (await response.json()) as Manage;
}

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}

export function ManagePanel({ token, initial, qrDataUrl }: { token: string; initial: Manage; qrDataUrl: string | null }) {
  const [view, setView] = useState(initial);
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const [showQr, setShowQr] = useState(false);

  async function run(action: string) {
    const next = await act(token, action);
    if (next.giftUrl) setView(next);
  }

  async function copyLink() {
    const ok = await copyText(view.giftUrl);
    setCopied(ok);
    setShared(false);
    void run("share");
  }

  async function shareLink() {
    const payload = {
      title: `A scratch for ${view.recipientFirstName}`,
      text: `${view.giverName} sent a scratch gift.`,
      url: view.giftUrl,
    };
    if (typeof navigator.share === "function") {
      try {
        await navigator.share(payload);
        setShared(true);
        setCopied(false);
        await run("share");
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    await copyLink();
  }

  return (
    <main className="app dark">
      <div className="screen" data-gift-id={view.giftId}>
        <div className="grow">
          <header className="topbar">
            <p className="wordmark">scratch·gift</p>
            <p className="kicker">{view.status}</p>
          </header>
          <h1>It&apos;s ready.</h1>
          <p className="lede">Text this to {view.recipientFirstName}. It stays sealed until they open it.</p>
          <p className="fine" style={{ textAlign: "left", marginTop: 8 }}>
            {formatDollars(view.amountCents)} · {view.poolLabel} · from {view.giverName}
          </p>
          <p className="fine" style={{ textAlign: "left", marginTop: 8 }}>
            {view.openLabel}
          </p>
          {view.riskHold ? <p className="banner">This gift is on a short hold. Sharing stays off until it is cleared.</p> : null}
          <article className="ticket" style={{ marginTop: 16 }}>
            <p className="kicker">Private link</p>
            <p className="share-url" data-testid="share-link">
              {view.giftUrl}
            </p>
          </article>
          {copied ? (
            <p className="ok" role="status">
              Copied
            </p>
          ) : null}
          {shared ? (
            <p className="ok" role="status">
              Shared
            </p>
          ) : null}
          <div className="stack" style={{ marginTop: 12 }}>
            {view.addons.map((addon) => (
              <p key={addon.key} className="fine" style={{ textAlign: "left" }}>
                {addon.label} · {addon.status.replaceAll("_", " ")}
              </p>
            ))}
          </div>
          {view.handoffUrl ? <p className="fine" style={{ textAlign: "left" }}>Hand-off link, 15 minutes: {view.handoffUrl}</p> : null}
          {showQr && qrDataUrl ? (
            // The QR is a data URL generated for this gift. next/image does not serve those.
            // eslint-disable-next-line @next/next/no-img-element
            <img className="qr" src={qrDataUrl} alt="QR code for the gift link" width={220} height={220} />
          ) : null}
          <div className="grid-2" style={{ marginTop: 8 }}>
            <button className="btn-ghost" type="button" onClick={() => void run("peek")}>
              {view.brandName ? `Brand: ${view.brandName}` : "Peek at the brand"}
            </button>
            <button className="btn-ghost" type="button" onClick={() => void run("share").then(() => setShowQr(true))}>
              In person
            </button>
            <button className="btn-ghost" type="button" onClick={() => void run("handoff")}>
              Hand it over
            </button>
            {view.canUnlock ? (
              <button className="btn-ghost" type="button" onClick={() => void run("unlock")}>
                Move it to a new phone
              </button>
            ) : null}
            {view.canRemind ? (
              <button className="btn-ghost" type="button" onClick={() => void run("remind")}>
                Remind me next year
              </button>
            ) : null}
            <button className="btn-ghost" type="button" onClick={() => void run("resend")}>
              Resend the receipt
            </button>
            {view.canRefund ? (
              <button className="btn-ghost" type="button" onClick={() => void run("refund")}>
                Refund
              </button>
            ) : null}
            {view.canRevoke ? (
              <button className="btn-ghost" type="button" onClick={() => void run("revoke")}>
                Cancel the link
              </button>
            ) : null}
          </div>
          {view.replayUrl ? (
            <p className="fine" style={{ textAlign: "left" }}>
              <a href={view.replayUrl}>Spoiler-free replay</a>
            </p>
          ) : null}
        </div>
        <div className="dock">
          <button className="btn btn-block" type="button" onClick={() => void shareLink()}>
            Text it to {view.recipientFirstName}
          </button>
          <button className="btn-ghost btn-block" type="button" onClick={() => void copyLink()}>
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
      </div>
    </main>
  );
}
