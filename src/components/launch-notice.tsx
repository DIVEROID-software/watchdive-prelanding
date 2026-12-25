import { useFrozenLandingMessages } from "@/lib/i18n/use-current-locale";

export function LaunchNotice({ className = "" }: { className?: string }) {
  const messages = useFrozenLandingMessages().countdown;

  return (
    <div className={`text-center ${className}`}>
      <p className="text-caption uppercase text-[#36A9E1]">{messages.opens}</p>
    </div>
  );
}
