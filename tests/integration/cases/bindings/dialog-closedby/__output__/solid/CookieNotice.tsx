import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface CookieNoticeProps {
  closedBy: "any" | "closerequest" | "none";
}

export default function CookieNotice(
  props: CookieNoticeProps &
    Omit<ComponentProps<"div">, "closedBy" | "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["closedBy", "class"]);

  return (
    <div class={props.class ? `cookie-notices ${props.class}` : "cookie-notices"} {...others}>
      <dialog open closedby="any" aria-label="Tip" style={{ position: "static" }}>
        <p>Press Escape or click outside to close this tip.</p>
      </dialog>
      <dialog open closedby={props.closedBy} aria-label="Cookies" style={{ position: "static" }}>
        <p>We use cookies to remember your settings.</p>
      </dialog>
    </div>
  );
}
