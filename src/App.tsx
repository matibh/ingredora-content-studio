import { useCallback, useEffect, useRef, useState } from "react";
import LibraryExplorer from "./LibraryExplorer";
import PublishingScreen from "./PublishingScreen";
import { renderPackageToWebM, type RenderProgress } from "./engine/renderer";
import { renderSitcomPackageToWebM } from "./series2d/renderer";
import type { SitcomProductionPackage } from "./series2d/types";
import { convertWebMToMp4 } from "./engine/mp4Converter";
import { getRenderedVideo, saveRenderedVideo } from "./engine/storage";
import type { ProductionPackage } from "./engine/types";

type Production = {
  id: string;
  title: string;
  description?: string;
  status: "ready" | "rendering" | "planned";
  videoUrl?: string;
  packageUrl?: string;
  posterUrl?: string;
  durationSeconds?: number;
  aspectRatio?: "9:16" | "1:1" | "16:9";
  language?: string;
  platforms?: string[];
  version?: string;
  createdAt?: string;
  caption?: string;
  collection?: "advertising" | "series";
  renderEngine?: "three" | "pixi2d";
  seriesTitle?: string;
  seasonNumber?: number;
  episodeNumber?: number;
  episodeLabel?: string;
  finalFileName?: string;
};

type Manifest = {
  schemaVersion: 1;
  updatedAt: string | null;
  productions: Production[];
};

const SERIES_VOICE_AUDITIONS = [
  { id: "martina", name: "Martina", voice: "Elena · Argentina", direction: "Precisa y serena" },
  { id: "bruno", name: "Bruno", voice: "Tomás · Argentina", direction: "Enérgico y competitivo" },
  { id: "tomas", name: "Tomás", voice: "Mateo · Uruguay", direction: "Curioso e improvisado" },
  { id: "valentina", name: "Valentina", voice: "Valentina · Uruguay", direction: "Irónica y segura" },
  { id: "ernesto", name: "Ernesto", voice: "Lorenzo · Chile", direction: "Cálido y pausado" },
] as const;

const MANIFEST_URL = `${import.meta.env.BASE_URL}studio/productions.json`;
const EMPTY_MANIFEST: Manifest = { schemaVersion: 1, updatedAt: null, productions: [] };

const SOCIAL_DESTINATIONS = [
  { id: "youtube", label: "YouTube", detail: "YouTube Studio", url: "https://studio.youtube.com/" },
  { id: "instagram", label: "Instagram", detail: "Instagram web", url: "https://www.instagram.com/" },
  { id: "facebook", label: "Facebook", detail: "Meta Business Suite", url: "https://business.facebook.com/latest/home" },
  { id: "tiktok", label: "TikTok", detail: "Subir video", url: "https://www.tiktok.com/upload" },
  { id: "x", label: "X", detail: "Crear publicación", url: "https://x.com/compose/post" },
] as const;

const APPROVE_UPLOAD_URL = "https://xblqghhhchffuqkmzgta.supabase.co/functions/v1/approve-content-upload";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable__TDF6zsAZEvsWgSkAntJgw_qxYYuUop";

function formatDuration(seconds?: number) {
  if (!seconds || !Number.isFinite(seconds)) return "Duración pendiente";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return mins ? `${mins}:${String(secs).padStart(2, "0")}` : `${secs} s`;
}

function getEpisodeFileIdentity(seasonNumber: number, episodeNumber: number) {
  const suffix = String(episodeNumber).padStart(2, "0");
  const basename = seasonNumber === 1
    ? "entre-partidas-capitulo-" + suffix
    : "entre-partidas-t" + seasonNumber + "-capitulo-" + suffix;
  const productionId = seasonNumber === 1
    ? "ingredora-entre-partidas-capitulo-" + suffix
    : "ingredora-entre-partidas-t" + seasonNumber + "-capitulo-" + suffix;
  return { basename, productionId };
}

