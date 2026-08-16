import { useEffect } from "react";

/** iOS Safari ignores CSS user-select on buttons. Block selection and callouts. */
export function SelectionLock() {
  useEffect(() => {
    const prevent = (e: Event) => e.preventDefault();
    const clear = () => {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) sel.removeAllRanges();
    };
    // Empty listener is the classic iOS fix that makes user-select:none stick.
    const iosTouch = () => undefined;

    document.addEventListener("selectstart", prevent);
    document.addEventListener("contextmenu", prevent);
    document.addEventListener("selectionchange", clear);
    document.addEventListener("gesturestart", prevent);
    document.addEventListener("touchstart", iosTouch, { passive: true });
    document.addEventListener("touchend", clear);
    document.addEventListener("touchcancel", clear);

    return () => {
      document.removeEventListener("selectstart", prevent);
      document.removeEventListener("contextmenu", prevent);
      document.removeEventListener("selectionchange", clear);
      document.removeEventListener("gesturestart", prevent);
      document.removeEventListener("touchstart", iosTouch);
      document.removeEventListener("touchend", clear);
      document.removeEventListener("touchcancel", clear);
    };
  }, []);

  return null;
}
