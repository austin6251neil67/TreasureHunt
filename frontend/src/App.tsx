import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatUSDC, formatDistanceToNow, shortAddr } from "./utils";
import { parseEther, keccak256, toBytes } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "hide", type: "function", stateMutability: "payable", inputs: [{ name: "answerHash", type: "bytes32" }, { name: "hint", type: "string" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "claim", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }, { name: "answer", type: "string" }], outputs: [] },
  { name: "getTreasure", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "address" }, { name: "", type: "string" }, { name: "", type: "uint256" }, { name: "", type: "address" }, { name: "", type: "bool" }, { name: "", type: "uint256" }] },
  { name: "getRecent", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ name: "ids", type: "uint256[]" }] },
  { name: "totalTreasures", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#fde68a";

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"hunt" | "hide">("hunt");
  const [huntId, setHuntId] = useState("");
  const [answer, setAnswer] = useState("");
  const [hint, setHint] = useState("");
  const [secretAnswer, setSecretAnswer] = useState("");
  const [reward, setReward] = useState("0.01");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const [result, setResult] = useState<string | null>(null);

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalTreasures" });
  const { data: recentIds } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecent", args: [BigInt(10)] });
  const { data: treasure } = useReadContract({ address: ADDR, abi: ABI, functionName: "getTreasure", args: huntId ? [BigInt(huntId)] : undefined, query: { enabled: !!huntId } });

  useEffect(() => { if (isSuccess) { refetch(); setHint(""); setSecretAnswer(""); setTxHash(undefined); setResult("✅ Treasure hidden!"); } }, [isSuccess]);

  const ids = (recentIds as bigint[]) ?? [];

  const doHide = () => {
    const hash = keccak256(toBytes(secretAnswer)) as `0x${string}`;
    writeContract({ address: ADDR, abi: ABI, functionName: "hide", args: [hash as `0x${string}`, hint], value: parseEther(reward) }, { onSuccess: h => setTxHash(h) });
  };

  const doClaim = () => {
    if (!huntId) return;
    writeContract({ address: ADDR, abi: ABI, functionName: "claim", args: [BigInt(huntId), answer] }, {
      onSuccess: h => setTxHash(h),
      onError: () => setResult("❌ Wrong answer!")
    });
  };

  const t = treasure as any;

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🗺️ TreasureHunt</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{total?.toString() ?? "0"} treasures hidden</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["hunt", "hide"] as const).map(tab2 => (
            <button key={tab2} onClick={() => setTab(tab2)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === tab2 ? ACCENT : "#1e293b", color: tab === tab2 ? "#000" : "#fff", fontWeight: 600, fontSize: 13 }}>
              {tab2 === "hunt" ? "🔍 Hunt" : "💰 Hide Treasure"}
            </button>
          ))}
        </div>

        {tab === "hunt" && (
          <div>
            <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
              {ids.map(id => (
                <button key={id.toString()} onClick={() => setHuntId(id.toString())} style={{ padding: "4px 10px", background: huntId === id.toString() ? ACCENT : "#1e293b", color: huntId === id.toString() ? "#000" : "#94a3b8", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12 }}>#{id.toString()}</button>
              ))}
            </div>
            <input value={huntId} onChange={e => setHuntId(e.target.value)} placeholder="Enter treasure ID..." type="number" style={{ width: "100%", background: "#1e293b", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 12 }} />
            {t && (
              <div style={{ background: "#1e293b", borderRadius: 12, padding: 20, marginBottom: 16 }}>
                <div style={{ fontSize: 32, textAlign: "center", marginBottom: 12 }}>{t[4] ? "🏆" : "💎"}</div>
                <div style={{ fontSize: 24, fontWeight: 700, color: ACCENT, textAlign: "center", marginBottom: 8 }}>{formatUSDC(t[2])} USDC</div>
                <div style={{ background: "#0f172a", borderRadius: 8, padding: "10px 14px", marginBottom: 12, fontSize: 14, color: "#e2e8f0" }}>
                  💡 Hint: <span style={{ color: ACCENT }}>{t[1]}</span>
                </div>
                {t[4] ? (
                  <div style={{ textAlign: "center", color: "#4ade80", fontWeight: 700 }}>Found by {shortAddr(t[3])}</div>
                ) : address ? (
                  <div style={{ display: "flex", gap: 8 }}>
                    <input value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Your answer..." style={{ flex: 1, background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "9px 12px", color: "#e2e8f0", fontSize: 13 }} />
                    <button onClick={doClaim} disabled={!answer || isPending} style={{ padding: "9px 18px", background: ACCENT, color: "#000", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 700, fontSize: 13 }}>Claim!</button>
                  </div>
                ) : <div style={{ textAlign: "center", color: "#64748b" }}>Connect wallet to claim</div>}
                {result && <div style={{ marginTop: 10, textAlign: "center", fontSize: 14, color: result.includes("✅") ? "#4ade80" : "#ef4444" }}>{result}</div>}
              </div>
            )}
          </div>
        )}

        {tab === "hide" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> : (
              <>
                <input value={hint} onChange={e => setHint(e.target.value)} placeholder="Riddle / hint for hunters..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 10 }} />
                <input value={secretAnswer} onChange={e => setSecretAnswer(e.target.value)} placeholder="Secret answer (hashed on-chain)" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 10 }} />
                <div style={{ marginBottom: 14 }}>
                  <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 4 }}>Reward (USDC)</div>
                  <input value={reward} onChange={e => setReward(e.target.value)} type="number" step="0.001" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                {result && <div style={{ marginBottom: 10, color: "#4ade80", fontSize: 13 }}>{result}</div>}
                <button onClick={doHide} disabled={!hint || !secretAnswer || isPending} style={{ width: "100%", padding: 12, background: hint && secretAnswer ? ACCENT : "#334155", color: "#000", border: "none", borderRadius: 8, cursor: hint && secretAnswer ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Hiding..." : `💰 Hide ${reward} USDC`}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
