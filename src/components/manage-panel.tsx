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

export function ManagePanel({ token, initial, qrDataUrl }: { token: string; initial: Manage; qrDataUrl: string | null }) {
  const [view, setView] = useState(initial);
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  async function run(action: string) {
    const next = await act(token, action);
    if (next.giftUrl) setView(next);
  }

  return (
    <main>
      <div className="screen" data-gift-id={view.giftId}>
        <p className="wordmark">sg</p>
        <p className="kicker">{view.status}</p>
        <h1>Ready to give.</h1>
        <p>
          {view.recipientFirstName}, from {view.giverName}. {formatDollars(view.amountCents)} · {view.poolLabel}.
        </p>
        <p>{view.openLabel}</p>
        {view.riskHold ? <p>This gift is on a short hold. Sharing stays off until it is cleared.</p> : null}
        <p className="code" data-testid="share-link">
          {view.giftUrl}
        </p>
        <div className="row">
          <button
            className="btn"
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(view.giftUrl);
              void run("share");
              setCopied(true);
            }}
          >
            {copied ? "Copied" : "Copy link"}
          </button>
          <button className="btn-ghost" type="button" onClick={() => void run("share").then(() => setShowQr(true))}>
            In person
          </button>
          <button className="btn-ghost" type="button" onClick={() => void run("handoff")}>
            Hand it over
          </button>
        </div>
        {view.handoffUrl ? <p>Hand-off link, 15 minutes: {view.handoffUrl}</p> : null}
        {showQr && qrDataUrl ? (
          // The QR is a data URL generated for this gift. next/image does not serve those.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qrDataUrl} alt="QR code for the gift link" width={220} height={220} />
        ) : null}
        <div className="stack" style={{ marginTop: 18 }}>
          {view.addons.map((addon) => (
            <p key={addon.key}>
              {addon.label} · {addon.status.replaceAll("_", " ")}
            </p>
          ))}
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn-ghost" type="button" onClick={() => void run("peek")}>
            {view.brandName ? `Brand: ${view.brandName}` : "Peek at the brand"}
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
        {view.replayUrl ? <p>Spoiler-free replay: {view.replayUrl}</p> : null}
      </div>
    </main>
  );
}
