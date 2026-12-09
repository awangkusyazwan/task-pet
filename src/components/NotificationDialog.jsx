import { useEffect, useRef } from "react";
import { useApp } from "../context/AppContext.jsx";
import {
  BowlIcon,
  CoinIcon,
  FishIcon,
  PawIcon,
} from "./Icons.jsx";

const NOTIFICATION_ICONS = {
  coin: CoinIcon,
  bowl: BowlIcon,
  fish: FishIcon,
  paw: PawIcon,
};

const NotificationDialog = () => {
  const { notification, dismissNotification } = useApp();
  const dialogRef = useRef(null);
  const primaryActionRef = useRef(null);
  const isOpen = Boolean(notification);

  useEffect(() => {
    if (!isOpen) return undefined;

    const previouslyFocused = document.activeElement;
    primaryActionRef.current?.focus();

    const getFocusableElements = () =>
      Array.from(
        dialogRef.current?.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      );

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        dismissNotification();
        return;
      }

      if (event.key !== "Tab") return;

      const focusable = getFocusableElements();
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey) {
        if (
          document.activeElement === first ||
          !dialogRef.current?.contains(document.activeElement)
        ) {
          event.preventDefault();
          last.focus();
        }
      } else if (
        document.activeElement === last ||
        !dialogRef.current?.contains(document.activeElement)
      ) {
        event.preventDefault();
        first.focus();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;

      if (
        previouslyFocused?.isConnected &&
        typeof previouslyFocused.focus === "function"
      ) {
        previouslyFocused.focus();
      }
    };
  }, [isOpen, dismissNotification]);

  if (!notification) return null;

  const tone = notification.tone === "warning" ? "warning" : "success";
  const NotificationIcon =
    NOTIFICATION_ICONS[notification.icon] ?? NOTIFICATION_ICONS.paw;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) dismissNotification();
      }}
    >
      <div
        ref={dialogRef}
        className={`modal modal-${tone}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="notification-title"
        aria-describedby="notification-message"
      >
        <button
          type="button"
          className="modal-close"
          aria-label="Close notification"
          onClick={dismissNotification}
        >
          ×
        </button>

        <div className="modal-icon" aria-hidden="true">
          <NotificationIcon />
        </div>
        {notification.eyebrow ? (
          <p className="modal-eyebrow">{notification.eyebrow}</p>
        ) : null}
        <h2 id="notification-title">{notification.title}</h2>
        <p id="notification-message" className="modal-message">
          {notification.message}
        </p>

        <button
          ref={primaryActionRef}
          type="button"
          className="button button-primary modal-action"
          onClick={dismissNotification}
        >
          {notification.dismissLabel ?? "Okay"}
        </button>
      </div>
    </div>
  );
};

export default NotificationDialog;