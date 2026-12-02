"use client";

import ReactDOM from "react-dom";
import { FiX } from "react-icons/fi";

interface ModalProps {
  width?: string;
  isVisible: boolean;
  hideCross?: boolean;
  onClose: () => void;
  hidePadding?: boolean;
  children: React.ReactNode;
}

const Modal: React.FC<ModalProps> = ({
  width = "max-w-4/5",
  isVisible,
  onClose,
  children,
  hidePadding,
  hideCross = false,
}) => {
  if (!isVisible) return null;
  const root = typeof document !== "undefined" ? document.getElementById("modal-root") : null;
  if (!root) return null;

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-3">
      <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" />
      <div className={`relative z-10 ${width}`}>
        <div className="no-scrollbar relative max-h-[90vh] overflow-auto rounded-2xl border border-line bg-surface text-content shadow-pop">
          {!hideCross && (
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="absolute right-3 top-3 z-30 flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface-3 hover:text-content"
            >
              <FiX size={18} />
            </button>
          )}
          <div onClick={(e) => e.stopPropagation()} className={hidePadding ? "" : "p-5"}>
            {children}
          </div>
        </div>
      </div>
    </div>,
    root,
  );
};

export default Modal;
