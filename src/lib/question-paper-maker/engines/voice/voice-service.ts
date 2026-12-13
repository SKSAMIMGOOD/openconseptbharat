/**
 * Question Paper Maker — Optional On-Device Voice Recognition Service
 *
 * Strictly checks for genuine browser-supported local speech recognition
 * (`processLocally` / `SpeechRecognition.available()`). Never silently falls
 * back to remote cloud speech recognition.
 */

export type VoiceRecognitionState =
  | "idle"
  | "checking"
  | "ready"
  | "pack-required"
  | "listening"
  | "processing"
  | "completed"
  | "permission-denied"
  | "unsupported"
  | "error";

export const VOICE_PRIVACY_DISCLOSURE =
  "Voice typing is available only when your browser supports on-device speech recognition. Your microphone is activated only when you choose to start voice input.";

interface LocalSpeechRecognitionStatic {
  new (): LocalSpeechRecognitionInstance;
  available?: (opts: { langs: string[]; processLocally: boolean }) => Promise<string>;
  install?: (opts: { langs: string[] }) => Promise<boolean>;
}

interface LocalSpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  processLocally?: boolean;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

interface SpeechRecognitionResultEventLike {
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

function getSpeechRecognitionCtor(): LocalSpeechRecognitionStatic | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: LocalSpeechRecognitionStatic;
    webkitSpeechRecognition?: LocalSpeechRecognitionStatic;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * Checks whether genuine on-device speech recognition is available for `bcp47`.
 * Browsers that only expose cloud-backed SpeechRecognition without
 * `available()` / `processLocally` are reported as "unsupported".
 */
export async function checkOnDeviceVoiceAvailability(
  bcp47: string
): Promise<VoiceRecognitionState> {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor || typeof Ctor.available !== "function") {
    return "unsupported";
  }

  try {
    const status = await Ctor.available({
      langs: [bcp47],
      processLocally: true,
    });
    if (status === "available") return "ready";
    if (status === "downloadable" || status === "downloading") {
      return "pack-required";
    }
    return "unsupported";
  } catch {
    return "unsupported";
  }
}

export async function installOnDeviceVoicePack(
  bcp47: string
): Promise<boolean> {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor || typeof Ctor.install !== "function") {
    return false;
  }
  try {
    return await Ctor.install({ langs: [bcp47] });
  } catch {
    return false;
  }
}

export function createOnDeviceVoiceSession(params: {
  bcp47: string;
  onFinalTranscript: (text: string) => void;
  onStateChange: (state: VoiceRecognitionState, errorMsg?: string) => void;
}): { start: () => void; stop: () => void } | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor || typeof Ctor.available !== "function") {
    params.onStateChange("unsupported");
    return null;
  }

  const recognition = new Ctor();
  recognition.lang = params.bcp47;
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.processLocally = true;

  recognition.onresult = (event) => {
    params.onStateChange("processing");
    const lastIdx = event.results.length - 1;
    if (lastIdx >= 0 && event.results[lastIdx].isFinal) {
      const transcript = event.results[lastIdx][0]?.transcript?.trim() ?? "";
      if (transcript) {
        params.onFinalTranscript(transcript);
      }
      params.onStateChange("completed");
    }
  };

  recognition.onerror = (event) => {
    if (event.error === "not-allowed" || event.error === "service-not-allowed") {
      params.onStateChange("permission-denied");
    } else {
      params.onStateChange("error", event.error);
    }
  };

  recognition.onend = () => {
    // Consumer handles completed/idle transitions
  };

  return {
    start: () => {
      try {
        params.onStateChange("listening");
        recognition.start();
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unable to start voice recognition.";
        params.onStateChange("error", message);
      }
    },
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // Ignore stop errors if already ended
      }
    },
  };
}
