import { cx } from "./_unframework/cx";
import type { ComponentPropsWithRef } from "react";

export interface CookieNoticeProps {
  closedBy: "any" | "closerequest" | "none";
}

export type CookieNoticeAttributes = Omit<ComponentPropsWithRef<"div">, "closedBy" | "children">;

export default function CookieNotice({
  closedBy,
  className,
  style,
  ...attributes
}: CookieNoticeProps & CookieNoticeAttributes) {
  return (
    <div className={cx("cookie-notices", className)} style={style} {...attributes}>
      <dialog open closedby="any" aria-label="Tip" style={{ position: "static" }}>
        <p>Press Escape or click outside to close this tip.</p>
      </dialog>
      <dialog open closedby={closedBy} aria-label="Cookies" style={{ position: "static" }}>
        <p>We use cookies to remember your settings.</p>
      </dialog>
    </div>
  );
}