function formatDate(value?: string) {
  if (!value) return "Producción de Ingredora";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Producción de Ingredora";
  return new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

function App() {
  const [manifest, setManifest] = useState<Manifest>(EMPTY_MANIFEST);
  const [loading, setLoading] = useState(true);
  const [collectionFilter, setCollectionFilter] = useState<"all" | "advertising" | "series">("all");
  const [voiceAuditionsReady, setVoiceAuditionsReady] = useState(false);
  const [connection, setConnection] = useState<"connected" | "error">("connected");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [localVideos, setLocalVideos] = useState<Record<string, string>>({});
  const [renderProgress, setRenderProgress] = useState<Record<string, RenderProgress>>({});
  const [renderErrors, setRenderErrors] = useState<Record<string, string>>({});
  const [renderStages, setRenderStages] = useState<Record<string, string>>({});
  const [retryToken, setRetryToken] = useState(0);
  const [forceRenderIds, setForceRenderIds] = useState<string[]>([]);
  const [mp4Busy, setMp4Busy] = useState(false);
  const [mp4Progress, setMp4Progress] = useState(0);
  const [mp4Error, setMp4Error] = useState<string | null>(null);
  const [approvalBusy, setApprovalBusy] = useState(false);
  const [approvalKey, setApprovalKey] = useState("");
  const [mp4Stage, setMp4Stage] = useState("");
  const [approvalMessage, setApprovalMessage] = useState<string | null>(null);
  const [finalEpisodeNumber, setFinalEpisodeNumber] = useState("1");\n  const [finalSeasonNumber, setFinalSeasonNumber] = useState("1");
  const [finalFile, setFinalFile] = useState<File | null>(null);
  const [finalUploadBusy, setFinalUploadBusy] = useState(false);
  const [finalUploadMessage, setFinalUploadMessage] = useState<string | null>(null);
  const [finalUploadError, setFinalUploadError] = useState<string | null>(null);
  const [socialCaption, setSocialCaption] = useState("");
  const [socialMessage, setSocialMessage] = useState<string | null>(null);
  const finalFileInput = useRef<HTMLInputElement | null>(null);
  const renderingIds = useRef(new Set<string>());

  const loadProductions = useCallback(async () => {
    try {
      const response = await fetch(`${MANIFEST_URL}?v=${Date.now()}`, { cache: "no-store" });
      if (!response.ok) throw new Error(`Manifest HTTP ${response.status}`);
      const data = await response.json() as Manifest;
      if (data.schemaVersion !== 1 || !Array.isArray(data.productions)) throw new Error("Manifest format not supported");
      setManifest(data);
      setConnection("connected");
      setActiveId((current) => {
        if (current && data.productions.some((item) => item.id === current && item.status === "ready" && item.videoUrl)) return current;
        return data.productions.find((item) => item.status === "ready" && item.videoUrl)?.id ?? null;
      });
    } catch {
      setConnection("error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const castUrl = import.meta.env.BASE_URL + "studio/audio/entre-partidas/prepilot-v1/voice-cast.json";
    void fetch(castUrl, { cache: "no-store" })
      .then((response) => {
        if (response.ok && !cancelled) setVoiceAuditionsReady(true);
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    void loadProductions();
    const timer = window.setInterval(() => void loadProductions(), 60_000);
    const onFocus = () => void loadProductions();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [loadProductions]);

  useEffect(() => {
    const scopedProductions = manifest.productions.filter((item) =>
      collectionFilter === "all" || (item.collection || "advertising") === collectionFilter
    );
    const forcedId = forceRenderIds[0];
    const candidate = forcedId
      ? scopedProductions.find((item) => item.id === forcedId && item.status !== "planned" && item.packageUrl && !renderingIds.current.has(item.id))
      : scopedProductions.find((item) =>
          item.status !== "planned" && item.packageUrl && !item.videoUrl && !localVideos[item.id] && !renderingIds.current.has(item.id)
        );
    if (!candidate) return;
    const isForcedRender = forceRenderIds.includes(candidate.id);
    if (isForcedRender) setForceRenderIds((current) => current.filter((id) => id !== candidate.id));
    renderingIds.current.add(candidate.id);
    setRenderStages((current) => ({ ...current, [candidate.id]: "Preparando el video y el audio…" }));

    const produce = async () => {
      try {
        const stored = isForcedRender ? null : await getRenderedVideo(candidate.id);
        if (stored) {
          setLocalVideos((current) => ({ ...current, [candidate.id]: URL.createObjectURL(stored) }));
          return;
        }
        setRenderErrors((current) => { const next = { ...current }; delete next[candidate.id]; return next; });
        setRenderStages((current) => ({ ...current, [candidate.id]: "Cargando materiales de la producción…" }));
        const packageResponse = await fetch(import.meta.env.BASE_URL + candidate.packageUrl + "?v=" + encodeURIComponent(candidate.version ?? "1") + "-" + Date.now(), { cache: "no-store" });
        if (!packageResponse.ok) throw new Error("No se pudo cargar el paquete (" + packageResponse.status + ").");
        const productionPackage = await packageResponse.json() as ProductionPackage;
        setRenderStages((current) => ({ ...current, [candidate.id]: "Renderizando cada fotograma. Puede tardar unos minutos…" }));
        const onFrameProgress = (progress: RenderProgress) => {
          setRenderProgress((current) => ({ ...current, [candidate.id]: progress }));
        };
        const blob = candidate.renderEngine === "pixi2d"
          ? await renderSitcomPackageToWebM(productionPackage as unknown as SitcomProductionPackage, onFrameProgress)
          : await renderPackageToWebM(productionPackage, onFrameProgress);
        if (!blob.size) throw new Error("El render terminó sin generar un archivo de video.");
        setRenderStages((current) => ({ ...current, [candidate.id]: "Guardando el video para reproducirlo…" }));
        await saveRenderedVideo(candidate.id, blob);
        setLocalVideos((current) => ({ ...current, [candidate.id]: URL.createObjectURL(blob) }));
        setRenderProgress((current) => ({ ...current, [candidate.id]: { ...current[candidate.id], percent: 100 } }));
      } catch (error) {
        setRenderErrors((current) => ({
          ...current,
          [candidate.id]: error instanceof Error ? error.message : "No se pudo completar el render."
        }));
      } finally {
        renderingIds.current.delete(candidate.id);
        setRenderStages((current) => ({ ...current, [candidate.id]: "" }));
      }
    };
    void produce();
  }, [manifest.productions, localVideos, retryToken, forceRenderIds, collectionFilter]);

  const visibleProductions = manifest.productions.filter((item) =>
    collectionFilter === "all" || (item.collection || "advertising") === collectionFilter
  );
  const ready = visibleProductions.filter((item) => (item.status === "ready" && item.videoUrl) || !!localVideos[item.id]);
  const active = ready.find((item) => item.id === activeId) ?? ready[0] ?? null;
  const activeVideoUrl = active ? (localVideos[active.id] || active.videoUrl) : undefined;
  const activeIsRendering = !!active && renderingIds.current.has(active.id);

  useEffect(() => {
    setSocialCaption(active?.caption ?? "");
    setSocialMessage(null);
  }, [active?.id, active?.caption]);
  const regenerateProduction = (item: Production) => {
    if (!item.packageUrl || renderingIds.current.has(item.id)) return;
    const oldLocalUrl = localVideos[item.id];
    if (oldLocalUrl) URL.revokeObjectURL(oldLocalUrl);
    setLocalVideos((current) => { const next = { ...current }; delete next[item.id]; return next; });
    setRenderErrors((current) => { const next = { ...current }; delete next[item.id]; return next; });
    setRenderProgress((current) => { const next = { ...current }; delete next[item.id]; return next; });
    setActiveId(item.id);
    setForceRenderIds((current) => [...current.filter((id) => id !== item.id), item.id]);
  };

  const convertAndUpload = async () => {
    if (!active || mp4Busy || approvalBusy) return;
    if (!approvalKey.trim()) { setApprovalMessage("Ingresá la contraseña de aprobación."); return; }
    setMp4Busy(true); setApprovalBusy(true); setMp4Progress(0); setMp4Error(null); setApprovalMessage(null);
    try {
      setMp4Stage("PREPARANDO SUBIDA");
      setMp4Stage("RECUPERANDO VIDEO");
      let sourceBlob = await getRenderedVideo(active.id);
      if (!sourceBlob && activeVideoUrl) {
        const response = await fetch(activeVideoUrl);
        if (!response.ok) throw new Error("No pudimos recuperar el video original.");
        sourceBlob = await response.blob();
      }
      if (!sourceBlob) throw new Error("El video original todavía no está disponible en este dispositivo.");
      setMp4Stage("CONVIRTIENDO A MP4");
      const mp4 = await convertWebMToMp4(sourceBlob, setMp4Progress);
      if (!mp4.size) throw new Error("La conversión no generó un MP4 válido.");
      const basename = active.collection === "series" && active.episodeNumber
        ? getEpisodeFileIdentity(active.seasonNumber ?? 1, active.episodeNumber).basename
        : active.id === "ingredora-nutella-supermarket-spot-009"
          ? "001-nutella"
          : active.id.replace(/[^a-z0-9-]+/gi, "-").toLowerCase();
      const form = new FormData();
      form.append("video", new File([mp4], basename + ".mp4", { type: "video/mp4" }));
      form.append("basename", basename);
      form.append("txtName", basename + ".txt");
      form.append("productionId", active.id);
      form.append("collection", active.collection || "advertising");
      if (active.collection === "series" && active.episodeNumber) {
        form.append("episodeNumber", String(active.episodeNumber));
        form.append("seasonNumber", String(active.seasonNumber ?? 1));
        form.append("seriesTitle", active.seriesTitle || "Entre Partidas");
      }
      setMp4Stage("SUBIENDO A LA BIBLIOTECA");
      const response = await fetch(APPROVE_UPLOAD_URL, {
        method: "POST",
        headers: { apikey: SUPABASE_PUBLISHABLE_KEY, "x-studio-approval-key": approvalKey },
        body: form,
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "No se pudo subir la producción.");
      if (result.libraryUpdated === false) throw new Error("El MP4 se guardó, pero la biblioteca no se pudo actualizar: " + (result.warning || "reintentá la integración."));
      setApprovalMessage("✓ MP4 incorporado a la biblioteca: " + result.videoPath);
      await loadProductions();
      setMp4Stage("COMPLETADO");
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo completar la conversión y subida.";
      setMp4Error(message); setApprovalMessage(message);
    } finally { setMp4Busy(false); setApprovalBusy(false); }
  };

  const uploadEpisodeFinal = async () => {
    if (!finalFile || finalUploadBusy) return;
    if (!approvalKey.trim()) {
      setFinalUploadError("Ingresá la contraseña de aprobación para autorizar la entrega.");
      return;
    }
    const seasonNumber = Number(finalSeasonNumber);
    if (!Number.isInteger(seasonNumber) || seasonNumber < 1 || seasonNumber > 6) {
      setFinalUploadError("Elegí una temporada entre la 1 y la 6.");
      return;
    }
    const episodeNumber = Number(finalEpisodeNumber);
    if (!Number.isInteger(episodeNumber) || episodeNumber < 1 || episodeNumber > 9) {
      setFinalUploadError("Elegí un capítulo entre el 1 y el 9.");
      return;
    }
    if (!finalFile.name.toLowerCase().endsWith(".mp4") || (finalFile.type && finalFile.type !== "video/mp4")) {
      setFinalUploadError("El archivo debe ser un MP4.");
      return;
    }
    if (finalFile.size > 100 * 1024 * 1024) {
      setFinalUploadError("El MP4 supera el máximo actual de 100 MB.");
      return;
    }

    const { basename, productionId } = getEpisodeFileIdentity(seasonNumber, episodeNumber);
    const form = new FormData();
    form.append("video", finalFile, basename + ".mp4");
    form.append("basename", basename);
    form.append("txtName", "");
    form.append("productionId", productionId);
    form.append("collection", "series");
    form.append("seriesTitle", "Entre Partidas");
    form.append("episodeNumber", String(episodeNumber));
    form.append("seasonNumber", String(seasonNumber));
    form.append("aspectRatio", "9:16");

    setFinalUploadBusy(true);
    setFinalUploadError(null);
    setFinalUploadMessage(null);
    try {
      const response = await fetch(APPROVE_UPLOAD_URL, {
        method: "POST",
        headers: { apikey: SUPABASE_PUBLISHABLE_KEY, "x-studio-approval-key": approvalKey },
        body: form,
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "No se pudo subir el MP4.");
      if (!result.libraryUpdated) throw new Error("El MP4 llegó al repositorio, pero no se pudo vincular al capítulo. " + (result.warning || "Volvé a intentar la carga."));
      await loadProductions();
      setCollectionFilter("series");
      setActiveId(productionId);
      setFinalUploadMessage("Temporada " + seasonNumber + ", capítulo " + String(episodeNumber).padStart(2, "0") + " incorporado correctamente. Ya aparece en la biblioteca y está listo para preparar su publicación.");
      setFinalFile(null);
      if (finalFileInput.current) finalFileInput.current.value = "";
      setApprovalKey("");
    } catch (error) {
      setFinalUploadError(error instanceof Error ? error.message : "No se pudo completar la subida.");
    } finally {
      setFinalUploadBusy(false);
    }
  };

  const downloadActiveMp4 = async () => {
    if (!active?.videoUrl) return;
    setSocialMessage("Preparando descarga del MP4…");
    try {
      const response = await fetch(active.videoUrl);
      if (!response.ok) throw new Error("No se pudo recuperar el MP4 desde la biblioteca.");
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = active.finalFileName || (active.id + ".mp4");
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      setSocialMessage("MP4 descargado. Adjuntalo en la plataforma que vayas a publicar.");
    } catch (error) {
      setSocialMessage(error instanceof Error ? error.message : "No se pudo descargar el MP4.");
    }
  };

  const copySocialCaption = async () => {
    const text = socialCaption.trim();
    if (!text) {
      setSocialMessage("Escribí una descripción antes de copiarla.");
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setSocialMessage("Descripción copiada.");
    } catch {
      setSocialMessage("El navegador no permitió copiar el texto. Seleccionalo y copialo manualmente.");
    }
  };

  const inProgress = visibleProductions.filter((item) => item.status !== "planned" && !ready.some((readyItem) => readyItem.id === item.id));

  return (
    <div className="studio-shell">
      <header className="topbar">
        <a className="brand" href="#inicio" aria-label="Ingredora Content Studio, inicio">
          <span className="brand-symbol">i<span>.</span></span>
          <span className="brand-copy"><strong>ingredora</strong><small>CONTENT STUDIO</small></span>
        </a>
        <div className="topbar-right">
          <span className={`connection ${connection}`}><i />{connection === "connected" ? "Biblioteca sincronizada" : "No se pudo actualizar"}</span>
<span className="topbar-tag">STUDIO / 01</span>
        </div>
      </header>

      <main id="inicio">
        <div id="subir-a-redes"><PublishingScreen productions={manifest.productions.filter((item) => item.status === "ready" && !!item.videoUrl)} initialProductionId={activeId ?? undefined} /></div>
        <div className="publishing-library-separator" aria-hidden="true"><span>━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━</span><span>━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━</span><span>━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━</span></div>
        <details className="frontpage-section library-frontpage-section">
          <summary><span>01 · ARCHIVO CENTRAL</span><strong>Biblioteca de contenidos</strong><i>+</i></summary>
          <div className="frontpage-section-content"><LibraryExplorer onPublish={() => document.getElementById("subir-a-redes")?.scrollIntoView({ behavior: "smooth" })} /></div>
        </details>
        <>
        <details className="frontpage-section"><summary><span>02 · PRESENTACIÓN</span><strong>Ingredora Content Studio</strong><i>+</i></summary><div className="frontpage-section-content"><section className="intro">
          <div className="intro-copy">
            <p className="eyebrow">INGREDORA ORIGINALS</p>
            <h1>Ideas que se<br /><em>convierten en video.</em></h1>
            <p className="intro-description">Un solo lugar para reunir los renders, incorporar los MP4 finales por capítulo y preparar su publicación en los canales de Ingredora.</p>
          </div>
          <div className="intro-orbit" aria-hidden="true">
            <div className="orbit-ring ring-a" /><div className="orbit-ring ring-b" />
            <div className="orbit-core"><span>i</span></div><b className="orbit-star star-a">✳</b><b className="orbit-star star-b">✦</b>
          </div>
        </section></div></details>

        <details className="frontpage-section"><summary><span>03 · COLECCIONES</span><strong>Publicidad y series</strong><i>+</i></summary><div className="frontpage-section-content"><section className="collection-switcher" aria-label="Colecciones del estudio">
          <div className="collection-switcher-copy">
            <p className="eyebrow">EL ESTUDIO</p>
            <strong>Dos formas de contar historias.</strong>
            <span>Campañas de marca y series originales, cada una con su propio motor y biblioteca.</span>
          </div>
          <div className="collection-tabs" role="group" aria-label="Filtrar colecciones">
            <button type="button" className={collectionFilter === "all" ? "collection-tab active" : "collection-tab"} aria-pressed={collectionFilter === "all"} onClick={() => setCollectionFilter("all")}>Todo</button>
            <button type="button" className={collectionFilter === "advertising" ? "collection-tab active" : "collection-tab"} aria-pressed={collectionFilter === "advertising"} onClick={() => setCollectionFilter("advertising")}>Publicidad</button>
            <button type="button" className={collectionFilter === "series" ? "collection-tab active" : "collection-tab"} aria-pressed={collectionFilter === "series"} onClick={() => setCollectionFilter("series")}>Series originales</button>
          </div>
        </section></div></details>

        {collectionFilter === "series" && voiceAuditionsReady && (
          <details className="frontpage-section"><summary><span>04 · CASTING</span><strong>Las cinco voces</strong><i>+</i></summary><div className="frontpage-section-content"><section className="voice-cast-section" aria-label="Audiciones del elenco">
            <div className="section-topline">
              <div><p className="eyebrow">CASTING PROVISIONAL</p><h2>Las cinco voces</h2></div>
              <span className="section-index">ESPAÑOL · 5 IDENTIDADES</span>
            </div>
            <p className="voice-cast-intro">Escuchá cada muestra por separado. Son voces sintéticas de prueba en distintas variedades del Cono Sur; el reparto todavía no está aprobado.</p>
            <div className="voice-audition-grid">
              {SERIES_VOICE_AUDITIONS.map((item) => (
                <article className="voice-audition-card" key={item.id}>
                  <div className="voice-audition-heading">
                    <strong>{item.name}</strong>
                    <small>{item.voice}</small>
                  </div>
                  <p>{item.direction}</p>
                  <audio controls preload="none" aria-label={`Escuchar muestra de voz de ${item.name}`}>
                    <source src={import.meta.env.BASE_URL + "studio/audio/entre-partidas/prepilot-v1/audition-" + item.id + ".mp3"} type="audio/mpeg" />
                  </audio>
                </article>
              ))}
            </div>
          </section></div></details>
        )}

        {collectionFilter === "series" && (
          <details className="frontpage-section"><summary><span>05 · SERIES</span><strong>Capítulos y entregas finales</strong><i>+</i></summary><div className="frontpage-section-content"><section className="chapters-section" aria-label="Capítulos de las series">
            <div className="section-topline"><div><p className="eyebrow">SERIES ORIGINALS</p><h2>Capítulos</h2></div><span className="section-index">TEMPORADAS · CAPÍTULOS POR TEMPORADA</span></div>

            <div className="chapter-upload-panel">
              <div className="chapter-upload-heading">
                <p className="eyebrow">ENTREGA FINAL</p>
                <h3>Incorporar un MP4 terminado</h3>
                <p>Elegí temporada y capítulo antes de subirlo. Cada entrega se guarda con un nombre propio para que T2E1 nunca reemplace T1E1. Si volvés a subir el mismo episodio, se reemplaza solo esa versión y queda el historial de cambios.</p>
              </div>
              <div className="chapter-upload-controls">
                <label className="chapter-field">
                  <span>TEMPORADA</span>
                  <select value={finalSeasonNumber} onChange={(event) => setFinalSeasonNumber(event.target.value)}>
                    {Array.from({ length: 6 }, (_, index) => index + 1).map((number) => (
                      <option key={number} value={String(number)}>Temporada {number}</option>
                    ))}
                  </select>
                </label>
                <label className="chapter-field">
                  <span>CAPÍTULO</span>
                  <select value={finalEpisodeNumber} onChange={(event) => setFinalEpisodeNumber(event.target.value)}>
                    {Array.from({ length: 9 }, (_, index) => index + 1).map((number) => (
                      <option key={number} value={String(number)}>Capítulo {String(number).padStart(2, "0")}</option>
                    ))}
                  </select>
                </label>
                <label className="chapter-file-field">
                  <span>ARCHIVO MP4 FINAL</span>
                  <input ref={finalFileInput} type="file" accept="video/mp4,.mp4" onChange={(event) => { setFinalFile(event.target.files?.[0] ?? null); setFinalUploadError(null); setFinalUploadMessage(null); }} />
                </label>
              </div>
              {finalFile && <div className="selected-final-file"><strong>{finalFile.name}</strong><span>{(finalFile.size / (1024 * 1024)).toFixed(1)} MB</span></div>}
              <div className="chapter-upload-auth">
                <label className="chapter-field">
                  <span>CONTRASEÑA DE APROBACIÓN</span>
                  <input type="password" autoComplete="current-password" value={approvalKey} onChange={(event) => setApprovalKey(event.target.value)} placeholder="Ingresá tu contraseña" />
                </label>
                <button className="chapter-upload-button" type="button" disabled={!finalFile || !approvalKey.trim() || finalUploadBusy} onClick={uploadEpisodeFinal}>
                  {finalUploadBusy ? "SUBIENDO Y ACTUALIZANDO LA BIBLIOTECA…" : "SUBIR MP4 Y ASIGNAR AL CAPÍTULO"}
                </button>
              </div>
              <small className="chapter-upload-note">Formato MP4 · máximo 100 MB · la carga requiere autorización. Esta acción incorpora el video al archivo, pero no lo publica automáticamente en redes.</small>
              {finalUploadError && <p className="chapter-upload-feedback error">{finalUploadError}</p>}
              {finalUploadMessage && <p className="chapter-upload-feedback success">{finalUploadMessage}</p>}
            </div>

            {Array.from(new Set(visibleProductions
              .filter((item) => item.collection === "series" && item.seriesTitle && (item.episodeNumber ?? 0) > 0)
              .map((item) => item.seriesTitle + "::" + (item.seasonNumber ?? 1))))
              .sort((left, right) => Number(left.slice(left.lastIndexOf("::") + 2)) - Number(right.slice(right.lastIndexOf("::") + 2)))
              .map((groupKey) => {
              const separator = groupKey.lastIndexOf("::");
              const seriesTitle = groupKey.slice(0, separator);
              const seasonNumber = Number(groupKey.slice(separator + 2));
              const episodes = visibleProductions
                .filter((item) => item.collection === "series" && item.seriesTitle === seriesTitle && (item.seasonNumber ?? 1) === seasonNumber && (item.episodeNumber ?? 0) > 0)
                .sort((left, right) => (left.episodeNumber ?? 999) - (right.episodeNumber ?? 999));
              return <div className="series-block" key={groupKey}>
                <div className="series-heading"><div><span className="series-kicker">SERIE ORIGINAL · TEMPORADA {seasonNumber}</span><h3>{seriesTitle}</h3></div><span>{episodes.length} {episodes.length === 1 ? "CAPÍTULO" : "CAPÍTULOS"}</span></div>
                <div className="chapter-grid">{episodes.map((episode) => {
                  const playable = (episode.status === "ready" && !!episode.videoUrl) || !!localVideos[episode.id];
                  return <button className={playable ? "chapter-card playable" : "chapter-card pending"} key={episode.id} type="button" disabled={!playable} onClick={() => { setActiveId(episode.id); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                    <span className="chapter-number">{episode.episodeNumber === 0 ? "P" : String(episode.episodeNumber ?? 1).padStart(2, "0")}</span>
                    <span className="chapter-copy"><strong>{episode.episodeLabel || episode.title}</strong><small>{episode.description}</small><em>{playable ? "REPRODUCIR CAPÍTULO" : "PENDIENTE DE CARGAR MP4 FINAL"}</em></span>
                    <span className="chapter-duration">{formatDuration(episode.durationSeconds)}</span>
                  </button>;
                })}</div>
              </div>;
            })}
          </section></div></details>
        )}

        <details className="frontpage-section"><summary><span>06 · REPRODUCCIÓN</span><strong>Última producción</strong><i>+</i></summary><div className="frontpage-section-content"><section className="player-section" aria-label="Última producción">
          <div className="section-topline"><div><p className="eyebrow">THE SCREENING ROOM</p><h2>Última producción</h2></div><span className="section-index">01 — PLAY</span></div>
          {active ? (
            <div className="featured-layout">
              <div className={`video-frame ratio-${(active.aspectRatio || "16:9").replace(":", "-")}`}>
                <video key={active.id + activeVideoUrl} controls playsInline preload="metadata" poster={active.posterUrl} aria-label={`Reproducir ${active.title}`}>
                  <source src={activeVideoUrl} />
                  Tu navegador no puede reproducir este video.
                </video>
                <div className="video-corner-label">{active.collection === "series" ? "INGREDORA ORIGINALS / SERIES" : "INGREDORA / PUBLICIDAD"}</div>
              </div>
              <div className="video-details">
                <div className="ready-label"><i /> {activeIsRendering ? "REGENERANDO VIDEO" : "VIDEO LISTO"}</div>
                {active.packageUrl && <div className="regenerate-panel">
                  <button className="regenerate-button" type="button" onClick={() => regenerateProduction(active)} disabled={activeIsRendering}>
                    {activeIsRendering ? "REGENERANDO CON LOS ÚLTIMOS CAMBIOS…" : "↻ REGENERAR CON LOS ÚLTIMOS CAMBIOS"}
                  </button>
                  {activeIsRendering && <div className="render-progress-track" role="progressbar" aria-valuenow={renderProgress[active.id]?.percent ?? 0} aria-valuemin={0} aria-valuemax={100}><span style={{ width: String(renderProgress[active.id]?.percent ?? 0) + "%" }} /></div>}
                  {activeIsRendering && <small>{renderStages[active.id] || "Preparando el render…"}</small>}
                  {renderErrors[active.id] && <small className="pipeline-error">Falló el render: {renderErrors[active.id]}</small>}
                </div>}
                <h3>{active.title}</h3>
                <p>{active.description || "Una nueva producción original de Ingredora."}</p>
                <div className="metadata">
                  <div><span>DURACIÓN</span><strong>{formatDuration(active.durationSeconds)}</strong></div>
                  <div><span>FORMATO</span><strong>{active.aspectRatio || "Vertical"}</strong></div>
                  <div><span>IDIOMA</span><strong>{active.language || "Español"}</strong></div>
                  <div><span>VERSIÓN</span><strong>{active.version || "Final"}</strong></div>
                </div>
                <div className="platform-tags">{(active.platforms || []).map((platform) => <span key={platform}>{platform}</span>)}</div>
                <div className="approval-panel">
                  <p className="eyebrow">REVISIÓN EDITORIAL</p>
                  <strong>¿Aprobás esta producción?</strong>
                  <small>Al confirmar, convertimos el WebM original a MP4 y subimos el archivo a «Contenido a subir». Verificamos también el TXT correspondiente. No se publica nada en redes y el WebM original no se modifica.</small>
                  <label className="approval-password-label" htmlFor="approval-password">CONTRASEÑA DE APROBACIÓN</label>
                  <input id="approval-password" className="approval-password-input" type="password" autoComplete="current-password" value={approvalKey} onChange={(event) => setApprovalKey(event.target.value)} placeholder="Ingresá tu contraseña" />
                  <button className="approve-upload-button" type="button" onClick={convertAndUpload} disabled={!approvalKey.trim() || mp4Busy || approvalBusy || activeIsRendering}>
                    {mp4Busy ? `${mp4Stage} · ${mp4Progress}%` : "✓ CONVERTIR A MP4 Y SUBIR A GITHUB"}
                  </button>
                  {mp4Busy && <div className="render-progress-track mp4-progress" role="progressbar" aria-valuenow={mp4Progress} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${mp4Progress}%` }} /></div>}
                  {mp4Error && <small className="mp4-error">{mp4Error}</small>}
                  {approvalMessage && <small className="approval-result">{approvalMessage}</small>}
                </div>
                {active.videoUrl && (
                  <section className="publishing-panel" aria-label="Preparar publicación en redes sociales">
                    <p className="eyebrow">DISTRIBUCIÓN</p>
                    <h4>Preparar publicación</h4>
                    <p>Descargá el MP4 final, copiá el texto y abrí el canal. La publicación se confirma manualmente dentro de cada plataforma.</p>
                    <label className="social-caption-field">
                      <span>DESCRIPCIÓN / COPY</span>
                      <textarea value={socialCaption} onChange={(event) => setSocialCaption(event.target.value)} rows={4} placeholder="Escribí la descripción para acompañar el video…" />
                    </label>
                    <div className="social-primary-actions">
                      <button type="button" onClick={downloadActiveMp4}>↓ DESCARGAR MP4</button>
                      <button type="button" onClick={copySocialCaption}>COPIAR DESCRIPCIÓN</button>
                    </div>
                    <div className="social-platform-grid">
                      {SOCIAL_DESTINATIONS.map((platform) => (
                        <a key={platform.id} href={platform.url} target="_blank" rel="noreferrer">
                          <strong>{platform.label}</strong><small>{platform.detail}</small>
                        </a>
                      ))}
                    </div>
                    <small className="social-publish-note">El Studio no inicia sesión en tus redes ni publica por su cuenta. Abrí el canal, adjuntá el MP4 descargado, pegá la descripción y confirmá la publicación allí.</small>
                    {socialMessage && <small className="social-message" role="status">{socialMessage}</small>}
                  </section>
                )}
                <p className="date-note">{formatDate(active.createdAt)}</p>
              </div>
            </div>
          ) : (
            <div className="empty-player">
              <div className="empty-player-art"><div className="play-outline">▷</div><span className="empty-spark spark-left">✳</span><span className="empty-spark spark-right">✦</span></div>
              <div className="empty-player-copy">
                <p className="eyebrow">{loading ? "CONECTANDO CON EL ESTUDIO" : connection === "error" ? "SIN CONEXIÓN CON LA BIBLIOTECA" : "PANTALLA PREPARADA"}</p>
                <h3>{loading ? "Buscando producciones…" : connection === "error" ? "No pudimos actualizar el contenido." : inProgress.length ? "Estamos preparando tu próximo video." : "Tu próximo video va a aparecer acá."}</h3>
                <p>{loading ? "Estamos leyendo el catálogo de producciones." : connection === "error" ? "La página volverá a intentar sincronizar automáticamente." : inProgress.length ? "El render se realiza en este dispositivo y puede tardar unos minutos. El estado y cualquier problema aparecen en la sección «En producción»." : "Todavía no hay videos publicados. Cuando una producción esté lista, va a aparecer acá automáticamente."}</p>
              </div>
            </div>
          )}
        </section></div></details>

        {ready.length > 1 && (
          <details className="frontpage-section"><summary><span>07 · ARCHIVO</span><strong>Todos los videos terminados</strong><i>+</i></summary><div className="frontpage-section-content"><section className="archive-section">
            <div className="section-topline"><div><p className="eyebrow">THE ARCHIVE</p><h2>Todos los videos terminados</h2></div><span className="section-index">{String(ready.length).padStart(2, "0")} VIDEOS</span></div>
            <div className="archive-grid">
              {ready.filter((item) => item.id !== active?.id).map((item) => (
                <button className="archive-card" key={item.id} onClick={() => { setActiveId(item.id); window.scrollTo({ top: 0, behavior: "smooth" }); }} type="button">
                  <span className="archive-poster">{item.posterUrl ? <img src={item.posterUrl} alt="" /> : <span className="poster-mark">i.</span>}<span className="archive-play">▷</span><small>{formatDuration(item.durationSeconds)}</small></span>
                  <span className="archive-card-copy"><strong>{item.title}</strong><small>{item.aspectRatio || "Video"} · {item.language || "Español"}</small></span>
                </button>
              ))}
            </div>
          </section></div></details>
        )}

        {inProgress.length > 0 && (
          <details className="frontpage-section"><summary><span>08 · PRODUCCIÓN</span><strong>En producción</strong><i>+</i></summary><div className="frontpage-section-content"><section className="pipeline-section">
            <div className="section-topline"><div><p className="eyebrow">IN THE WORKS</p><h2>En producción</h2></div><span className="section-index">{String(inProgress.length).padStart(2, "0")} PROYECTOS</span></div>
            <div className="pipeline-list">{inProgress.map((item) => {
              const progress = renderProgress[item.id];
              const error = renderErrors[item.id];
              const stage = renderStages[item.id] || (progress ? "El video se está construyendo en este dispositivo…" : "Preparando el entorno de render…");
              return <article className={`pipeline-item ${error ? "has-error" : ""}`} key={item.id}>
                <span className="pipeline-icon">{error ? "!" : "◌"}</span>
                <div className="pipeline-copy">
                  <strong>{item.title}</strong>
                  {error ? <>
                    <small className="pipeline-error">No pudimos terminar este video. {error}</small>
                    <button className="retry-render" type="button" onClick={() => { setRenderErrors((current) => { const next = { ...current }; delete next[item.id]; return next; }); setRenderProgress((current) => { const next = { ...current }; delete next[item.id]; return next; }); setRetryToken((value) => value + 1); }}>VOLVER A INTENTAR</button>
                  </> : <>
                    <small>{stage}</small>
                    <div className="render-progress-track" role="progressbar" aria-valuenow={progress?.percent ?? 0} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${progress?.percent ?? 0}%` }} /></div>
                  </>}
                </div>
                <span className={`pipeline-status ${error ? "status-error" : ""}`}>{error ? "REQUIERE ATENCIÓN" : progress ? `${progress.percent}%` : "EN PROCESO"}</span>
              </article>;
            })}</div>
          </section></div></details>
        )}
        </>
      </main>

      <footer className="footer"><a className="footer-brand" href="#inicio">ingredora<span>.</span></a><span>CREADO CON INTENCIÓN. PRODUCIDO PARA JUGAR.</span><span>CONTENT STUDIO © 2026</span></footer>
    </div>
  );
}

export default App;
