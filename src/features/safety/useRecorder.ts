import { useCallback, useEffect, useRef, useState } from 'react';

/** Evidence recording (audio) — kept on this device; shared only if the user chooses. */
export function useRecorder() {
  const [state, setState] = useState<
    'idle' | 'recording' | 'saved' | 'denied' | 'unsupported'
  >('idle');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [durationMs, setDurationMs] = useState(0);
  const rec = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const [url, setUrl] = useState<string | null>(null);

  const stop = useCallback(() => {
    rec.current?.stop();
    stream.current?.getTracks().forEach((t) => {
      t.stop();
    });
  }, []);

  const start = useCallback(async () => {
    if (
      typeof MediaRecorder === 'undefined' ||
      !('mediaDevices' in navigator)
    ) {
      setState('unsupported');
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = s;
      const r = new MediaRecorder(s);
      chunks.current = [];
      const began = Date.now();
      r.ondataavailable = (e) => {
        chunks.current.push(e.data);
      };
      r.onstop = () => {
        const blob = new Blob(chunks.current, { type: r.mimeType });
        setUrl(URL.createObjectURL(blob));
        setDurationMs(Date.now() - began);
        setState('saved');
      };
      r.start();
      rec.current = r;
      setStartedAt(began);
      setState('recording');
    } catch {
      setState('denied');
    }
  }, []);

  useEffect(() => stop, [stop]);
  return {
    state,
    startedAt,
    durationMs,
    url,
    toggle: () => {
      if (state === 'recording') stop();
      else void start();
    },
  };
}
