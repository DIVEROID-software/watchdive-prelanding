import { useEffect, useState } from "react";
import { useFrozenLandingMessages } from "@/lib/i18n/use-current-locale";
import { countdownFrom } from "@/lib/launch";

export function LaunchNotice({ className = "" }: { className?: string }) {
  const messages = useFrozenLandingMessages().countdown;
  const [countdown, setCountdown] = useState<ReturnType<typeof countdownFrom>>();

  useEffect(() => {
    const update = () => {
      const remaining = countdownFrom(Date.now());
      setCountdown(remaining);
      if (!remaining) window.clearInterval(timer);
    };
    const timer = window.setInterval(update, 1000);
    update();
    return () => window.clearInterval(timer);
  }, []);

  const units = [
    { key: "days", label: messages.days },
    { key: "hours", label: messages.hrs },
    { key: "minutes", label: messages.min },
    { key: "seconds", label: messages.sec },
  ] as const;

  return (
    <div className={`text-center ${className}`}>
      <p className="text-caption uppercase text-[#36A9E1]">{messages.opens}</p>
      {countdown !== null && (
        <div
          className="mt-2 flex justify-center gap-3 text-white"
          role="timer"
          aria-live="off"
          aria-label={
            countdown
              ? messages.ariaLive.replace(
                  /\{(days|hours|minutes|seconds)\}/g,
                  (_, unit: keyof typeof countdown) => String(countdown[unit]),
                )
              : messages.ariaPending
          }
        >
          {units.map(({ key, label }) => (
            <span className="flex min-w-8 flex-col" aria-hidden="true" key={key}>
              <span className="font-mono tabular-nums">
                {countdown ? String(countdown[key]).padStart(2, "0") : "--"}
              </span>
              <span className="text-caption">{label}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
