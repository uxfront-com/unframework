import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";

export function useRefusal(text: () => string, refuse: (typed: string) => void) {
  const [refusals, setRefusals] = useState(0);
  const refusalsRef = useRef(refusals);

  const [currentRefusals] = useState(() => () => refusalsRef.current);

  const watchedValue = useMemo(() => text(), [text]);
  const previousValue = useRef(watchedValue);
  const onValueChange = useEffectEvent(() => {
    refusalsRef.current += 1;
    setRefusals(refusalsRef.current);
    refuse(text());
  });
  useEffect(() => {
    const previous = previousValue.current;
    if (Object.is(previous, watchedValue)) return;
    previousValue.current = watchedValue;
    onValueChange();
  }, [watchedValue]);

  return { refusals, currentRefusals };
}
