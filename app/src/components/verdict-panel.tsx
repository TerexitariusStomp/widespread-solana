"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { solscanTxUrl } from "@/lib/constants";

type RegistryMarket = {
  key: string;
  marketId: number;
  kind: string;
  question: string;
  resolutionRuleHash: string;
  resolution: {
    yes: string;
    no: string;
    sources: string[];
    evidenceSchema: string[];
    challengeWindowSecs: number;
  };
  widespread: { type: string; id: string; repo?: string; seq?: number };
  risk: { score: number; band: string; summary: string };
  semantics: string;
};
type SnapshotRow = {
  key: string;
  sourceHash: string;
  source: {
    status?: string;
    claim?: { id?: string; repo?: string; seq?: number };
    adjudication?: {
      verdict?: string;
      confidence?: number;
      model?: string;
      signatureId?: string;
      teeSignature?: unknown;
    };
    spec?: string;
    missing?: boolean;
  };
};
type Proof = {
  key?: string;
  proposal?: { key?: string; proposedOutcome: string; challengeUntil: string; evidenceSourceHash: string | null };
  signature?: string;
  resolutionTx?: string;
  finalMemoTx?: string;
  finalHash?: string;
};

export function VerdictPanel({ marketId }: { marketId: number }) {
  const [row, setRow] = useState<{
    market: RegistryMarket;
    snapshot: SnapshotRow | undefined;
    proof: Proof | undefined;
  } | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/data/markets.json").then((r) => r.json()),
      fetch("/data/widespread-snapshot.json").then((r) => r.json()).catch(() => ({ markets: [] })),
      fetch("/data/proofs.json").then((r) => r.json()).catch(() => ({ proofs: [] })),
    ]).then(([registry, snapshot, proofs]) => {
      const market = registry.markets?.find((item: RegistryMarket) => item.marketId === marketId);
      if (!market || !active) return;
      setRow({
        market,
        snapshot: snapshot.markets?.find((item: SnapshotRow) => item.key === market.key),
      proof: proofs.proofs?.find((item: Proof) => (item.key || item.proposal?.key) === market.key),
      });
    }).catch((error) => console.error("Verdict data unavailable:", error));
    return () => { active = false; };
  }, [marketId]);

  if (!row) return null;
  const { market, snapshot, proof } = row;
  const source = snapshot?.source;
  const adjudication = source?.adjudication;
  const grade = market.risk.band.toUpperCase();

  return (
    <section className="border border-line bg-surface/50 p-[20px] md:p-[24px] space-y-[16px]" aria-label="Verdict oracle and evidence">
      <div className="flex flex-wrap items-start justify-between gap-[12px]">
        <div>
          <p className="text-caption mb-[6px]">WIDESPREAD ORACLE RECORD</p>
          <h3 className="text-[18px] text-text-hi font-medium">{market.widespread.type === "claim" ? market.widespread.id : `Market ${market.widespread.id}`}</h3>
        </div>
        <span className="border border-line-2 px-[10px] py-[5px] font-mono text-[11px] text-text-hi">
          RESOLUTION RISK {market.risk.score}/100 · {grade}
        </span>
      </div>
      <p className="text-[13px] leading-[1.6] text-text-dim">{market.semantics}</p>
      <p className="text-[12px] leading-[1.6] text-text-dim">{market.risk.summary}</p>

      <div className="grid gap-[12px] md:grid-cols-2">
        <div className="border border-line p-[14px]">
          <p className="text-caption mb-[8px]">FROZEN YES RULE</p>
          <p className="text-[12px] leading-[1.6] text-text-hi">{market.resolution.yes}</p>
        </div>
        <div className="border border-line p-[14px]">
          <p className="text-caption mb-[8px]">FROZEN NO / FALLBACK</p>
          <p className="text-[12px] leading-[1.6] text-text-hi">{market.resolution.no}</p>
        </div>
      </div>

      <div className="grid gap-[8px] text-[12px] font-mono text-text-dim md:grid-cols-2">
        <span>RULE HASH · <code className="break-all">{market.resolutionRuleHash}</code></span>
        <span>EVIDENCE HASH · <code className="break-all">{snapshot?.sourceHash ?? "snapshot unavailable"}</code></span>
        <span>WIDESPREAD STATUS · {source?.status ?? "not found"}</span>
        <span>VERDICT · {adjudication?.verdict ?? "not adjudicated"}</span>
        <span>JUDGE · {adjudication?.model ?? "not recorded"}</span>
        <span>CONFIDENCE · {typeof adjudication?.confidence === "number" ? `${Math.round(adjudication.confidence * 100)}% (reported)` : "not recorded"}</span>
      </div>

      {adjudication?.signatureId && (
        <p className="text-[11px] text-muted">
          Provider-TEE signature metadata: {adjudication.signatureId}. This UI does not claim independent hardware-attestation verification.
          {adjudication.teeSignature ? " Signature object retained in the snapshot." : " Signature object unavailable."}
        </p>
      )}
      <div className="flex flex-wrap gap-[12px] text-[11px] font-mono">
        <Link href="/science" className="text-accent hover:text-text-hi underline underline-offset-2">Science & trust model</Link>
        {market.resolution.sources.map((sourceUrl) => (
          <a key={sourceUrl} href={sourceUrl} target="_blank" rel="noopener noreferrer" className="text-accent hover:text-text-hi underline underline-offset-2">
            Widespread source ↗
          </a>
        ))}
        {proof?.signature && <a href={solscanTxUrl(proof.signature)} target="_blank" rel="noopener noreferrer" className="text-accent hover:text-text-hi underline underline-offset-2">Proposal memo ↗</a>}
        {proof?.resolutionTx && <a href={solscanTxUrl(proof.resolutionTx)} target="_blank" rel="noopener noreferrer" className="text-accent hover:text-text-hi underline underline-offset-2">pm-AMM resolution ↗</a>}
        {proof?.finalMemoTx && <a href={solscanTxUrl(proof.finalMemoTx)} target="_blank" rel="noopener noreferrer" className="text-accent hover:text-text-hi underline underline-offset-2">Final proof memo ↗</a>}
      </div>
      {proof?.finalHash && <p className="break-all font-mono text-[10px] text-muted">FINAL RECORD SHA-256 · {proof.finalHash}</p>}
      <p className="text-[10px] leading-[1.5] text-muted">
        The market is a forecast of what the published resolution process certifies. The resolver remains centralized in this devnet MVP; memo anchors prove ledger commitment, not that the evidence is true.
      </p>
    </section>
  );
}
