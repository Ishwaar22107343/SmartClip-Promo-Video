"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

import {
  getSceneVideoUrl,
  getTracking,
  getTrackingFile,
  selectTrackingTarget,
  trackSubjects,
} from "@/lib/api";

type Track = {
  id: number;
  track_id: number;
  subject_label: string | null;
  subject_type: string | null;
  screen_time: number;
  average_confidence: number;
  frame_count: number;
  tracking_file: string;
  is_recommended: boolean;
  is_selected: boolean;
};

type SceneTracking = {
  scene_id: number;
  event_id: number;
  title: string | null;
  scene_file_path: string;
  start_global_time: number;
  end_global_time: number;
  duration: number;
  target_subject: string | null;
  tracks: Track[];
};

type TrackingFrame = {
  frame: number;
  time: number;
  bbox: [number, number, number, number];
  confidence: number;
};

type TrackFramePayload = {
  tracking_id: number;
  track_id: number;
  subject_label: string | null;
  subject_type: string | null;
  frames: TrackingFrame[];
};

type LoadedTrack = {
  track: Track;
  frames: TrackingFrame[];
};

export default function TrackingPage() {
  const router = useRouter();
  const params = useParams();

  const projectId = params.id as string;

  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [scenes, setScenes] = useState<SceneTracking[]>([]);
  const [activeSceneId, setActiveSceneId] = useState<number | null>(null);
  const [loadedTracks, setLoadedTracks] = useState<LoadedTrack[]>([]);
  const [selectedTrackingId, setSelectedTrackingId] = useState<number | null>(
    null
  );

  const [videoWidth, setVideoWidth] = useState(640);
  const [videoHeight, setVideoHeight] = useState(360);
  const [currentTime, setCurrentTime] = useState(0);

  const [loading, setLoading] = useState(true);
  const [runningTracking, setRunningTracking] = useState(false);
  const [autoStarted, setAutoStarted] = useState(false);
  const [savingSelection, setSavingSelection] = useState(false);
  const [error, setError] = useState("");

  const activeScene = useMemo(() => {
    return scenes.find((scene) => scene.scene_id === activeSceneId) || null;
  }, [scenes, activeSceneId]);

  const hasScenes = scenes.length > 0;

  const hasTrackingData = useMemo(() => {
    return scenes.some((scene) => scene.tracks.length > 0);
  }, [scenes]);

  const sortedTracks = useMemo(() => {
    if (!activeScene) return [];

    return [...activeScene.tracks].sort((a, b) => {
      if (a.is_selected && !b.is_selected) return -1;
      if (!a.is_selected && b.is_selected) return 1;
      if (a.is_recommended && !b.is_recommended) return -1;
      if (!a.is_recommended && b.is_recommended) return 1;

      return b.screen_time - a.screen_time;
    });
  }, [activeScene]);

  async function loadTracking() {
    try {
      setError("");

      const data = await getTracking(projectId);
      const fetchedScenes: SceneTracking[] = data.scenes || [];

      setScenes(fetchedScenes);

      if (fetchedScenes.length > 0) {
        setActiveSceneId((previous) => previous || fetchedScenes[0].scene_id);
      }
    } catch (err) {
      setError("Failed to load tracking data.");
    } finally {
      setLoading(false);
    }
  }

  async function runTracking() {
    try {
      setRunningTracking(true);
      setError("");

      await trackSubjects(projectId);
      await loadTracking();
    } catch (err) {
      setError("YOLO tracking failed. Check backend terminal.");
      await loadTracking();
    } finally {
      setRunningTracking(false);
    }
  }

  async function loadTrackFrames(scene: SceneTracking) {
    const topTracks = [...scene.tracks]
      .sort((a, b) => {
        if (a.is_selected && !b.is_selected) return -1;
        if (!a.is_selected && b.is_selected) return 1;
        if (a.is_recommended && !b.is_recommended) return -1;
        if (!a.is_recommended && b.is_recommended) return 1;

        return b.screen_time - a.screen_time;
      })
      .slice(0, 6);

    const selected =
      topTracks.find((track) => track.is_selected) ||
      topTracks.find((track) => track.is_recommended) ||
      topTracks[0];

    setSelectedTrackingId(selected ? selected.id : null);

    const loaded: LoadedTrack[] = [];

    for (const track of topTracks) {
      try {
        const payload: TrackFramePayload = await getTrackingFile(track.id);

        loaded.push({
          track,
          frames: payload.frames || [],
        });
      } catch (err) {
        console.error("Failed to load tracking frames", track.id);
      }
    }

    setLoadedTracks(loaded);
  }

  function findFrameForTime(frames: TrackingFrame[]) {
    if (frames.length === 0) return null;

    let nearestFrame = frames[0];
    let smallestDifference = Math.abs(frames[0].time - currentTime);

    for (const frame of frames) {
      const difference = Math.abs(frame.time - currentTime);

      if (difference < smallestDifference) {
        smallestDifference = difference;
        nearestFrame = frame;
      }
    }

    if (smallestDifference > 0.35) {
      return null;
    }

    return nearestFrame;
  }

  async function selectTrack(trackId: number) {
    try {
      setSavingSelection(true);
      setError("");

      await selectTrackingTarget(projectId, trackId);
      setSelectedTrackingId(trackId);

      setScenes((previousScenes) =>
        previousScenes.map((scene) => {
          if (scene.scene_id !== activeSceneId) return scene;

          return {
            ...scene,
            tracks: scene.tracks.map((track) => ({
              ...track,
              is_selected: track.id === trackId,
            })),
          };
        })
      );
    } catch (err) {
      setError("Failed to save selected track.");
    } finally {
      setSavingSelection(false);
    }
  }

  useEffect(() => {
    loadTracking();
  }, [projectId]);

  useEffect(() => {
    if (loading) return;
    if (autoStarted) return;
    if (!hasScenes) return;
    if (hasTrackingData) return;

    setAutoStarted(true);
    runTracking();
  }, [loading, autoStarted, hasScenes, hasTrackingData]);

  useEffect(() => {
    if (!activeScene) return;

    setLoadedTracks([]);

    if (activeScene.tracks.length > 0) {
      loadTrackFrames(activeScene);
    }
  }, [activeSceneId, activeScene]);

  return (
    <main className="min-h-screen bg-white">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <Link
          href={`/project/${projectId}/scene-merge`}
          className="text-sm font-semibold text-pink-600"
        >
          ← Back to Scene Merge
        </Link>

        <section className="mt-8 rounded-3xl border border-pink-200 bg-white p-8 shadow-lg">
          <p className="text-sm font-semibold uppercase tracking-wide text-pink-600">
            Stage 4
          </p>

          <div className="mt-3">
            <h1 className="text-4xl font-bold text-black">
              YOLO Subject Tracking
            </h1>

            <p className="mt-3 max-w-3xl text-gray-600">
              YOLO detects subject tracks automatically. Python recommends the
              best track, and you can override it by clicking a moving box.
            </p>
          </div>

          {error && (
            <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-600">
              {error}
            </div>
          )}

          {loading ? (
            <div className="mt-10 rounded-3xl bg-pink-50 p-8 text-center font-semibold text-pink-700">
              Loading extracted scenes...
            </div>
          ) : !hasScenes ? (
            <div className="mt-10 rounded-3xl bg-pink-50 p-8 text-center">
              <h2 className="text-2xl font-bold text-black">
                No extracted scenes found
              </h2>

              <p className="mt-2 text-gray-600">
                Go back to Scene Merge and continue to YOLO again.
              </p>
            </div>
          ) : runningTracking ? (
            <div className="mt-10 rounded-3xl border border-pink-200 bg-pink-50 p-10 text-center">
              <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-pink-200 border-t-pink-500" />

              <h2 className="mt-6 text-2xl font-bold text-black">
                Running YOLO Tracking
              </h2>

              <p className="mt-2 text-gray-600">
                Detecting subject tracks and choosing the recommended target for
                each scene.
              </p>
            </div>
          ) : hasTrackingData ? (
            <>
              <div className="mt-6 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-700">
                YOLO tracking completed. Recommended tracks are already
                selected. You can change the selected target by clicking another
                box.
              </div>

              <div className="mt-10 grid gap-8 lg:grid-cols-[280px_1fr]">
                <aside className="space-y-3">
                  {scenes.map((scene, index) => {
                    const selectedTrack = scene.tracks.find(
                      (track) => track.is_selected
                    );

                    return (
                      <button
                        key={scene.scene_id}
                        type="button"
                        onClick={() => setActiveSceneId(scene.scene_id)}
                        className={`w-full rounded-2xl border p-4 text-left transition ${
                          activeSceneId === scene.scene_id
                            ? "border-pink-500 bg-pink-50"
                            : "border-gray-200 bg-white hover:border-pink-300"
                        }`}
                      >
                        <p className="text-sm font-bold text-pink-600">
                          Scene {index + 1}
                        </p>

                        <h3 className="mt-1 font-bold text-black">
                          {scene.title || "Untitled scene"}
                        </h3>

                        <p className="mt-2 text-sm text-gray-600">
                          {scene.duration.toFixed(1)}s
                        </p>

                        <p className="mt-2 text-xs font-semibold text-gray-500">
                          Selected:{" "}
                          <span className="text-pink-600">
                            {selectedTrack
                              ? `Track ${selectedTrack.track_id}`
                              : "None"}
                          </span>
                        </p>
                      </button>
                    );
                  })}
                </aside>

                {activeScene && (
                  <section className="rounded-3xl border border-pink-200 bg-pink-50 p-6">
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <div>
                        <h2 className="text-2xl font-bold text-black">
                          {activeScene.title || "Untitled scene"}
                        </h2>

                        <p className="mt-2 text-gray-600">
                          Gemini target:{" "}
                          <span className="font-semibold text-pink-600">
                            {activeScene.target_subject || "Unknown"}
                          </span>
                        </p>
                      </div>

                      <div className="rounded-full bg-white px-4 py-2 text-sm font-bold text-pink-600">
                        {activeScene.tracks.length} tracks detected
                      </div>
                    </div>

                    <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_330px]">
                      <div className="rounded-3xl bg-white p-5">
                        <div className="relative aspect-video overflow-hidden rounded-2xl bg-black">
                          <video
                            key={activeScene.scene_id}
                            ref={videoRef}
                            src={getSceneVideoUrl(activeScene.scene_id)}
                            controls
                            className="h-full w-full"
                            onLoadedMetadata={(event) => {
                              setVideoWidth(
                                event.currentTarget.videoWidth || 640
                              );
                              setVideoHeight(
                                event.currentTarget.videoHeight || 360
                              );
                            }}
                            onTimeUpdate={(event) => {
                              setCurrentTime(event.currentTarget.currentTime);
                            }}
                          />

                          <div className="pointer-events-none absolute inset-0">
                            {loadedTracks.map((loadedTrack) => {
                              const frame = findFrameForTime(
                                loadedTrack.frames
                              );

                              if (!frame) return null;

                              const [x1, y1, x2, y2] = frame.bbox;

                              const left = (x1 / videoWidth) * 100;
                              const top = (y1 / videoHeight) * 100;
                              const width = ((x2 - x1) / videoWidth) * 100;
                              const height = ((y2 - y1) / videoHeight) * 100;

                              const isSelected =
                                loadedTrack.track.id === selectedTrackingId;

                              return (
                                <button
                                  key={loadedTrack.track.id}
                                  type="button"
                                  onClick={() =>
                                    selectTrack(loadedTrack.track.id)
                                  }
                                  className={`pointer-events-auto absolute rounded-xl border-4 transition ${
                                    isSelected
                                      ? "border-pink-500 shadow-[0_0_30px_rgba(236,72,153,0.9)]"
                                      : "border-white/80 hover:border-pink-300"
                                  }`}
                                  style={{
                                    left: `${left}%`,
                                    top: `${top}%`,
                                    width: `${width}%`,
                                    height: `${height}%`,
                                  }}
                                >
                                  <span
                                    className={`absolute -top-9 left-0 rounded-lg px-3 py-1 text-xs font-bold text-white ${
                                      isSelected ? "bg-pink-500" : "bg-black/70"
                                    }`}
                                  >
                                    Track {loadedTrack.track.track_id}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <p className="mt-4 text-sm text-gray-600">
                          Play or pause the video. Click a moving box to choose
                          the subject for Kalman reframing.
                        </p>
                      </div>

                      <div className="rounded-3xl bg-white p-5">
                        <h3 className="text-xl font-bold text-black">
                          Select Target Track
                        </h3>

                        <p className="mt-2 text-sm text-gray-600">
                          Showing the strongest tracks only to keep the preview
                          clean.
                        </p>

                        <div className="mt-5 max-h-[520px] space-y-3 overflow-y-auto pr-1">
                          {sortedTracks.map((track) => (
                            <button
                              key={track.id}
                              type="button"
                              onClick={() => selectTrack(track.id)}
                              disabled={savingSelection}
                              className={`w-full rounded-2xl border px-4 py-4 text-left transition ${
                                selectedTrackingId === track.id ||
                                track.is_selected
                                  ? "border-pink-500 bg-pink-50"
                                  : "border-gray-200 bg-white hover:border-pink-300"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-3">
                                <p className="font-bold text-black">
                                  Track {track.track_id}
                                </p>

                                <div className="flex gap-2">
                                  {track.is_recommended && (
                                    <span className="rounded-full bg-pink-500 px-3 py-1 text-xs font-bold text-white">
                                      Recommended
                                    </span>
                                  )}

                                  {(selectedTrackingId === track.id ||
                                    track.is_selected) && (
                                    <span className="rounded-full bg-black px-3 py-1 text-xs font-bold text-white">
                                      Selected
                                    </span>
                                  )}
                                </div>
                              </div>

                              <p className="mt-2 text-sm text-gray-600">
                                Screen time: {track.screen_time.toFixed(2)}s
                              </p>

                              <p className="text-sm text-gray-600">
                                Confidence:{" "}
                                {(track.average_confidence * 100).toFixed(1)}%
                              </p>

                              <p className="text-sm text-gray-600">
                                Frames: {track.frame_count}
                              </p>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </section>
                )}
              </div>

              <button
                onClick={() => router.push(`/project/${projectId}/reframing`)}
                className="mt-8 rounded-xl bg-pink-500 px-6 py-3 font-bold text-white hover:bg-pink-600"
              >
                Continue to Vertical Reframing
              </button>
            </>
          ) : (
            <div className="mt-10 rounded-3xl border border-dashed border-pink-300 bg-pink-50 p-10 text-center">
              <h2 className="text-2xl font-bold text-black">
                YOLO did not start
              </h2>

              <p className="mt-2 text-gray-600">
                Refresh this page once. If it still does not start, check the
                backend terminal.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}