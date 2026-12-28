"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AiPlayback } from "@/lib/types";

/*
 * Reproductor de los videos del Estudio IA. La voz manda el tiempo; la música va
 * de fondo, bajita; cada escena muestra su animación en loop y abajo los subtítulos.
 * Sin voz real (modo simulación) usa un reloj propio y la voz del navegador.
 */

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function ScenePlayer({ playback, title }: { playback: AiPlayback; title: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const voiceRef = useRef<HTMLAudioElement>(null);
  const musicRef = useRef<HTMLAudioElement>(null);
  const clock = useRef({ startedAt: 0, offset: 0 });
  const spoken = useRef(-1);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [captions, setCaptions] = useState(true);
  const [started, setStarted] = useState(false);

  const duration = Math.max(playback.duration, playback.scenes.at(-1)?.end ?? 0, 1);
  const sceneIndex = Math.max(0, playback.scenes.findIndex((s) => time >= s.start && time < s.end));
  const scene = playback.scenes[sceneIndex];
  const cue = playback.subtitles.find((c) => time >= c.start && time <= c.end + 0.15);
  const simulated = !playback.voiceUrl;

  const now = useCallback(() => {
    if (voiceRef.current && playback.voiceUrl) return voiceRef.current.currentTime;
    const c = clock.current;
    return c.offset + (c.startedAt ? (performance.now() - c.startedAt) / 1000 : 0);
  }, [playback.voiceUrl]);

  // Bucle de actualización mientras reproduce.
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = () => {
      const t = now();
      setTime(t);
      if (t >= duration) {
        pause();
        setTime(duration);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, now, duration]);

  // Voz de prueba del navegador, una escena por vez.
  useEffect(() => {
    if (!simulated || !playing || !scene || spoken.current === sceneIndex || typeof speechSynthesis === "undefined") return;
    spoken.current = sceneIndex;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(scene.text);
    u.lang = "es-AR";
    u.rate = 1.02;
    const es = speechSynthesis.getVoices().find((v) => v.lang.startsWith("es"));
    if (es) u.voice = es;
    speechSynthesis.speak(u);
  }, [simulated, playing, scene, sceneIndex]);

  // Volumen de la música.
  useEffect(() => {
    if (musicRef.current) musicRef.current.volume = Math.min(1, Math.max(0, playback.musicVolume));
  }, [playback.musicVolume]);

  function play() {
    setStarted(true);
    if (time >= duration) seek(0);
    if (playback.voiceUrl) void voiceRef.current?.play();
    else clock.current.startedAt = performance.now();
    if (musicRef.current) {
      musicRef.current.currentTime = Math.min(now(), (musicRef.current.duration || 1e9) - 0.1);
      void musicRef.current.play();
    }
    setPlaying(true);
  }

  function pause() {
    if (playback.voiceUrl) voiceRef.current?.pause();
    else {
      clock.current.offset = now();
      clock.current.startedAt = 0;
    }
    musicRef.current?.pause();
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    spoken.current = -1;
    setPlaying(false);
  }

  function seek(t: number) {
    if (playback.voiceUrl && voiceRef.current) voiceRef.current.currentTime = t;
    clock.current = { offset: t, startedAt: playing && !playback.voiceUrl ? performance.now() : 0 };
    if (musicRef.current) musicRef.current.currentTime = t;
    spoken.current = -1;
    setTime(t);
  }

  useEffect(() => () => void (typeof speechSynthesis !== "undefined" && speechSynthesis.cancel()), []);

  return (
    <div ref={boxRef} className="group relative overflow-hidden rounded-3xl bg-[#e9f4f1] shadow-suave">
      <div className="relative aspect-video w-full">
        {scene?.clipUrl ? (
          <video key={scene.clipUrl} src={scene.clipUrl} autoPlay={playing} loop muted playsInline className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/img/profe-hero.jpg" alt="" className={`absolute inset-0 m-auto h-full object-contain ${playing ? "animate-[bob_2.4s_ease-in-out_infinite]" : ""}`} />
        )}

        {captions && cue && started && (
          <p className="absolute inset-x-4 bottom-16 mx-auto w-fit max-w-[90%] rounded-xl bg-black/70 px-4 py-2 text-center text-base font-bold leading-snug text-white sm:bottom-20 sm:text-xl">
            {cue.text}
          </p>
        )}

        {!started && (
          <button
            type="button"
            onClick={play}
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-brand/35 text-white"
            aria-label={`Reproducir ${title}`}
          >
            <span className="flex size-20 items-center justify-center rounded-full bg-white text-4xl text-brand shadow-lg">▶</span>
            <span className="rounded-full bg-black/40 px-4 py-1 font-bold">{fmt(duration)}</span>
          </button>
        )}
      </div>

      {/* Controles */}
      <div className="flex items-center gap-3 bg-tinta px-4 py-3 text-white">
        <button type="button" onClick={playing ? pause : play} className="w-10 text-xl font-bold" aria-label={playing ? "Pausar" : "Reproducir"}>
          {playing ? "❚❚" : "▶"}
        </button>
        <input
          type="range"
          min={0}
          max={duration}
          step={0.1}
          value={Math.min(time, duration)}
          onChange={(e) => seek(Number(e.target.value))}
          className="flex-1 accent-manteca"
          aria-label="Posición"
        />
        <span className="w-24 text-right text-sm tabular-nums">
          {fmt(time)} / {fmt(duration)}
        </span>
        <button
          type="button"
          onClick={() => setCaptions((c) => !c)}
          aria-pressed={captions}
          className={`rounded-md px-2 py-0.5 text-xs font-extrabold ${captions ? "bg-white text-tinta" : "border border-white/60"}`}
        >
          CC
        </button>
        <button type="button" onClick={() => boxRef.current?.requestFullscreen?.()} className="text-lg" aria-label="Pantalla completa">
          ⛶
        </button>
      </div>

      {playback.voiceUrl && <audio ref={voiceRef} src={playback.voiceUrl} preload="auto" onEnded={pause} />}
      {playback.musicUrl && <audio ref={musicRef} src={playback.musicUrl} preload="auto" loop />}
    </div>
  );
}
