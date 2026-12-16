import { createState } from "./_unframework/createState";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface NicknameEvents {
  onHeard?: (line: string) => void;
}

export default function Nickname(
  props: NicknameEvents &
    Omit<ComponentProps<"input">, "class" | "style" | "onInput"> & {
      class?: string;
      style?: JSX.CSSProperties;
      onInput?: Extract<ComponentProps<"input">["onInput"], (event: never) => void>;
    },
) {
  const others = omit(props, "onHeard", "onInput");

  const [nickname, setNickname] = createState("");

  return (
    <input
      type="text"
      aria-label="Nickname"
      value={nickname()}
      onInput={(event) => {
        setNickname(event.currentTarget.value);
        props.onHeard?.(`own ${nickname()}`);
        props.onInput?.(event);
      }}
      {...others}
    />
  );
}
