import { type CSSProperties, type ClassList, type PropsOf, component$ } from "@qwik.dev/core";

export interface CookieNoticeProps {
  closedBy: "any" | "closerequest" | "none";
}

export default component$<
  CookieNoticeProps &
    Omit<PropsOf<"div">, "closedBy" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ closedBy, class: className, style, ...attributes }) => {
  return (
    <div class={["cookie-notices", className]} style={style} {...attributes}>
      <dialog open {...{ closedby: "any" }} aria-label="Tip" style={{ position: "static" }}>
        <p>Press Escape or click outside to close this tip.</p>
      </dialog>
      <dialog open {...{ closedby: closedBy }} aria-label="Cookies" style={{ position: "static" }}>
        <p>We use cookies to remember your settings.</p>
      </dialog>
    </div>
  );
});
