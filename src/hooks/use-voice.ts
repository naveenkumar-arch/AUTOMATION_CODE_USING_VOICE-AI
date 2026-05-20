import { useCallback, useEffect, useRef, useState } from "react";

type Options = {
  onFinal: (text: string) => void;
  onInterim?: (text: string) => void;
  onError?: (msg: string) => void;
};

/**
 * Continuous speech recognition with auto-restart.
 * - continuous=true so it doesn't end after a pause
 * - interimResults=true for live transcript
 * - auto-restarts on natural `onend` while user wants to listen
 * - handles `no-speech`, `audio-capture`, `not-allowed` gracefully
 */
export function useVoiceRecognition(opts: Options | ((text: string) => void)) {
  // Backward compat: allow passing a single callback (treated as final)
  const normalized: Options =
    typeof opts === "function" ? { onFinal: opts } : opts;

  const cbRef = useRef(normalized);
  cbRef.current = normalized;

  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(false);
  const [interim, setInterim] = useState("");

  const recRef = useRef<any>(null);
  const wantListeningRef = useRef(false);
  const restartTimerRef = useRef<number | null>(null);

  // Build recognition once
  useEffect(() => {
    if (typeof window === "undefined") return;
    const SR =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SR) return;
    setSupported(true);

    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";

    rec.onresult = (ev: any) => {
      let interimText = "";
      let finalText = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i];
        const txt = res[0]?.transcript ?? "";
        if (res.isFinal) finalText += txt;
        else interimText += txt;
      }
      if (interimText) {
        setInterim(interimText);
        cbRef.current.onInterim?.(interimText);
      }
      if (finalText.trim()) {
        setInterim("");
        cbRef.current.onFinal(finalText.trim());
      }
    };

    rec.onerror = (ev: any) => {
      const err = ev?.error as string | undefined;
      // Recoverable: ignore and let onend auto-restart
      if (err === "no-speech" || err === "aborted") return;
      if (err === "not-allowed" || err === "service-not-allowed") {
        wantListeningRef.current = false;
        setListening(false);
        cbRef.current.onError?.(
          "Microphone permission denied. Enable mic access in your browser settings.",
        );
        return;
      }
      cbRef.current.onError?.(`Voice error: ${err ?? "unknown"}`);
    };

    rec.onend = () => {
      // Auto-restart if user still wants to listen
      if (wantListeningRef.current) {
        if (restartTimerRef.current) window.clearTimeout(restartTimerRef.current);
        restartTimerRef.current = window.setTimeout(() => {
          try {
            rec.start();
          } catch {
            // Already started — ignore
          }
        }, 200);
      } else {
        setListening(false);
        setInterim("");
      }
    };

    recRef.current = rec;

    return () => {
      wantListeningRef.current = false;
      if (restartTimerRef.current) window.clearTimeout(restartTimerRef.current);
      try {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.stop();
      } catch {
        /* noop */
      }
    };
  }, []);

  const start = useCallback(async () => {
    const rec = recRef.current;
    if (!rec) return;
    // Proactive permission check (best-effort; not all browsers support it)
    try {
      if (navigator.permissions && (navigator.permissions as any).query) {
        const status = await (navigator.permissions as any).query({
          name: "microphone" as PermissionName,
        });
        if (status.state === "denied") {
          cbRef.current.onError?.(
            "Microphone is blocked. Allow mic access in browser settings.",
          );
          return;
        }
      }
    } catch {
      /* Safari/Firefox may not support — ignore */
    }

    wantListeningRef.current = true;
    try {
      rec.start();
      setListening(true);
    } catch {
      // Already started — treat as listening
      setListening(true);
    }
  }, []);

  const stop = useCallback(() => {
    wantListeningRef.current = false;
    if (restartTimerRef.current) window.clearTimeout(restartTimerRef.current);
    try {
      recRef.current?.stop();
    } catch {
      /* noop */
    }
    setListening(false);
    setInterim("");
  }, []);

  return { listening, supported, start, stop, interim };
}
