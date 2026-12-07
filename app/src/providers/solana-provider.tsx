"use client";

import { ReactNode, useEffect, useState } from "react";
import { ConnectionProvider, WalletProvider, useWallet } from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import { RPC_URL } from "@/lib/constants";
import { createVerdictBurner, DEV_WALLET_NAME } from "@/providers/local-wallet-adapter";

import "@solana/wallet-adapter-react-ui/styles.css";

/** DEV-only: auto-select the local keypair wallet so E2E can drive the UI. */
function BurnerAutoConnect() {
  const { wallets, wallet, select } = useWallet();
  useEffect(() => {
    if (wallet) return;
    const dev = wallets.find((w) => w.adapter.name === DEV_WALLET_NAME);
    if (dev) select(dev.adapter.name);
  }, [wallets, wallet, select]);
  return null;
}

export function SolanaProvider({ children }: { children: ReactNode }) {
  const [wallets, setWallets] = useState<Awaited<ReturnType<typeof createVerdictBurner>>[]>([]);
  useEffect(() => {
    let active = true;
    createVerdictBurner()
      .then((wallet) => {
        if (active) setWallets([wallet]);
      })
      .catch((error) => console.error("Devnet burner setup failed:", error));
    return () => {
      active = false;
    };
  }, []);

  return (
    <ConnectionProvider endpoint={RPC_URL}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          {wallets.length > 0 && <BurnerAutoConnect />}
          {children}
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
