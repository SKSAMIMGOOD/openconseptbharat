/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  Camera,
  X,
  RefreshCw,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Grid,
  FolderOpen,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/common/Button";
import { cn } from "@/lib/utils/cn";
import { releaseCanvasBuffer } from "@/lib/utils/memory";
import type { RawDocumentPage } from "@/types/raw-image-to-pdf";

interface VideoDeviceOption {
  deviceId: string;
  label: string;
}

interface ImageCaptureLike {
  takePhoto: () => Promise<Blob>;
}

interface CameraDiagnostics {
  errorName: string;
  errorMessage: string;
  isSecureContext: boolean;
  hasMediaDevices: boolean;
  hasGetUserMedia: boolean;
  permissionState: string;
  permissionsPolicyAllowed: string;
  videoInputCount: number;
}

type DocumentWithPolicy = Document & {
  featurePolicy?: { allowsFeature?: (feature: string) => boolean };
  permissionsPolicy?: { allowsFeature?: (feature: string) => boolean };
};

function getCameraPolicyAllowed(): boolean | null {
  if (typeof document === "undefined") return null;
  const doc = document as DocumentWithPolicy;
  try {
    if (typeof doc.permissionsPolicy?.allowsFeature === "function") {
      return doc.permissionsPolicy.allowsFeature("camera");
    }
    if (typeof doc.featurePolicy?.allowsFeature === "function") {
      return doc.featurePolicy.allowsFeature("camera");
    }
  } catch {
    // Ignore unsupported policy query
  }
  return null;
}

async function collectCameraDiagnostics(err: unknown): Promise<CameraDiagnostics> {
  const errorName = err instanceof Error ? err.name : "UnknownError";
  const errorMessage = err instanceof Error ? err.message : String(err || "Unknown error");
  const isSecureContext = typeof window !== "undefined" ? Boolean(window.isSecureContext) : false;
  const hasMediaDevices = typeof navigator !== "undefined" && Boolean(navigator.mediaDevices);
  const hasGetUserMedia =
    hasMediaDevices && typeof navigator.mediaDevices.getUserMedia === "function";

  let permissionState = "unsupported";
  if (typeof navigator !== "undefined" && typeof navigator.permissions?.query === "function") {
    try {
      const status = await navigator.permissions.query({ name: "camera" as PermissionName });
      permissionState = status.state;
    } catch {
      permissionState = "unavailable";
    }
  }

  const policyAllowed = getCameraPolicyAllowed();
  const permissionsPolicyAllowed =
    policyAllowed === null ? "unsupported" : String(policyAllowed);

  let videoInputCount = 0;
  if (hasMediaDevices && typeof navigator.mediaDevices.enumerateDevices === "function") {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      videoInputCount = devices.filter((d) => d.kind === "videoinput").length;
    } catch {
      videoInputCount = -1;
    }
  }

  return {
    errorName,
    errorMessage,
    isSecureContext,
    hasMediaDevices,
    hasGetUserMedia,
    permissionState,
    permissionsPolicyAllowed,
    videoInputCount,
  };
}

export interface DesktopCameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCaptureFile: (file: File, retakePageId?: string | null) => Promise<void> | void;
  onRemovePage: (pageId: string) => void;
  onFallbackSelectFiles: () => void;
  onFallbackNativePicker?: () => void;
  showNativePickerFallback?: boolean;
  capturedPages: RawDocumentPage[];
  totalPagesCount: number;
  maxBatchSize: number;
  initialRetakePageId?: string | null;
  isProcessing?: boolean;
}

