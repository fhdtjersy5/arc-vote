"use client";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { useState, useEffect } from "react";

const ABI = [
  { inputs: [{ internalType: "string", name: "question", type: "string" }, { internalType: "uint256", name: "durationSeconds", type: "uint256" }], name: "createPoll", outputs: [], stateMutability: "nonpayable", type: "function" },
  { inputs: [{ internalType: "uint256", name: "id", type: "uint256" }, { internalType: "bool", name: "choice", type: "bool" }], name: "vote", outputs: [], stateMutability: "nonpayable", type: "function" },
  { inputs: [{ internalType: "uint256", name: "from", type: "uint256" }, { internalType: "uint256", name: "count", type: "uint256" }], name: "getPolls", outputs: [{ components: [{ internalType: "address", name: "creator", type: "address" }, { internalType: "string", name: "question", type: "string" }, { internalType: "uint256", name: "yes", type: "uint256" }, { internalType: "uint256", name: "no", type: "uint256" }, { internalType: "uint256", name: "endsAt", type: "uint256" }, { internalType: "bool", name: "active", type: "bool" }], internalType: "struct Vote.Poll[]", name: "", type: "tuple[]" }], stateMutability: "view", type: "function" },
  { inputs: [], name: "totalPolls", outputs: [{ internalType: "uint256", name: "", type: "uint256" }], stateMutability: "view", type: "function" },
] as const;

const ADDR = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x0000000000000000000000000000000000000000") as `0x${string}`;

export default function VoteApp() {
  const { isConnected } = useAccount();
  const [question, setQuestion] = useState("");
  const [duration, setDuration] = useState("86400");
  const [showCreate, setShowCreate] = useState(false);

  const { data: total, refetch: refetchTotal } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalPolls" });
  const count = total ? Number(total) : 0;
  const { data: polls, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getPolls", args: [BigInt(0), BigInt(Math.max(count, 1))] });
  const { writeContract, data: txHash, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });

  useEffect(() => { if (isSuccess) { refetch(); refetchTotal(); setQuestion(""); setShowCreate(false); } }, [isSuccess]);

  const sorted = polls ? [...polls].reverse() : [];
  const now = Math.floor(Date.now() / 1000);

  const pct = (yes: bigint, no: bigint) => {
    const t = Number(yes) + Number(no);
    return t === 0 ? [50, 50] : [Math.round(Number(yes) * 100 / t), Math.round(Number(no) * 100 / t)];
  };

  const timeLeft = (endsAt: bigint) => {
    const s = Number(endsAt) - now;
    if (s <= 0) return "Ended";
    if (s < 3600) return `${Math.floor(s / 60)}m left`;
    if (s < 86400) return `${Math.floor(s / 3600)}h left`;
    return `${Math.floor(s / 86400)}d left`;
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🗳️</span>
          <span className="font-bold text-lg">Arc Vote</span>
          <span className="text-xs bg-purple-500/20 text-purple-400 border border-purple-500/30 px-2 py-0.5 rounded-full">{count} polls</span>
        </div>
        <ConnectButton />
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-extrabold bg-gradient-to-br from-purple-300 to-pink-400 bg-clip-text text-transparent">On-Chain Polls</h1>
            <p className="text-gray-400 text-sm">Create polls. Vote on-chain. Trustless results.</p>
          </div>
          {isConnected && <button onClick={() => setShowCreate(!showCreate)} className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 font-semibold text-sm transition-all">+ New Poll</button>}
        </div>

        {showCreate && (
          <div className="bg-gray-900 border border-purple-500/30 rounded-2xl p-4 space-y-3">
            <input value={question} onChange={e => setQuestion(e.target.value)} maxLength={200} placeholder="Your question..." className="w-full bg-gray-800 rounded-xl px-4 py-3 outline-none border border-gray-700 focus:border-purple-500 transition-colors" />
            <select value={duration} onChange={e => setDuration(e.target.value)} className="w-full bg-gray-800 rounded-xl px-4 py-2 outline-none border border-gray-700 text-gray-300">
              <option value="3600">1 hour</option>
              <option value="86400">1 day</option>
              <option value="604800">1 week</option>
            </select>
            <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "createPoll", args: [question, BigInt(duration)] })}
              disabled={!question.trim() || isPending}
              className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-purple-500 to-pink-600 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-all">
              {isPending ? "Creating..." : "Create Poll 🗳️"}
            </button>
          </div>
        )}

        <div className="space-y-4">
          {sorted.map((poll, i) => {
            const [yesPct, noPct] = pct(poll.yes, poll.no);
            const active = Number(poll.endsAt) > now;
            const pollId = BigInt(count - 1 - i);
            return (
              <div key={i} className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold text-lg leading-snug">{poll.question}</p>
                  <span className={`text-xs px-2 py-1 rounded-full shrink-0 ${active ? "bg-green-500/20 text-green-400" : "bg-gray-700 text-gray-500"}`}>{timeLeft(poll.endsAt)}</span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-3 bg-gray-800 rounded-full overflow-hidden"><div className="h-full bg-green-500 rounded-full transition-all" style={{ width: `${yesPct}%` }} /></div>
                    <span className="text-green-400 text-sm w-12 text-right">{yesPct}% ✅</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-3 bg-gray-800 rounded-full overflow-hidden"><div className="h-full bg-red-500 rounded-full transition-all" style={{ width: `${noPct}%` }} /></div>
                    <span className="text-red-400 text-sm w-12 text-right">{noPct}% ❌</span>
                  </div>
                </div>
                <div className="text-gray-600 text-xs">{(Number(poll.yes) + Number(poll.no))} votes total</div>
                {isConnected && active && (
                  <div className="flex gap-2">
                    <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "vote", args: [pollId, true] })} className="flex-1 py-2 rounded-xl bg-green-600/30 hover:bg-green-600/50 text-green-400 font-semibold text-sm transition-all">Yes ✅</button>
                    <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "vote", args: [pollId, false] })} className="flex-1 py-2 rounded-xl bg-red-600/30 hover:bg-red-600/50 text-red-400 font-semibold text-sm transition-all">No ❌</button>
                  </div>
                )}
              </div>
            );
          })}
          {sorted.length === 0 && <p className="text-center text-gray-600 py-12">No polls yet. Create the first one!</p>}
        </div>
      </main>
      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-sm">Built on Arc Network · <a href={`https://testnet.arcscan.app/address/${ADDR}`} target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline">Contract</a></footer>
    </div>
  );
}
