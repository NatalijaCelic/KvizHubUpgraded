import { useEffect, useRef, useState } from "react";

export default function Timer({
  seconds,
  onExpire,
}: {
  seconds: number;
  onExpire: () => void;
}) {
  const [left, setLeft] = useState(seconds);
  const fired = useRef(false);

  useEffect(() => {
    setLeft(seconds);
  }, [seconds]);

  useEffect(() => {
    const id = setInterval(() => {
      setLeft((x) => {
        if (x <= 1) {
          if (!fired.current) {
            fired.current = true;
            onExpire();
          }
          return 0;
        }
        return x - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [onExpire]);

  const m = Math.floor(left / 60);
  const s = left % 60;

  return (
    <span className={`badge ${left <= 10 ? "bg-danger" : "bg-secondary"}`}>
      ⏱ {m}:{s.toString().padStart(2, "0")}
    </span>
  );
}