function mapCameraErrorMessage(
  err: unknown,
  diag?: CameraDiagnostics
): string {
  const name = err instanceof Error ? err.name : "";
  const msg = err instanceof Error ? err.message : "";
  const policyBlocked =
    diag?.permissionsPolicyAllowed === "false" ||
    /permissions?\s*policy|feature\s*policy/i.test(msg);

  if (policyBlocked) {
    return "Camera access is blocked by the page Permissions-Policy header. Reload the page or check site headers.";
  }

  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      if (diag?.permissionState === "granted") {
        return "Browser camera permission is granted, but camera access was blocked by OS privacy settings, browser policy, or an active restriction.";
      }
      return "Camera permission was denied. Please allow camera access in your browser address bar or site settings, then click Retry.";
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "No camera was found on this device. Connect a webcam or phone camera and click Retry, or select image files instead.";
    case "NotReadableError":
    case "TrackStartError":
      return "The selected camera is currently in use by another application (such as Zoom, Teams, or Phone Link). Close the other app and click Retry.";
    case "OverconstrainedError":
    case "ConstraintNotSatisfiedError":
      return "The selected camera does not support the requested video settings. Please try another camera or click Retry.";
    case "SecurityError":
      return "Camera access is blocked in an insecure browser context. Use HTTPS or localhost.";
    case "AbortError":
      return "Camera stream initialization was interrupted. Please click Retry.";
    default:
      return msg
        ? `Camera stream initialization failed: ${msg}`
        : "Camera stream initialization failed. Please check your camera connection and permissions.";
  }
}

