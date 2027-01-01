import { useState } from "react";
import {
  ChevronDown,
  Check,
  Users,
  Smartphone,
  Plus,
  X,
} from "lucide-react";
import ChildAvatar from "./ChildAvatar";

export default function ChildSwitcher({
  children = [],
  activeChild,
  onChildSelect,
  onManageChildren,
  onSetupChildView,
  onAddChild,
}) {
  const [open, setOpen] = useState(false);

  const handleChildSelect = (child) => {
    onChildSelect?.(child);
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="child-switcher-trigger"
      >
        <ChildAvatar
          child={activeChild}
          size={30}
          name={false}
        />

        <div className="child-switcher-details">
          <span className="child-name">
            {activeChild?.preferredName ||
              activeChild?.fullName ||
              "Child"}
          </span>

          {children.length > 1 && (
            <span className="child-count">
              {children.length} Children
            </span>
          )}
        </div>

        <ChevronDown size={18} />
      </button>

      {open && (
        <>
          <div
            className="child-switcher-backdrop"
            onClick={() => setOpen(false)}
          />

          <div className="child-switcher-sheet">
            <div className="sheet-header">
              <h3>Select Child</h3>

              <button
                type="button"
                className="icon-button"
                onClick={() => setOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="child-list">
              {children.map((child) => {
                const isActive =
                  child.id === activeChild?.id;

                return (
                  <button
                    key={child.id}
                    type="button"
                    className={`child-row ${
                      isActive ? "active" : ""
                    }`}
                    onClick={() =>
                      handleChildSelect(child)
                    }
                  >
                    <ChildAvatar
                      child={child}
                      size={38}
                      name={false}
                    />

                    <div className="child-row-content">
                      <span>
                        {child.preferredName ||
                          child.fullName}
                      </span>

                      {isActive && (
                        <small>Current Child</small>
                      )}
                    </div>

                    {isActive && (
                      <Check size={18} />
                    )}
                  </button>
                );
              })}
            </div>

<div className="sheet-actions">
  <button
    type="button"
    className="action-item"
    onClick={() => {
      setOpen(false);
      window.location.hash = "#/settings/family";
    }}
  >
    <Smartphone size={18} />
    Set Child View
  </button>

  <button
    type="button"
    className="action-item"
    onClick={() => {
      setOpen(false);
      window.location.hash = "#/settings/child";
    }}
  >
    <Users size={18} />
    Manage Children
  </button>

  <button
    type="button"
    className="action-item"
    onClick={() => {
      setOpen(false);
      window.location.hash = "#/settings/child?add=true";
    }}
  >
    <Plus size={18} />
    Add Child
  </button>
</div>
          </div>
        </>
      )}

      <style jsx>{`
        .child-switcher-trigger {
          display: flex;
          align-items: center;
          gap: 10px;
          border: none;
          background: transparent;
          cursor: pointer;
          padding: 6px 10px;
          border-radius: 12px;
          transition: background 0.2s;
          color: inherit;
        }

        .child-switcher-trigger:hover {
          background: rgba(0, 0, 0, 0.05);
        }

        .child-switcher-details {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          min-width: 0;
        }

        .child-name {
          font-weight: 600;
          font-size: 14px;
          line-height: 1.2;
        }

        .child-count {
          font-size: 11px;
          opacity: 0.7;
        }

        .child-switcher-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.45);
          z-index: 999;
        }

        .child-switcher-sheet {
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          background: white;
          border-radius: 20px 20px 0 0;
          z-index: 1000;
          padding: 20px;
          max-height: 80vh;
          overflow-y: auto;
        }

        .sheet-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }

        .sheet-header h3 {
          margin: 0;
        }

        .icon-button {
          border: none;
          background: transparent;
          cursor: pointer;
        }

        .child-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .child-row {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 12px;
          background: white;
          cursor: pointer;
        }

        .child-row.active {
          border-color: #7c3aed;
          background: #f5f3ff;
        }

        .child-row-content {
          flex: 1;
          text-align: left;
        }

        .child-row-content span {
          display: block;
          font-weight: 600;
        }

        .child-row-content small {
          color: #7c3aed;
        }

        .sheet-actions {
          border-top: 1px solid #e5e7eb;
          margin-top: 20px;
          padding-top: 16px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .action-item {
          display: flex;
          align-items: center;
          gap: 10px;
          border: none;
          background: #f8fafc;
          border-radius: 12px;
          padding: 12px;
          cursor: pointer;
          font-weight: 500;
        }

        .action-item:hover {
          background: #eef2ff;
        }
      `}</style>
    </>
  );
}