import { Mic, Code2 } from "lucide-react";

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <div
      className="relative flex items-center justify-center rounded-xl bg-gradient-brand text-primary-foreground shadow-glow"
      style={{ width: size, height: size }}
    >
      <Code2 className="absolute opacity-30" size={size * 0.7} />
      <Mic className="relative" size={size * 0.5} strokeWidth={2.5} />
    </div>
  );
}
