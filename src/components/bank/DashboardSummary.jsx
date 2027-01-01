import { Link } from "react-router-dom";
import { useAppStore } from "../../store/useAppStore";

const EMPTY_ACCOUNTS = {};

const CURRENCY_SYMBOLS = {
  GBP: "£",
  EUR: "€",
  USD: "$",
  JPY: "¥",
};

export default function DashboardBankSummary() {
  const bankAccounts = useAppStore(
    (state) => state.bankAccounts ?? EMPTY_ACCOUNTS
  );

  const getBalance = useAppStore(
    (state) => state.getBalance
  );

  const isViewer = useAppStore(
    (state) => state.isViewer()
  );

  // For now, the first account is treated as the main account.
  const mainAccount = Object.values(bankAccounts)[0];

  const balance = mainAccount
    ? getBalance(mainAccount.id)
    : 0;

  const currency = mainAccount?.currency || "GBP";

  const symbol =
    CURRENCY_SYMBOLS[currency] || currency;

  const formattedBalance = Number(balance || 0).toLocaleString(
    "en-GB",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }
  );

  return (
    <section
      className="mb-4"
      style={{
        background: "#fff",
        border: "1px solid #e5e7eb",
        borderRadius: "16px",
        padding: "20px",
        width: "100%",
        minWidth: 0,
      }}
    >
      {/* HEADER */}
      <div
        className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3"
      >
        <h3
          className="h5 mb-0"
          style={{
            color: "#1f2a44",
            fontWeight: 700,
          }}
        >
          💰 Pocket Money
        </h3>

        {mainAccount && (
          <span
            className="small"
            style={{
              color: "#64748b",
              fontWeight: 500,
            }}
          >
            {mainAccount.name}
          </span>
        )}
      </div>

      {mainAccount ? (
        <>
          {/* BALANCE */}
          <div className="mb-3">
            <div
              className="small mb-1"
              style={{ color: "#64748b" }}
            >
              Current balance
            </div>

            <div
              style={{
                color:
                  balance >= 0
                    ? "#1f2a44"
                    : "#b91c1c",
                fontSize: "clamp(28px, 4vw, 36px)",
                fontWeight: 700,
                lineHeight: 1.2,
              }}
            >
              {symbol}
              {formattedBalance}
            </div>

            <div
              className="small mt-2"
              style={{ color: "#64748b" }}
            >
              {mainAccount.name}
              {mainAccount.type
                ? ` · ${mainAccount.type}`
                : ""}
            </div>
          </div>

          {/* ACTION */}
          <div className="d-flex justify-content-end">
            <Link
              to="/bank"
              className="btn btn-sm"
              style={{
                background: "#b300ff",
                color: "#fff",
                borderRadius: "10px",
                padding: "8px 16px",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Manage Money →
            </Link>
          </div>
        </>
      ) : (
        <>
          {/* EMPTY STATE */}
          <p
            className="small mb-3"
            style={{ color: "#64748b" }}
          >
            No pocket money account has been set up yet.
          </p>

          {!isViewer && (
            <div className="d-flex justify-content-end">
              <Link
                to="/bank"
                className="btn btn-sm"
                style={{
                  background: "#b300ff",
                  color: "#fff",
                  borderRadius: "10px",
                  padding: "8px 16px",
                  fontWeight: 600,
                  textDecoration: "none",
                }}
              >
                Set Up Account
              </Link>
            </div>
          )}
        </>
      )}
    </section>
  );
}