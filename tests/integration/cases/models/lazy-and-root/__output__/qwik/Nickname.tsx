import { runListeners, syncListeners } from "./_unframework/runListeners";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  type QRL,
  component$,
  useSignal,
} from "@qwik.dev/core";

export interface NicknameEvents {
  onHeard$?: QRL<(line: string) => void>;
}

export default component$<
  NicknameEvents &
    Omit<PropsOf<"input">, "onHeard$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ onHeard$, class: className, style, onInput$, ...attributes }) => {
  const nickname = useSignal("");

  const currentNickname = nickname.value;

  return (
    <input
      type="text"
      aria-label="Nickname"
      value={currentNickname}
      onInput$={[
        ...syncListeners(onInput$),
        $((event, element) => {
          nickname.value = element.value;
          onHeard$?.(`own ${nickname.value}`);
          runListeners(onInput$, event, element);
        }),
      ]}
      class={className}
      style={style}
      {...attributes}
    />
  );
});
