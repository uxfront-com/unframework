import { type ComponentProps, type JSX, createSignal, splitProps } from "solid-js";

export interface NicknameEvents {
  onHeard?: (line: string) => void;
}

export default function Nickname(
  props: NicknameEvents &
    Omit<ComponentProps<"input">, "style" | "onInput"> & {
      style?: JSX.CSSProperties;
      onInput?: Extract<ComponentProps<"input">["onInput"], (event: never) => void>;
    },
) {
  const [, others] = splitProps(props, ["onHeard", "onInput"]);

  const [nickname, setNickname] = createSignal("");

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
