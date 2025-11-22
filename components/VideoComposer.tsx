/* eslint-disable @typescript-eslint/no-non-null-assertion */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Line = {
  text: string;
  start: number;
  duration: number;
};

const LINES: Line[] = [
  {
    text: "Tarik napas dalam-dalam dan rasakan kedamaian hutan.",
    start: 0,
    duration: 4.2
  },
  {
    text: "Setiap langkah kecil membawa kamu lebih dekat pada impian.",
    start: 4.5,
    duration: 4.2
  },
  {
    text: "Dengarkan sungai yang mengalir, ia menghapus segala ragu.",
    start: 8.9,
    duration: 4.2
  },
  {
    text: "Pepohonan yang kokoh mengingatkanmu akan kekuatan batinmu.",
    start: 13.3,
    duration: 4.2
  },
  {
    text: "Cahaya matahari menembus rimbun, memeluk harapanmu.",
    start: 17.7,
    duration: 4.2
  },
  {
    text: "Kamu layak bertumbuh, bersinar, dan memberi arti.",
    start: 22.1,
    duration: 4.2
  }
];

const DURATION_SECONDS =
  LINES.reduce((sum, line) => Math.max(sum, line.start + line.duration + 1.5), 0) +
  1.5;

const CANVAS_WIDTH = 1280;
const CANVAS_HEIGHT = 720;

