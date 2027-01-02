import { useState } from "react";
import { useAppStore } from "../store/useAppStore";
import { currencySymbol } from "../utils/currency";
import RewardLog from "./RewardLog";
import RewardCard from "./rewards/RewardCard";  
import RewardRequestToggle from "./rewards/RewardRequestToggle";

export default function Rewards() {
  const rewards = useAppStore(s => s.rewards);
  const bankAccounts = useAppStore(s => s.bankAccounts);
  const profileCurrency = useAppStore(s => s.userProfile?.currency);
  const starBalance = useAppStore(s => s.starBalance);
  const redeemReward = useAppStore(s => s.redeemReward);
  const requestReward = useAppStore(s => s.requestReward);
  const rewardRequests = useAppStore(s => s.rewardRequests);
  const rewardRequestHistory = useAppStore(s => s.rewardRequestHistory);
  const rewardRequestError = useAppStore(s => s.rewardRequestError);
  const rewardRequestInFlight = useAppStore(s => s.rewardRequestInFlight);
  const activeChild = useAppStore(s => s.activeChild);
  const children = useAppStore(s => s.children);
  const availableStars = useAppStore(s => s.getAvailableRewardStars());

  const isViewer = useAppStore(s => s.isViewer());
  const requestsAllowed =
    children.find(child => child.id === activeChild)?.allowRewardRequests !== false;

  // Pocket money can only be paid into current accounts
  const currentAccounts = Object.values(bankAccounts ?? {}).filter(a => a.type === "current");

  const [pickRewardId, setPickRewardId] = useState(null);
  const [pickAccountId, setPickAccountId] = useState("");
  const [pickAmount, setPickAmount] = useState(1);
  const [pickMode, setPickMode] = useState("redeem");
  const [pickError, setPickError] = useState("");
  const [pickExpectedCost, setPickExpectedCost] = useState(null);

  const AMOUNT_OPTIONS = [1, 5, 10, 15, 20];

  const openPicker = (reward, mode, amount, expectedCost) => {
    setPickError("");
    setPickMode(mode);
    setPickAmount(amount ?? AMOUNT_OPTIONS[0]);
    setPickAccountId(currentAccounts[0]?.id ?? "");
    setPickRewardId(reward.id);
    setPickExpectedCost(expectedCost);
  };

  const redeemOrPick = (reward, amount, expectedCost) => {
    if (reward?.type !== "pocketMoney") {
      const result = redeemReward(reward.id, { expectedCost });
      if (!result?.ok) setPickError(result?.error || "Couldn't redeem this reward");
      return;
    }
    openPicker(reward, "redeem", amount, expectedCost);
  };

  const requestOrPick = (reward) => {
    if (reward?.type !== "pocketMoney") {
      requestReward(reward.id);
      return;
    }
    openPicker(reward, "request");
  };

  const starsFor = (reward, amount) =>
    Math.ceil((amount * Number(reward.cost)) / (Number(reward.amount) || 1));

  const confirmPocketMoney = async () => {
    if (pickMode === "request") {
      if (await requestReward(pickRewardId, { amount: pickAmount })) setPickRewardId(null);
      return;
    }
    const res = redeemReward(pickRewardId, {
      accountId: pickAccountId,
      amount: pickAmount,
      expectedCost: pickExpectedCost,
    });
    if (res?.ok) setPickRewardId(null);
    else setPickError(res?.error || "Couldn't redeem this reward");
  };

  const pickReward = rewards.find(r => r.id === pickRewardId);

  // Sort rewards low → high cost; hide pocket money until a current account exists
  const sortedRewards = [...rewards]
    .filter(r => r.type !== "pocketMoney" || currentAccounts.length > 0)
    .sort((a, b) => a.cost - b.cost);

  return (
    <div className="container" style={{ maxWidth: "1200px" }}>

      {/* Page Title */}
      <h2
        className="h3 mt-3 mb-4"
        style={{
          color: "#b300ff",
          fontWeight: 700,
          letterSpacing: "0.5px",
          textAlign: "center"
        }}
      >
        Rewards
      </h2>
      {!isViewer && activeChild && (
        <RewardRequestToggle childId={activeChild} />
      )}
      {rewardRequestError && <div className="alert alert-danger" role="alert">{rewardRequestError}</div>}
      {pickError && !pickReward && (
        <div className="alert alert-danger" role="alert">{pickError}</div>
      )}
      {isViewer && !requestsAllowed && (
        <div className="alert alert-info" role="status">
          Reward requests are paused by your parent. You can keep browsing and earning Stars.
        </div>
      )}
      {isViewer && availableStars < starBalance && (
        <div className="small text-center text-muted mb-3">
          {starBalance - availableStars} Stars are reserved by pending requests.
        </div>
      )}

      {/* ⭐ Star Balance — matches Dashboard */}
 <div className="d-flex justify-content-center mb-4">
      <div
        className="p-3 text-center"
        style={{
          backgroundColor: "white",
          borderRadius: "16px",
          border: "1px solid #e6e6e6",
          minWidth: "220px",
          padding: "16px"
        }}
      >
        <h3 className="h6 mb-2" style={{ color: "#1f2a44", fontWeight: 700 }}>
          Current Stars
        </h3>
        <div style={{ fontSize: "32px", fontWeight: 800, color: "#b300ff" }}>
          {starBalance} ⭐
        </div>
      </div>
    </div>

      {/* Pending Requests (Owner Only) */}
      {!isViewer && rewardRequests.length > 0 && (
        <div className="mb-4">
          <h3
            className="h4 mb-3"
            style={{ color: "#1f2a44", fontWeight: 600, textAlign: "left" }}
          >
            Pending Reward Requests
          </h3>

          {rewardRequests.map(req => (
            <RewardCard
              key={req.id}
              item={req}
              type="request"
              onApprove={() =>
                redeemOrPick(
                  rewards.find(r => r.id === req.rewardId || r.id === req.id) ?? req,
                  req.amount,
                  req.cost
                )
              }
              onDeny={() => {
                const reason = window.prompt(
                  "Optional reason for declining this request:",
                  ""
                );
                if (reason !== null) {
                  useAppStore.getState().denyRewardRequest(req.id, reason);
                }
              }}
            />
          ))}
        </div>
      )}

      {/* Rewards List */}
      <div className="mb-4" style={{ textAlign: "left" }}>
        <h3
          className="h4 mb-3"
          style={{ color: "#1f2a44", fontWeight: 600 }}
        >
          Rewards
        </h3>

        {sortedRewards.map(r => {
          return (
            <RewardCard
              key={r.id}
              item={r}
              requestsAllowed={requestsAllowed}
              availableStars={availableStars}
              requestInFlight={rewardRequestInFlight === r.id}
              onRedeem={() => redeemOrPick(r)}
              onRequest={() => requestOrPick(r)}
            />
          );
        })}
      </div>

      {/* Pocket money account picker */}
      {pickReward && (
        <div
          style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)",
            display: "flex", justifyContent: "center", alignItems: "center", zIndex: 9999
          }}
        >
          <div
            style={{
              background: "white", borderRadius: "16px", border: "1px solid #e6e6e6",
              padding: "24px", width: "90%", maxWidth: "420px", textAlign: "left"
            }}
          >
            <h3 className="h4 mb-2" style={{ color: "#1f2a44", fontWeight: 600 }}>
              {pickMode === "request" ? "Request Pocket Money" : "Redeem Pocket Money"}
            </h3>

            <label className="form-label fw-bold">Amount</label>
            <div className="d-flex flex-wrap gap-2 mb-2">
              {AMOUNT_OPTIONS.map(a => {
                const stars = starsFor(pickReward, a);
                const affordable = stars <= Number(starBalance);
                const selected = pickAmount === a;
                return (
                  <button
                    key={a}
                    type="button"
                    disabled={
                      (!affordable && pickMode === "redeem") ||
                      (pickMode === "request" &&
                        (!requestsAllowed || stars > availableStars))
                    }
                    className="btn"
                    style={{
                      borderRadius: "10px", fontWeight: 600,
                      background: selected ? "#b300ff" : "white",
                      color: selected ? "white" : "#1f2a44",
                      border: "1px solid #dcdcdc"
                    }}
                    onClick={() => setPickAmount(a)}
                  >
                    {currencySymbol(profileCurrency)}{a}
                    <div className="small">{stars} ⭐</div>
                  </button>
                );
              })}
            </div>
            <p style={{ color: "#1f2a44" }}>
              {starsFor(pickReward, pickAmount)} ⭐ will be exchanged for{" "}
              <strong>{Number(pickAmount).toFixed(2)}</strong>
              {pickMode === "redeem" ? " in the account below." : "."}
            </p>

            {pickMode === "redeem" && (<>
            <label className="form-label fw-bold">Pay into</label>
            <select
              className="form-select mb-2"
              value={pickAccountId}
              onChange={e => setPickAccountId(e.target.value)}
              style={{ borderRadius: "12px" }}
            >
              {currentAccounts.map(a => (
                <option key={a.id} value={a.id}>
                  {a.name} ({currencySymbol(a.currency)})
                </option>
              ))}
            </select>
            </>)}

            {pickError && <div className="text-danger small mb-2">{pickError}</div>}

            <div className="d-flex justify-content-end gap-2 mt-3">
              <button
                className="btn"
                style={{ backgroundColor: "#b300ff", color: "white", fontWeight: 600, borderRadius: "10px" }}
                disabled={
                  Boolean(rewardRequestInFlight) ||
                  (pickMode === "request" &&
                    (!requestsAllowed ||
                      starsFor(pickReward, pickAmount) > availableStars))
                }
                onClick={confirmPocketMoney}
              >
                Confirm
              </button>
              <button
                className="btn"
                style={{ backgroundColor: "white", border: "1px solid #dcdcdc", fontWeight: 600, borderRadius: "10px" }}
                onClick={() => setPickRewardId(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reward Log */}
      {rewardRequestHistory.length > 0 && (
        <div className="mb-4">
          <h3 className="h4 mb-3" style={{ color: "#1f2a44", fontWeight: 600 }}>
            Reward Request History
          </h3>
          {rewardRequestHistory.map(request => (
            <div
              key={request.id}
              className="p-3 mb-2"
              style={{
                background: "white",
                border: "1px solid #e6e6e6",
                borderRadius: "14px",
                textAlign: "left",
              }}
            >
              <strong style={{ color: "#1f2a44" }}>
                {request.emoji} {request.name}
              </strong>
              <div
                className="small fw-semibold"
                style={{
                  color: request.status === "declined" ? "#cc0033" : "#15803d",
                }}
              >
                {request.status === "declined"
                  ? "Request Declined"
                  : "Reward Approved"}
              </div>
              <div className="small text-muted">
                {new Date(request.reviewedAt || 0).toLocaleString()}
              </div>
              {request.status === "declined" && request.reason && (
                <div className="small mt-1" style={{ color: "#64748b" }}>
                  Reason: {request.reason}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      <RewardLog />
    </div>
  );
}