export const DesktopCameraModal: React.FC<DesktopCameraModalProps> = ({
  isOpen,
  onClose,
  onCaptureFile,
  onRemovePage,
  onFallbackSelectFiles,
  onFallbackNativePicker,
  showNativePickerFallback = false,
  capturedPages,
  totalPagesCount,
  maxBatchSize,
  initialRetakePageId = null,
  isProcessing = false,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const isOpenRef = useRef<boolean>(isOpen);
  const requestIdRef = useRef<number>(0);

  const [cameras, setCameras] = useState<VideoDeviceOption[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [isInitializing, setIsInitializing] = useState<boolean>(false);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [devDiagnostics, setDevDiagnostics] = useState<CameraDiagnostics | null>(null);
  const [showGuides, setShowGuides] = useState<boolean>(true);
  const [retakeTargetId, setRetakeTargetId] = useState<string | null>(initialRetakePageId);
  const [streamResolution, setStreamResolution] = useState<{ width: number; height: number } | null>(
    null
  );

  isOpenRef.current = isOpen;

  useEffect(() => {
    setRetakeTargetId(initialRetakePageId);
  }, [initialRetakePageId, isOpen]);

  const stopCameraStream = useCallback(() => {
    const activeStream = streamRef.current;
    if (activeStream) {
      activeStream.getTracks().forEach((track) => {
        track.onended = null;
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      streamRef.current = null;
    }

    const videoEl = videoRef.current;
    if (videoEl) {
      try {
        videoEl.pause();
      } catch {
        // Ignore pause errors
      }
      videoEl.srcObject = null;
    }
    setStreamResolution(null);
  }, []);

  const refreshCameraList = useCallback(async (preferredDeviceId?: string) => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.enumerateDevices) {
      return;
    }
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = devices
        .filter((device) => device.kind === "videoinput")
        .map((device, idx) => ({
          deviceId: device.deviceId,
          label: device.label || `Camera ${idx + 1}`,
        }));

      if (!isMountedRef.current || !isOpenRef.current) return;
      setCameras(videoInputs);

      if (preferredDeviceId && videoInputs.some((c) => c.deviceId === preferredDeviceId)) {
        setSelectedDeviceId(preferredDeviceId);
      } else if (videoInputs.length > 0) {
        setSelectedDeviceId((prev) =>
          prev && videoInputs.some((c) => c.deviceId === prev) ? prev : videoInputs[0].deviceId
        );
      }
    } catch {
      // Ignore enumeration errors
    }
  }, []);

  const startCamera = useCallback(
    async (deviceId?: string) => {
      const reqId = ++requestIdRef.current;
      stopCameraStream();
      setErrorMessage(null);
      setDevDiagnostics(null);
      setIsInitializing(true);

      if (typeof window === "undefined" || typeof navigator === "undefined") {
        setIsInitializing(false);
        setErrorMessage("Camera access requires a browser environment.");
        return;
      }

      if (!window.isSecureContext) {
        setIsInitializing(false);
        setErrorMessage(
          "Camera access requires a secure browser context (HTTPS or localhost)."
        );
        return;
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        setIsInitializing(false);
        setErrorMessage(
          "This browser does not support live camera access (MediaDevices API). Please select image files instead."
        );
        return;
      }

      const policyAllowed = getCameraPolicyAllowed();
      if (policyAllowed === false) {
        const diag = await collectCameraDiagnostics(
          new DOMException("Camera blocked by Permissions-Policy", "NotAllowedError")
        );
        if (process.env.NODE_ENV === "development") {
          setDevDiagnostics(diag);
          console.warn("[DesktopCameraModal] Camera blocked by Permissions-Policy", diag);
        }
        setIsInitializing(false);
        setErrorMessage(mapCameraErrorMessage(new Error("Permissions-Policy"), diag));
        return;
      }

      const acquireStream = async (): Promise<MediaStream> => {
        const primaryConstraints: MediaStreamConstraints = {
          audio: false,
          video: deviceId
            ? {
                deviceId: { exact: deviceId },
                width: { ideal: 3840 },
                height: { ideal: 2160 },
              }
            : {
                width: { ideal: 3840 },
                height: { ideal: 2160 },
              },
        };

        try {
          return await navigator.mediaDevices.getUserMedia(primaryConstraints);
        } catch (err) {
          const errName = err instanceof Error ? err.name : "";
          // Retry with minimal constraints unless access was explicitly denied, insecure, or no device exists
          if (
            errName !== "NotAllowedError" &&
            errName !== "PermissionDeniedError" &&
            errName !== "NotFoundError" &&
            errName !== "DevicesNotFoundError" &&
            errName !== "SecurityError"
          ) {
            return await navigator.mediaDevices.getUserMedia({
              audio: false,
              video: deviceId ? { deviceId: { ideal: deviceId } } : true,
            });
          }
          throw err;
        }
      };

      try {
        const stream = await acquireStream();

        // Guard against delayed stream resolution after modal closed, unmounted, or switched camera
        if (!isMountedRef.current || !isOpenRef.current || reqId !== requestIdRef.current) {
          stream.getTracks().forEach((track) => {
            try {
              track.stop();
            } catch {
              // Ignore
            }
          });
          return;
        }

        streamRef.current = stream;

        const videoTrack = stream.getVideoTracks()[0];
        const trackSettings = videoTrack?.getSettings?.();
        const activeDeviceId = trackSettings?.deviceId || deviceId;

        if (videoTrack) {
          videoTrack.onended = () => {
            if (!isMountedRef.current || !isOpenRef.current || reqId !== requestIdRef.current) {
              return;
            }
            stopCameraStream();
            setErrorMessage(
              "Camera was disconnected or stopped. Reconnect your camera and click Retry."
            );
          };
        }

        const videoEl = videoRef.current;
        if (videoEl) {
          videoEl.srcObject = stream;
          videoEl.onloadedmetadata = () => {
            if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
              setStreamResolution({
                width: videoEl.videoWidth,
                height: videoEl.videoHeight,
              });
            }
          };
          try {
            await videoEl.play();
          } catch {
            // AutoPlay may already be running
          }
        }

        // Enumerate cameras after permission is granted so labels are populated
        await refreshCameraList(activeDeviceId);
      } catch (err) {
        if (!isMountedRef.current || !isOpenRef.current || reqId !== requestIdRef.current) {
          return;
        }
        stopCameraStream();
        const diag = await collectCameraDiagnostics(err);
        if (process.env.NODE_ENV === "development") {
          setDevDiagnostics(diag);
          console.warn("[DesktopCameraModal] Camera initialization error", diag);
        }
        setErrorMessage(mapCameraErrorMessage(err, diag));
      } finally {
        if (isMountedRef.current && reqId === requestIdRef.current) {
          setIsInitializing(false);
        }
      }
    },
    [refreshCameraList, stopCameraStream]
  );

  // Start camera when modal opens; clean up on close
  useEffect(() => {
    if (!isOpen) {
      requestIdRef.current++;
      stopCameraStream();
      setErrorMessage(null);
      return;
    }

    startCamera(selectedDeviceId || undefined);

    const handleDeviceChange = () => {
      refreshCameraList();
    };
    const handlePageHide = () => {
      requestIdRef.current++;
      stopCameraStream();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        requestIdRef.current++;
        stopCameraStream();
        onClose();
      }
    };

    navigator.mediaDevices?.addEventListener?.("devicechange", handleDeviceChange);
    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("beforeunload", handlePageHide);
    window.addEventListener("keydown", handleKeyDown);

    const reqCounter = requestIdRef;
    return () => {
      navigator.mediaDevices?.removeEventListener?.("devicechange", handleDeviceChange);
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("beforeunload", handlePageHide);
      window.removeEventListener("keydown", handleKeyDown);
      reqCounter.current++;
      stopCameraStream();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Ensure tracks are always stopped on unmount
  useEffect(() => {
    const reqCounter = requestIdRef;
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      reqCounter.current++;
      stopCameraStream();
    };
  }, [stopCameraStream]);

  const handleCameraSwitch = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextDeviceId = e.target.value;
    setSelectedDeviceId(nextDeviceId);
    startCamera(nextDeviceId);
  };

  const handleCloseModal = () => {
    requestIdRef.current++;
    stopCameraStream();
    onClose();
  };

  const captureFromVideoFrame = async (videoEl: HTMLVideoElement): Promise<Blob> => {
    const width = videoEl.videoWidth;
    const height = videoEl.videoHeight;
    if (width <= 0 || height <= 0) {
      throw new Error("Camera video stream is not ready yet.");
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    try {
      const ctx = canvas.getContext("2d", { willReadFrequently: false });
      if (!ctx) {
        throw new Error("Failed to create capture canvas.");
      }
      ctx.drawImage(videoEl, 0, 0, width, height);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) => {
            if (result) resolve(result);
            else reject(new Error("Failed to encode captured frame."));
          },
          "image/jpeg",
          0.95
        );
      });
      return blob;
    } finally {
      releaseCanvasBuffer(canvas);
    }
  };

  const handleCapturePhoto = async () => {
    if (isCapturing || isProcessing || isInitializing || errorMessage) return;
    if (!retakeTargetId && totalPagesCount >= maxBatchSize) return;

    const videoEl = videoRef.current;
    const activeStream = streamRef.current;
    if (!videoEl || !activeStream) {
      setErrorMessage("Camera stream is not active. Click Retry to reconnect.");
      return;
    }

    setIsCapturing(true);
    try {
      let capturedBlob: Blob | null = null;
      const videoTrack = activeStream.getVideoTracks()[0];

      // Prefer ImageCapture.takePhoto() for full sensor resolution where supported
      const ImageCaptureCtor = (
        window as unknown as { ImageCapture?: new (track: MediaStreamTrack) => ImageCaptureLike }
      ).ImageCapture;

      if (typeof ImageCaptureCtor === "function" && videoTrack) {
        try {
          const imageCapture = new ImageCaptureCtor(videoTrack);
          capturedBlob = await imageCapture.takePhoto();
        } catch {
          capturedBlob = null;
        }
      }

      if (!capturedBlob) {
        capturedBlob = await captureFromVideoFrame(videoEl);
      }

      const ext = capturedBlob.type === "image/png" ? "png" : "jpg";
      const fileName = `document-camera-${Date.now()}.${ext}`;
      const file = new File([capturedBlob], fileName, {
        type: capturedBlob.type || "image/jpeg",
        lastModified: Date.now(),
      });

      const currentRetakeId = retakeTargetId;
      await onCaptureFile(file, currentRetakeId);
      if (currentRetakeId) {
        setRetakeTargetId(null);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error && err.message
          ? err.message
          : "Failed to capture image from camera."
      );
    } finally {
      if (isMountedRef.current) {
        setIsCapturing(false);
      }
    }
  };

  if (!isOpen) return null;

  const isBatchFull = !retakeTargetId && totalPagesCount >= maxBatchSize;
  const canCapture =
    !isInitializing && !isCapturing && !isProcessing && !errorMessage && !isBatchFull;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="desktop-camera-heading"
    >
      <div className="relative flex flex-col w-full max-w-4xl max-h-[94dvh] bg-white dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-surface-200 dark:border-surface-800 bg-surface-50 dark:bg-surface-950/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 flex items-center justify-center border border-emerald-200/80 dark:border-emerald-800/70">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h3
                id="desktop-camera-heading"
                className="text-sm sm:text-base font-bold text-surface-900 dark:text-surface-100"
              >
                Document Camera
              </h3>
              <p className="text-xs text-surface-500 dark:text-surface-400">
                {retakeTargetId
                  ? "Retaking selected page • Position document and click Capture"
                  : `Pages: ${totalPagesCount} of ${maxBatchSize}${
                      streamResolution
                        ? ` • ${streamResolution.width}×${streamResolution.height}`
                        : ""
                    }`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Camera Selector Dropdown */}
            {cameras.length > 0 && (
              <select
                value={selectedDeviceId}
                onChange={handleCameraSwitch}
                disabled={isInitializing}
                aria-label="Select Camera Device"
                className="max-w-[180px] sm:max-w-[240px] px-2.5 py-1.5 text-xs font-medium rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-800 text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {cameras.map((cam) => (
                  <option key={cam.deviceId} value={cam.deviceId}>
                    {cam.label}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setShowGuides((prev) => !prev)}
              title={showGuides ? "Hide alignment guides" : "Show alignment guides"}
              className={cn(
                "p-2 rounded-lg border text-xs font-medium transition-colors",
                showGuides
                  ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300"
                  : "bg-white dark:bg-surface-800 border-surface-200 dark:border-surface-700 text-surface-600 dark:text-surface-300"
              )}
            >
              <Grid className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleCloseModal}
              aria-label="Close Document Camera"
              className="p-2 rounded-lg text-surface-500 hover:text-surface-900 dark:text-surface-400 dark:hover:text-white hover:bg-surface-200/70 dark:hover:bg-surface-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Preview Stage */}
        <div className="relative flex-1 min-h-[280px] sm:min-h-[380px] bg-slate-950 flex items-center justify-center overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={cn(
              "w-full h-full max-h-[55dvh] object-contain",
              (isInitializing || errorMessage) && "opacity-20"
            )}
          />

          {/* Optional Document Alignment Guides (Visual Overlay Only — never captured) */}
          {showGuides && !errorMessage && !isInitializing && (
            <div className="pointer-events-none absolute inset-6 sm:inset-8 border-2 border-dashed border-emerald-400/50 rounded-xl">
              <div className="absolute -top-0.5 -left-0.5 w-6 h-6 border-t-4 border-l-4 border-emerald-400 rounded-tl-md" />
              <div className="absolute -top-0.5 -right-0.5 w-6 h-6 border-t-4 border-r-4 border-emerald-400 rounded-tr-md" />
              <div className="absolute -bottom-0.5 -left-0.5 w-6 h-6 border-b-4 border-l-4 border-emerald-400 rounded-bl-md" />
              <div className="absolute -bottom-0.5 -right-0.5 w-6 h-6 border-b-4 border-r-4 border-emerald-400 rounded-br-md" />
            </div>
          )}

          {/* Initializing Overlay */}
          {isInitializing && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 text-white bg-slate-950/70">
              <RefreshCw className="w-7 h-7 animate-spin text-emerald-400" />
              <p className="text-sm font-medium">Starting camera...</p>
            </div>
          )}

          {/* Error Overlay */}
          {errorMessage && (
            <div className="absolute inset-0 flex items-center justify-center p-6 bg-slate-950/85">
              <div className="max-w-md w-full bg-white dark:bg-surface-900 rounded-2xl border border-red-200 dark:border-red-900/60 p-5 text-center space-y-4 shadow-xl">
                <div className="w-11 h-11 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-surface-900 dark:text-surface-100">
                    Camera Unavailable
                  </h4>
                  <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
                    {errorMessage}
                  </p>
                  {process.env.NODE_ENV === "development" && devDiagnostics && (
                    <p className="text-[11px] font-mono text-surface-500 dark:text-surface-400 bg-surface-100 dark:bg-surface-800 rounded-lg p-2 text-left break-words">
                      {devDiagnostics.errorName}: {devDiagnostics.errorMessage} | secure=
                      {String(devDiagnostics.isSecureContext)} | perm=
                      {devDiagnostics.permissionState} | policy=
                      {devDiagnostics.permissionsPolicyAllowed} | cameras=
                      {devDiagnostics.videoInputCount}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => startCamera(selectedDeviceId || undefined)}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white"
                  >
                    <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                    Retry
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      handleCloseModal();
                      onFallbackSelectFiles();
                    }}
                  >
                    <FolderOpen className="w-3.5 h-3.5 mr-1.5" />
                    Select Image Files
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Captured Thumbnails Strip */}
        {capturedPages.length > 0 && (
          <div className="px-4 py-2.5 border-t border-surface-200 dark:border-surface-800 bg-surface-50 dark:bg-surface-950/50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-surface-700 dark:text-surface-300">
                Captured in this session ({capturedPages.length})
              </span>
              {retakeTargetId && (
                <button
                  type="button"
                  onClick={() => setRetakeTargetId(null)}
                  className="text-xs text-amber-600 dark:text-amber-400 hover:underline"
                >
                  Cancel retake
                </button>
              )}
            </div>
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {capturedPages.map((p, idx) => {
                const isRetakingThis = retakeTargetId === p.id;
                return (
                  <div
                    key={p.id}
                    className={cn(
                      "relative shrink-0 w-16 h-20 rounded-xl overflow-hidden border-2 bg-white dark:bg-surface-900 group",
                      isRetakingThis
                        ? "border-amber-500 ring-2 ring-amber-500/30"
                        : "border-surface-200 dark:border-surface-700"
                    )}
                  >
                    <img
                      src={p.thumbnailUrl}
                      alt={p.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-1 left-1 px-1 rounded text-[10px] font-bold bg-black/70 text-white">
                      #{idx + 1}
                    </span>
                    <div className="absolute top-1 right-1 flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => setRetakeTargetId(p.id)}
                        title="Retake this capture"
                        aria-label="Retake this capture"
                        className="p-1 rounded bg-black/70 hover:bg-emerald-600 text-white transition-colors"
                      >
                        <RotateCcw className="w-2.5 h-2.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (retakeTargetId === p.id) setRetakeTargetId(null);
                          onRemovePage(p.id);
                        }}
                        title="Remove this capture"
                        aria-label="Remove this capture"
                        className="p-1 rounded bg-black/70 hover:bg-red-600 text-white transition-colors"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-t border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900">
          <div className="flex items-center gap-2">
            {showNativePickerFallback && onFallbackNativePicker && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  handleCloseModal();
                  onFallbackNativePicker();
                }}
              >
                Use Device Picker
              </Button>
            )}
            {isBatchFull && (
              <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                Maximum {maxBatchSize} pages reached
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={handleCapturePhoto}
              disabled={!canCapture}
              className="bg-emerald-600 hover:bg-emerald-500 text-white min-h-[42px] px-5 shadow-sm"
            >
              <Camera className="w-4 h-4 mr-2" />
              {isCapturing
                ? "Capturing..."
                : retakeTargetId
                ? "Capture Retake"
                : "Capture Photo"}
            </Button>

            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={handleCloseModal}
              className="bg-indigo-600 hover:bg-indigo-500 text-white min-h-[42px] px-4 shadow-sm"
            >
              <CheckCircle2 className="w-4 h-4 mr-1.5" />
              Done & Continue
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
