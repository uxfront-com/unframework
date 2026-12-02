export interface CookieNoticeProps {
  closedBy: "any" | "closerequest" | "none";
}

export default function CookieNotice({ closedBy }: CookieNoticeProps) {
  return (
    <div class="cookie-notices">
      <dialog open closedby="any" aria-label="Tip" style={{ position: "static" }}>
        <p>Press Escape or click outside to close this tip.</p>
      </dialog>
      <dialog open closedby={closedBy} aria-label="Cookies" style={{ position: "static" }}>
        <p>We use cookies to remember your settings.</p>
      </dialog>
    </div>
  );
}
