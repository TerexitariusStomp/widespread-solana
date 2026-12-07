import Link from "next/link";

const findings = [
  {
    title: "Evidence is part of the market",
    body: "Evidence markets are established research and product prior art. Verdict Markets makes the narrower contribution of connecting pm-AMM trading to real Widespread work claims and their evidence-production workflow.",
    href: "https://arxiv.org/abs/2606.07434",
  },
  {
    title: "Prices forecast adjudication",
    body: "A market price is a forecast of what the declared process will certify, not an oracle of objective truth. Rules, source hierarchy, fallbacks, and resolver identity are frozen before trading.",
    href: "https://arxiv.org/abs/2611.31866",
  },
  {
    title: "Resolution has structural risk",
    body: "The deterministic risk grade exposes outcome control, early knowledge, tradability, disclosure timing, and manipulability. It is a structural diagnostic, not an outcome forecast or guarantee.",
    href: "https://github.com/Aji-Q/levelfield",
  },
  {
    title: "Judges are uncertain and correlated",
    body: "Model confidence and agreement are reported as provenance, not truth. Correlated judge errors mean that multiple model outputs do not automatically provide independent validation.",
    href: "https://arxiv.org/",
  },
  {
    title: "TEE signatures need exact-byte verification",
    body: "Provider signature metadata is not presented as verified hardware attestation unless the exact request/response bytes and attestation evidence can be independently checked.",
    href: "https://github.com/nearai/nearai-cloud-verifier",
  },
];

export default function SciencePage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-[24px] py-[40px] md:px-[48px]">
      <Link href="/markets" className="mb-[24px] block font-mono text-[11px] text-muted hover:text-text-hi">← BACK TO MARKETS</Link>
      <p className="text-caption mb-[10px]">METHOD · EVIDENCE · LIMITS</p>
      <h1 className="text-[36px] leading-[1.1] tracking-[-0.03em] text-text-hi md:text-[52px]">What the price means.</h1>
      <p className="mt-[16px] max-w-3xl text-[14px] leading-[1.7] text-text-dim">
        Verdict Markets joins real pm-AMM trading with Widespread evidence and adjudication. Its prices forecast what a frozen process will certify. They do not make subjective work claims objectively true.
      </p>
      <div className="mt-[32px] space-y-[12px]">
        {findings.map((finding, index) => (
          <article key={finding.title} className="grid gap-[12px] border border-line bg-surface/40 p-[18px] md:grid-cols-[auto_1fr_auto]">
            <span className="font-mono text-[11px] text-accent">0{index + 1}</span>
            <div>
              <h2 className="text-[15px] text-text-hi">{finding.title}</h2>
              <p className="mt-[6px] text-[12px] leading-[1.6] text-text-dim">{finding.body}</p>
            </div>
            <a href={finding.href} target="_blank" rel="noopener noreferrer" className="font-mono text-[10px] text-muted underline underline-offset-2 hover:text-text-hi">READ ↗</a>
          </article>
        ))}
      </div>
      <section className="mt-[28px] border border-line-2 p-[18px]">
        <h2 className="text-[15px] text-text-hi">Trust model in this MVP</h2>
        <ul className="mt-[10px] space-y-[7px] text-[12px] leading-[1.6] text-text-dim">
          {[
            "Trading and binary settlement use the deployed pm-AMM program on Solana devnet.",
            "The market creator is the resolver; there is no bonded challenge vote or trustless oracle in this build.",
            "Memo transactions anchor record hashes and signer identity to finalized ledger slots; they do not prove the record is true.",
            "Historical resolution drills are labeled as such and are not counted as independent user adoption.",
            "Burner keys are stored in browser localStorage and are strictly for worthless devnet funds.",
          ].map((item) => <li key={item}>• {item}</li>)}
        </ul>
      </section>
      <p className="mt-[20px] text-[10px] leading-[1.6] text-muted">
        Research references are surfaced as context, not claims that the MVP implements or validates every result in those works.
      </p>
    </main>
  );
}
