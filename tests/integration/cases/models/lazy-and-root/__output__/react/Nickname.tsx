import { type ComponentPropsWithRef, useRef, useState } from "react";

export interface NicknameEvents {
  onHeard?: (line: string) => void;
}

export type NicknameAttributes = Omit<ComponentPropsWithRef<"input">, "onHeard" | "children">;

export default function Nickname({
  onHeard,
  className,
  style,
  value: _value,
  onInput,
  ...attributes
}: NicknameEvents & NicknameAttributes) {
  const [nickname, setNickname] = useState("");
  const nicknameRef = useRef(nickname);

  return (
    <input
      type="text"
      aria-label="Nickname"
      value={nickname}
      onInput={(event) => {
        nicknameRef.current = event.currentTarget.value;
        setNickname(nicknameRef.current);
        onHeard?.(`own ${nicknameRef.current}`);
        onInput?.(event);
      }}
      className={className}
      style={style}
      {...attributes}
    />
  );
}