export function VideoComposer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const animationFrameRef = useRef<number>();
  const timelineRef = useRef<{
    startTime: number;
    endTime: number;
    stopRequested: boolean;
  } | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const clearDownloadUrl = useCallback(() => {
    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(null);
    }
  }, [downloadUrl]);

  const drawScene = useCallback(
    (ctx: CanvasRenderingContext2D, timeMs: number) => {
      const time = timeMs / 1000;
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      sky.addColorStop(0, "#0b1d16");
      sky.addColorStop(0.35, "#123524");
      sky.addColorStop(0.75, "#1d5337");
      sky.addColorStop(1, "#1a3a2a");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Soft sun glow
      const sunX = CANVAS_WIDTH * 0.75;
      const sunY = CANVAS_HEIGHT * 0.25;
      const sunGradient = ctx.createRadialGradient(
        sunX,
        sunY,
        10,
        sunX,
        sunY,
        260
      );
      sunGradient.addColorStop(0, "rgba(255, 230, 170, 0.5)");
      sunGradient.addColorStop(0.4, "rgba(255, 200, 120, 0.3)");
      sunGradient.addColorStop(1, "rgba(255, 180, 90, 0)");
      ctx.fillStyle = sunGradient;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Distant mountains
      const mountainColor = "#10281d";
      ctx.fillStyle = mountainColor;
      ctx.beginPath();
      const mountainHeight = CANVAS_HEIGHT * 0.35;
      for (let x = 0; x <= CANVAS_WIDTH; x += 10) {
        const noise =
          Math.sin(x * 0.004 + time * 0.3) * 18 +
          Math.sin(x * 0.0025 - time * 0.2) * 12;
        const y = mountainHeight + noise;
        if (x === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT * 0.65);
      ctx.lineTo(0, CANVAS_HEIGHT * 0.65);
      ctx.closePath();
      ctx.fill();

      // Forest canopy layers
      const drawTreeRow = (
        baseY: number,
        scale: number,
        color: string,
        density: number
      ) => {
        ctx.fillStyle = color;
        for (let i = 0; i < density; i++) {
          const offset = i / density;
          const x = offset * CANVAS_WIDTH;
          const sway = Math.sin(time * 0.6 + offset * 6) * 8 * scale;
          const treeWidth = 40 * scale;
          const treeHeight = 140 * scale;
          ctx.beginPath();
          ctx.moveTo(x - treeWidth / 2 + sway, baseY);
          ctx.lineTo(x + sway, baseY - treeHeight);
          ctx.lineTo(x + treeWidth / 2 + sway, baseY);
          ctx.closePath();
          ctx.fill();
        }
      };

      drawTreeRow(CANVAS_HEIGHT * 0.75, 1.2, "#0f2a1d", 14);
      drawTreeRow(CANVAS_HEIGHT * 0.8, 1, "#103222", 16);
      drawTreeRow(CANVAS_HEIGHT * 0.86, 0.85, "#12402a", 20);

      // Ground
      const groundGradient = ctx.createLinearGradient(
        0,
        CANVAS_HEIGHT * 0.75,
        0,
        CANVAS_HEIGHT
      );
      groundGradient.addColorStop(0, "#112e23");
      groundGradient.addColorStop(1, "#0d1f17");
      ctx.fillStyle = groundGradient;
      ctx.fillRect(0, CANVAS_HEIGHT * 0.75, CANVAS_WIDTH, CANVAS_HEIGHT * 0.25);

      // River path
      const riverGradient = ctx.createLinearGradient(
        0,
        CANVAS_HEIGHT * 0.7,
        0,
        CANVAS_HEIGHT
      );
      riverGradient.addColorStop(0, "rgba(55, 160, 180, 0.9)");
      riverGradient.addColorStop(1, "rgba(20, 90, 110, 0.95)");

      ctx.fillStyle = riverGradient;
      ctx.beginPath();
      ctx.moveTo(0, CANVAS_HEIGHT * 0.78);
      for (let x = 0; x <= CANVAS_WIDTH; x += 20) {
        const offset = x / CANVAS_WIDTH;
        const amplitude = 30 + Math.sin(time * 0.5) * 15;
        const y =
          CANVAS_HEIGHT * 0.78 +
          Math.sin(offset * 3 + time * 0.3) * amplitude * (1 - offset);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.lineTo(0, CANVAS_HEIGHT);
      ctx.closePath();
      ctx.fill();

      // River highlights
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= CANVAS_WIDTH; x += 10) {
        const offset = x / CANVAS_WIDTH;
        const y =
          CANVAS_HEIGHT * 0.8 +
          Math.sin(offset * 4 + time * 0.8) * 14 * (1 - offset);
        if (x === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Floating particles (forest dust)
      ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
      for (let i = 0; i < 60; i++) {
        const seed = i * 37.21;
        const px =
          ((Math.sin(seed + time * 0.1) + 1) / 2) * CANVAS_WIDTH +
          Math.sin(seed * 0.35 + time * 0.7) * 60;
        let py =
          ((Math.cos(seed * 0.8 + time * 0.15) + 1) / 2) * CANVAS_HEIGHT * 0.75;
        py += Math.sin(time * 0.4 + seed) * 12;
        const size = (Math.sin(seed * 0.9 + time) + 1.2) * 2.3;
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Mist near ground
      ctx.globalAlpha = 0.25;
      const mistGradient = ctx.createLinearGradient(
        0,
        CANVAS_HEIGHT * 0.7,
        0,
        CANVAS_HEIGHT
      );
      mistGradient.addColorStop(0, "rgba(180, 220, 200, 0.3)");
      mistGradient.addColorStop(1, "rgba(10, 30, 20, 0)");
      ctx.fillStyle = mistGradient;
      ctx.fillRect(0, CANVAS_HEIGHT * 0.65, CANVAS_WIDTH, CANVAS_HEIGHT * 0.35);
      ctx.globalAlpha = 1;

      // Motivational lines when recording
      const timeline = timelineRef.current;
      if (timeline) {
        const elapsed = (timeMs - timeline.startTime) / 1000;
        const fade = 0.9;
        LINES.forEach((line) => {
          const local = elapsed - line.start;
          if (local >= -fade && local <= line.duration + fade) {
            const easing = Math.max(
              0,
              Math.min(
                1,
                local < 0
                  ? 1 + local / fade
                  : local > line.duration
                  ? 1 - (local - line.duration) / fade
                  : 1
              )
            );
            const alpha = Math.pow(easing, 1.5);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
            ctx.font = "700 48px var(--font-primary, 'Poppins')";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            const textY = CANVAS_HEIGHT * 0.68;
            const maxWidth = CANVAS_WIDTH * 0.78;
            const wrapped = wrapText(ctx, line.text, maxWidth);
            wrapped.forEach((segment, idx) => {
              ctx.fillText(
                segment,
                CANVAS_WIDTH / 2,
                textY + idx * 56 - ((wrapped.length - 1) * 56) / 2
              );
            });
            ctx.restore();
          }
        });

        const total = (timeline.endTime - timeline.startTime) / 1000;
        const pct = Math.max(0, Math.min(1, elapsed / total));
        if (!timeline.stopRequested) {
          setProgress(pct);
        }
        if (elapsed >= total && !timeline.stopRequested) {
          timeline.stopRequested = true;
          recorderRef.current?.stop();
        }
      } else {
        // Preview text cycling
        const previewIndex = Math.floor((time / 4) % LINES.length);
        const previewLine = LINES[previewIndex]!;
        const previewAlpha =
          (Math.sin((time % 4) * Math.PI * 0.5) + 1) * 0.4 + 0.2;
        ctx.save();
        ctx.globalAlpha = previewAlpha;
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.font = "600 42px var(--font-primary, 'Poppins')";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const textY = CANVAS_HEIGHT * 0.68;
        const previewWrapped = wrapText(ctx, previewLine.text, CANVAS_WIDTH * 0.72);
        previewWrapped.forEach((segment, idx) => {
          ctx.fillText(
            segment,
            CANVAS_WIDTH / 2,
            textY + idx * 52 - ((previewWrapped.length - 1) * 52) / 2
          );
        });
        ctx.restore();
      }
    },
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let running = true;
    const loop = (time: number) => {
      if (!running) return;
      drawScene(ctx, time);
      animationFrameRef.current = requestAnimationFrame(loop);
    };
    animationFrameRef.current = requestAnimationFrame(loop);

    return () => {
      running = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [drawScene]);

  useEffect(() => {
    return () => {
      clearDownloadUrl();
      recorderRef.current?.stream?.getTracks().forEach((track) => track.stop());
    };
  }, [clearDownloadUrl]);

  const startRecording = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const stream = canvas.captureStream(60);
    const recorder = new MediaRecorder(stream, {
      mimeType: "video/webm;codecs=vp9"
    });

    chunksRef.current = [];
    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: "video/webm" });
      clearDownloadUrl();
      const url = URL.createObjectURL(blob);
      setDownloadUrl(url);
      setIsRecording(false);
      setIsGenerating(false);
      setProgress(1);
      timelineRef.current = null;
    };

    setIsRecording(true);
    setIsGenerating(true);
    setProgress(0);
    recorderRef.current = recorder;
    recorder.start();
    const startTime = performance.now();
    timelineRef.current = {
      startTime,
      endTime: startTime + DURATION_SECONDS * 1000,
      stopRequested: false
    };
  }, [clearDownloadUrl]);

  const stopRecording = useCallback(() => {
    if (recorderRef.current && isRecording) {
      timelineRef.current = null;
      recorderRef.current.stop();
    }
  }, [isRecording]);

  return (
    <section className="flex min-h-screen flex-col items-center justify-center bg-[#05140f] px-6 py-12 text-white">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 rounded-3xl border border-forest-800/60 bg-forest-900/40 p-8 shadow-2xl shadow-forest-900/40 backdrop-blur">
        <header className="flex flex-col gap-2 text-center">
          <h1 className="text-3xl font-bold text-emerald-200 md:text-4xl">
            Video Motivasi Harmoni Alam
          </h1>
          <p className="text-sm text-emerald-100/80 md:text-base">
            Rekam video kata-kata motivasi dengan latar hutan dan sungai yang
            menenangkan. Tekan tombol di bawah untuk memulai.
          </p>
        </header>
        <div className="relative overflow-hidden rounded-2xl border border-forest-700/50 shadow-lg shadow-forest-950/50">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="h-auto w-full"
            aria-label="Kanvas perekaman video motivasi"
          />
          {isRecording && (
            <div className="absolute inset-0 flex items-start justify-end">
              <div className="m-4 flex items-center gap-2 rounded-full bg-red-900/70 px-4 py-2 text-sm font-semibold text-red-100 shadow-lg">
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-400" />
                Merekam...
              </div>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-1 flex-col gap-2">
            <div className="h-3 w-full overflow-hidden rounded-full bg-forest-800/80">
              <div
                className="h-full rounded-full bg-emerald-400 transition-[width]"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
            <p className="text-xs text-emerald-100/70">
              {isGenerating
                ? "Sedang menyiapkan hasil rekaman..."
                : isRecording
                ? "Perekaman berlangsung, tetap tenang dan nikmati suasana."
                : downloadUrl
                ? "Video selesai! Unduh dan bagikan pesan motivasimu."
                : "Siap untuk mencipta video motivasi penuh kedamaian alam."}
            </p>
          </div>
          <div className="flex flex-shrink-0 gap-3">
            <button
              type="button"
              onClick={startRecording}
              disabled={isRecording}
              className="rounded-full bg-emerald-400 px-5 py-2 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300 focus:outline-none focus:ring-4 focus:ring-emerald-500/40 disabled:cursor-not-allowed disabled:bg-emerald-700/50 disabled:text-emerald-200/70"
            >
              {isRecording ? "Sedang Merekam" : "Mulai Rekam Video"}
            </button>
            <button
              type="button"
              onClick={stopRecording}
              disabled={!isRecording}
              className="rounded-full bg-forest-700 px-5 py-2 text-sm font-semibold text-emerald-100 transition hover:bg-forest-600 focus:outline-none focus:ring-4 focus:ring-emerald-500/30 disabled:cursor-not-allowed disabled:bg-forest-900/60 disabled:text-emerald-100/40"
            >
              Akhiri
            </button>
            {downloadUrl && (
              <a
                href={downloadUrl}
                download="video-motivasi-harmoni-alam.webm"
                className="rounded-full bg-emerald-200 px-5 py-2 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-100 focus:outline-none focus:ring-4 focus:ring-emerald-500/30"
              >
                Unduh Video
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";

  words.forEach((word) => {
    const tester = current ? `${current} ${word}` : word;
    if (ctx.measureText(tester).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = tester;
    }
  });

  if (current) {
    lines.push(current);
  }

  return lines;
}
