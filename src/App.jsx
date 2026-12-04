import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Sparkles,
  Film,
  FileText,
  Layers,
  Sliders,
  Play,
  RefreshCw,
  RotateCcw,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Lock,
  Download,
  Loader2,
  Eye,
  Wand2,
  Clock,
  Camera,
  Video,
} from 'lucide-react';
import DemoVideoPlayer from './components/DemoVideoPlayer.jsx';

const STORAGE_KEY = 'flowvideo_ai_project_v1';
const API_KEY_STORAGE = 'flowvideo_ai_gemini_key';

const DEFAULT_FORM = {
  idea: '',
  videoType: 'Quảng cáo sản phẩm',
  style: 'Điện ảnh (Cinematic)',
  duration: '24',
  aspectRatio: '16:9',
  sceneCount: '4',
  language: 'Tiếng Việt',
};

const QUICK_IDEAS = [
  'Quảng cáo ly cà phê gốm thủ công buổi sáng cho dân văn phòng',
  'Câu chuyện chú mèo nhỏ tìm đường về nhà dưới ánh hoàng hôn',
  'Hướng dẫn 3 bước pha trà sữa matcha tại nhà siêu dễ',
];

const VIDEO_TYPES = [
  'Quảng cáo sản phẩm',
  'Kể chuyện ngắn',
  'Review / Chia sẻ',
  'Giáo dục / Hướng dẫn',
  'Truyền cảm hứng',
];

const STYLES = [
  'Điện ảnh (Cinematic)',
  'Hiện đại tối giản',
  'Hoạt hình 3D (Pixar-style)',
  'Anime Nhật Bản',
  'Chân thực (Realistic)',
];

const DURATIONS = [
  { value: '15', label: '15 giây (Ngắn gọn)' },
  { value: '24', label: '24 giây (Tiêu chuẩn)' },
  { value: '30', label: '30 giây (Chi tiết)' },
  { value: '45', label: '45 giây (Kể chuyện)' },
];

const ASPECT_RATIOS = [
  { value: '16:9', label: '16:9 (Ngang — YouTube / Web)' },
  { value: '9:16', label: '9:16 (Dọc — TikTok / Reels)' },
];

const SCENE_COUNTS = ['3', '4', '5', '6'];
const LANGUAGES = ['Tiếng Việt', 'English', 'Song ngữ (Việt - Anh)'];

const PROMPT_FIELDS = [
  { key: 'character', label: 'Nhân vật & Sản phẩm (Đồng nhất)' },
  { key: 'action', label: 'Hành động' },
  { key: 'setting', label: 'Bối cảnh' },
  { key: 'cameraAngle', label: 'Góc máy' },
  { key: 'cameraMovement', label: 'Chuyển động máy quay' },
  { key: 'lighting', label: 'Ánh sáng' },
  { key: 'visualQuality', label: 'Chất lượng hình' },
  { key: 'cinematicStyle', label: 'Phong cách điện ảnh' },
  { key: 'audio', label: 'Âm thanh' },
];

export default function App() {
  const [form, setForm] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.form || DEFAULT_FORM;
      }
    } catch {}
    return DEFAULT_FORM;
  });

  const [script, setScript] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.script || null;
      }
    } catch {}
    return null;
  });

  const [sceneVideos, setSceneVideos] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.sceneVideos || {};
      }
    } catch {}
    return {};
  });

  const [apiKey, setApiKey] = useState(() => localStorage.getItem(API_KEY_STORAGE) || '');
  const [hasServerKey, setHasServerKey] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [selectedSceneId, setSelectedSceneId] = useState(1);
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [generatingSceneIds, setGeneratingSceneIds] = useState({});
  const [isGeneratingAll, setIsGeneratingAll] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  const scriptRef = useRef(null);
  const scenesRef = useRef(null);
  const promptRef = useRef(null);
  const previewRef = useRef(null);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data) => {
        if (data?.hasServerKey) {
          setHasServerKey(true);
        } else if (!localStorage.getItem(API_KEY_STORAGE)) {
          setDemoMode(true);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ form, script, sceneVideos, updatedAt: Date.now() })
      );
      setSavedNotice('Đã tự động lưu');
      const t = setTimeout(() => setSavedNotice(''), 1800);
      return () => clearTimeout(t);
    } catch {}
  }, [form, script, sceneVideos]);

  useEffect(() => {
    localStorage.setItem(API_KEY_STORAGE, apiKey);
  }, [apiKey]);

  const selectedScene = useMemo(() => {
    if (!script?.scenes?.length) return null;
    return script.scenes.find((s) => s.id === selectedSceneId) || script.scenes[0];
  }, [script, selectedSceneId]);

  const generatedCount = useMemo(() => {
    if (!script?.scenes?.length) return 0;
    return script.scenes.filter((s) => sceneVideos[s.id]?.ready).length;
  }, [script, sceneVideos]);

  const scrollTo = (ref) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleGenerateScript = async (autoGenerateVideos = false) => {
    if (!form.idea.trim()) {
      setErrorMsg('Bạn hãy nhập ý tưởng video trước nhé!');
      return;
    }
    setErrorMsg('');
    setIsGeneratingScript(true);

    try {
      const resp = await fetch('/api/generate-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          apiKey: apiKey.trim(),
          demoMode,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Không thể tạo kịch bản.');
      }

      setScript(data.script);
      setSceneVideos({});
      if (data.script?.scenes?.length) {
        setSelectedSceneId(data.script.scenes[0].id);
      }

      if (autoGenerateVideos && data.script?.scenes?.length) {
        await generateAllScenesInternal(data.script.scenes);
      } else {
        setTimeout(() => scrollTo(scriptRef), 120);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Đã xảy ra lỗi khi tạo kịch bản.');
    } finally {
      setIsGeneratingScript(false);
    }
  };

  const generateSingleScene = async (scene) => {
    if (!scene) return;
    setErrorMsg('');
    setGeneratingSceneIds((prev) => ({ ...prev, [scene.id]: true }));

    try {
      const resp = await fetch('/api/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sceneId: scene.id,
          prompt: scene.fullPrompt,
          durationSec: scene.durationSec,
          aspectRatio: form.aspectRatio,
          resolution: '720p',
          apiKey: apiKey.trim(),
          demoMode,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || `Không thể tạo video cho Cảnh ${scene.id}.`);
      }

      setSceneVideos((prev) => ({
        ...prev,
        [scene.id]: {
          ready: true,
          videoUrl: data.videoUrl,
          isDemoPreview: Boolean(data.isDemoPreview),
          message: data.message || '',
          generatedAt: new Date().toLocaleTimeString('vi-VN'),
        },
      }));
    } catch (err) {
      setErrorMsg(err.message || `Lỗi khi tạo Cảnh ${scene.id}.`);
    } finally {
      setGeneratingSceneIds((prev) => ({ ...prev, [scene.id]: false }));
    }
  };

  const generateAllScenesInternal = async (scenesList) => {
    const list = scenesList || script?.scenes || [];
    if (!list.length) return;
    setIsGeneratingAll(true);
    setErrorMsg('');
    try {
      for (const sc of list) {
        await generateSingleScene(sc);
      }
      setTimeout(() => scrollTo(previewRef), 150);
    } finally {
      setIsGeneratingAll(false);
    }
  };

  const handleUpdateScenePrompt = (sceneId, newFullPrompt) => {
    setScript((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        scenes: prev.scenes.map((sc) =>
          sc.id === sceneId ? { ...sc, fullPrompt: newFullPrompt } : sc
        ),
      };
    });
  };

  const handleUpdatePromptElement = (sceneId, fieldKey, value) => {
    setScript((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        scenes: prev.scenes.map((sc) => {
          if (sc.id !== sceneId) return sc;
          const updatedElements = { ...sc.promptElements, [fieldKey]: value };
          const rebuiltPrompt = [
            `[${updatedElements.cinematicStyle}]`,
            `Subject & Consistency: ${updatedElements.character}`,
            `Action: ${updatedElements.action}`,
            `Setting: ${updatedElements.setting}.`,
            `Camera: ${updatedElements.cameraAngle}, ${updatedElements.cameraMovement}.`,
            `Lighting: ${updatedElements.lighting}.`,
            `Quality: ${updatedElements.visualQuality}.`,
            `Audio: ${updatedElements.audio}.`,
          ].join(' ');
          return {
            ...sc,
            promptElements: updatedElements,
            fullPrompt: rebuiltPrompt,
          };
        }),
      };
    });
  };

  const handleResetProject = () => {
    setForm(DEFAULT_FORM);
    setScript(null);
    setSceneVideos({});
    setSelectedSceneId(1);
    setErrorMsg('');
    localStorage.removeItem(STORAGE_KEY);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const steps = [
    { num: 1, label: 'Ý tưởng', active: true, done: Boolean(form.idea.trim()) },
    { num: 2, label: 'Kịch bản', active: Boolean(script), done: Boolean(script) },
    { num: 3, label: 'Danh sách cảnh', active: Boolean(script), done: Boolean(script) },
    { num: 4, label: 'Prompt', active: Boolean(script), done: Boolean(script) },
    { num: 5, label: 'Xem trước video', active: generatedCount > 0, done: generatedCount > 0 },
  ];

  return (
    <div className="min-h-screen bg-[#FAF5FF] text-[#1E1B4B]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#DDD6FE] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7C3AED] text-white shadow-sm">
              <Video className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-[#1E1B4B] sm:text-lg">
                FlowVideo AI
              </h1>
              <p className="text-xs text-[#475569]">
                Tạo video tự động với Gemini 4 &amp; Omni 1.2 Flash
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {savedNotice && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {savedNotice}
              </span>
            )}

            <button
              type="button"
              onClick={() => setDemoMode((d) => !d)}
              className={`min-h-[38px] cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                demoMode
                  ? 'border-[#0891B2] bg-cyan-50 text-[#0891B2]'
                  : 'border-[#DDD6FE] bg-white text-[#475569] hover:bg-purple-50'
              }`}
              title="Bật chế độ dùng thử không cần API Key"
            >
              {demoMode ? 'Đang bật: Chế độ Demo' : 'Chế độ Gemini API'}
            </button>

            <button
              type="button"
              onClick={handleResetProject}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Project
            </button>
          </div>
        </div>

        {/* API Key Bar (collapsible / compact) */}
        <div className="border-t border-[#ECEEF9] bg-[#FAF5FF]/70 px-4 py-2 sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 items-center gap-2">
              <KeyRound className="h-4 w-4 shrink-0 text-[#7C3AED]" />
              <input
                type="password"
                value={apiKey}
                onChange={(e) => {
                  setApiKey(e.target.value);
                  if (e.target.value.trim()) setDemoMode(false);
                }}
                placeholder={
                  hasServerKey
                    ? 'Server đã có GEMINI_API_KEY (hoặc nhập key riêng tại đây)...'
                    : 'Dán Gemini API Key của bạn vào đây để tạo video thật...'
                }
                aria-label="Gemini API Key"
                className="w-full max-w-md rounded-lg border border-[#DDD6FE] bg-white px-3 py-1.5 text-xs text-[#1E1B4B] placeholder:text-slate-400 focus:border-[#7C3AED] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20"
              />
            </div>
            <p className="text-[11px] text-[#475569]">
              {demoMode
                ? 'Chế độ Demo: Tạo kịch bản & xem trước mô phỏng miễn phí.'
                : 'Kết nối trực tiếp Gemini 4 Hydrogen (Kịch bản) + Gemini Omni 1.2 Flash (Video).'}
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-8">
        {/* Step Navigation Order: Ý tưởng → Kịch bản → Danh sách cảnh → Prompt → Xem trước video */}
        <nav
          aria-label="Tiến trình tạo video"
          className="flex items-center gap-2 overflow-x-auto rounded-2xl border border-[#DDD6FE] bg-white p-3 shadow-sm"
        >
          {steps.map((st, idx) => (
            <React.Fragment key={st.num}>
              <div
                className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  st.done
                    ? 'bg-[#7C3AED] text-white'
                    : st.active
                    ? 'bg-purple-100 text-[#7C3AED]'
                    : 'bg-[#ECEEF9] text-[#475569]'
                }`}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[11px] font-bold">
                  {st.num}
                </span>
                <span>{st.label}</span>
              </div>
              {idx < steps.length - 1 && (
                <span className="text-xs font-bold text-[#DDD6FE]">→</span>
              )}
            </React.Fragment>
          ))}
        </nav>

        {/* Error Alert */}
        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div className="flex-1">{errorMsg}</div>
          </div>
        )}

        {/* BƯỚC 1: Ý TƯỞNG */}
        <section className="rounded-2xl border border-[#DDD6FE] bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100 text-[#7C3AED]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-[#1E1B4B]">1. Ý tưởng video</h2>
              <p className="text-xs text-[#475569]">
                Chỉ cần gõ vài dòng ngắn gọn, AI sẽ tự làm phần còn lại.
              </p>
            </div>
          </div>

          <label
            htmlFor="idea-input"
            className="mb-2 block text-base font-semibold text-[#1E1B4B]"
          >
            Bạn muốn làm video về chủ đề gì?
          </label>
          <textarea
            id="idea-input"
            rows={3}
            value={form.idea}
            onChange={(e) => setForm({ ...form, idea: e.target.value })}
            placeholder="Ví dụ: Làm video giới thiệu bình giữ nhiệt màu xanh pastel cho nhân viên văn phòng, mang đi làm mỗi sáng..."
            className="w-full rounded-xl border border-[#DDD6FE] bg-[#FAF5FF]/50 p-4 text-sm text-[#1E1B4B] placeholder:text-slate-400 focus:border-[#7C3AED] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/20"
          />

          {/* Quick Example Chips */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#475569]">Gợi ý nhanh:</span>
            {QUICK_IDEAS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setForm({ ...form, idea: sample })}
                className="cursor-pointer rounded-full border border-[#DDD6FE] bg-[#FAF5FF] px-3 py-1 text-xs text-[#7C3AED] transition hover:bg-purple-100"
              >
                {sample}
              </button>
            ))}
          </div>

          {/* 6 Options Grid */}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
                Loại video
              </label>
              <select
                value={form.videoType}
                onChange={(e) => setForm({ ...form, videoType: e.target.value })}
                className="min-h-[44px] w-full cursor-pointer rounded-xl border border-[#DDD6FE] bg-white px-3 text-sm text-[#1E1B4B] focus:border-[#7C3AED] focus:outline-none"
              >
                {VIDEO_TYPES.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
                Phong cách
              </label>
              <select
                value={form.style}
                onChange={(e) => setForm({ ...form, style: e.target.value })}
                className="min-h-[44px] w-full cursor-pointer rounded-xl border border-[#DDD6FE] bg-white px-3 text-sm text-[#1E1B4B] focus:border-[#7C3AED] focus:outline-none"
              >
                {STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
                Thời lượng
              </label>
              <select
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                className="min-h-[44px] w-full cursor-pointer rounded-xl border border-[#DDD6FE] bg-white px-3 text-sm text-[#1E1B4B] focus:border-[#7C3AED] focus:outline-none"
              >
                {DURATIONS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
                Tỷ lệ khung hình
              </label>
              <select
                value={form.aspectRatio}
                onChange={(e) => setForm({ ...form, aspectRatio: e.target.value })}
                className="min-h-[44px] w-full cursor-pointer rounded-xl border border-[#DDD6FE] bg-white px-3 text-sm text-[#1E1B4B] focus:border-[#7C3AED] focus:outline-none"
              >
                {ASPECT_RATIOS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
                Số cảnh
              </label>
              <select
                value={form.sceneCount}
                onChange={(e) => setForm({ ...form, sceneCount: e.target.value })}
                className="min-h-[44px] w-full cursor-pointer rounded-xl border border-[#DDD6FE] bg-white px-3 text-sm text-[#1E1B4B] focus:border-[#7C3AED] focus:outline-none"
              >
                {SCENE_COUNTS.map((c) => (
                  <option key={c} value={c}>
                    {c} cảnh
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
                Ngôn ngữ
              </label>
              <select
                value={form.language}
                onChange={(e) => setForm({ ...form, language: e.target.value })}
                className="min-h-[44px] w-full cursor-pointer rounded-xl border border-[#DDD6FE] bg-white px-3 text-sm text-[#1E1B4B] focus:border-[#7C3AED] focus:outline-none"
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={isGeneratingScript || isGeneratingAll}
              onClick={() => handleGenerateScript(false)}
              className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl bg-[#7C3AED] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#6D28D9] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isGeneratingScript ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="h-4 w-4" />
              )}
              {isGeneratingScript ? 'Đang viết kịch bản & chia cảnh...' : 'Tạo Kịch Bản & Prompt'}
            </button>

            <button
              type="button"
              disabled={isGeneratingScript || isGeneratingAll}
              onClick={() => handleGenerateScript(true)}
              className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl bg-[#0891B2] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0E7490] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isGeneratingAll ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Film className="h-4 w-4" />
              )}
              Generate Video (Tự động từ A-Z)
            </button>
          </div>
        </section>

        {/* BƯỚC 2: KỊCH BẢN & HỒ SƠ ĐỒNG NHẤT */}
        {script && (
          <section
            ref={scriptRef}
            className="scroll-mt-36 rounded-2xl border border-[#DDD6FE] bg-white p-5 shadow-sm sm:p-7"
          >
            <div className="mb-4 flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100 text-[#7C3AED]">
                <FileText className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-[#1E1B4B]">2. Kịch bản hoàn chỉnh</h2>
                <p className="text-xs text-[#475569]">
                  Tự động tạo bởi Gemini và khóa đồng nhất nhân vật &amp; sản phẩm.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#FAF5FF] p-4">
              <h3 className="text-base font-bold text-[#1E1B4B]">{script.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-[#475569]">{script.summary}</p>
            </div>

            {/* Consistency Bible */}
            <div className="mt-4 rounded-xl border border-cyan-200 bg-cyan-50/60 p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#0891B2]">
                <Lock className="h-3.5 w-3.5" />
                Hồ sơ đồng nhất xuyên suốt (Giữ nguyên từ Cảnh 1 đến Cảnh cuối)
              </div>
              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                <div className="rounded-lg bg-white p-3 shadow-xs">
                  <span className="block font-semibold text-[#1E1B4B]">Nhân vật cố định</span>
                  <p className="mt-1 leading-relaxed text-[#475569]">
                    {script.consistencyBible?.character}
                  </p>
                </div>
                <div className="rounded-lg bg-white p-3 shadow-xs">
                  <span className="block font-semibold text-[#1E1B4B]">Sản phẩm cố định</span>
                  <p className="mt-1 leading-relaxed text-[#475569]">
                    {script.consistencyBible?.product}
                  </p>
                </div>
                <div className="rounded-lg bg-white p-3 shadow-xs">
                  <span className="block font-semibold text-[#1E1B4B]">Phong cách hình ảnh</span>
                  <p className="mt-1 leading-relaxed text-[#475569]">
                    {script.consistencyBible?.visualStyle}
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* BƯỚC 3: DANH SÁCH CẢNH */}
        {script?.scenes?.length > 0 && (
          <section
            ref={scenesRef}
            className="scroll-mt-36 rounded-2xl border border-[#DDD6FE] bg-white p-5 shadow-sm sm:p-7"
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100 text-[#7C3AED]">
                  <Layers className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-[#1E1B4B]">
                    3. Danh sách cảnh ({script.scenes.length} cảnh)
                  </h2>
                  <p className="text-xs text-[#475569]">
                    Mỗi cảnh có sẵn 4 nút: Prompt, Generate, Preview, Regenerate.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isGeneratingAll}
                onClick={() => generateAllScenesInternal()}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#7C3AED] px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#6D28D9] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isGeneratingAll ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Film className="h-4 w-4" />
                )}
                {isGeneratingAll ? 'Đang tạo tất cả cảnh...' : 'Generate All Scenes'}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {script.scenes.map((scene) => {
                const isBusy = Boolean(generatingSceneIds[scene.id]);
                const videoInfo = sceneVideos[scene.id];
                const isSelected = selectedScene?.id === scene.id;

                return (
                  <article
                    key={scene.id}
                    className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                      isSelected
                        ? 'border-[#7C3AED] bg-purple-50/40 shadow-sm'
                        : 'border-[#DDD6FE] bg-[#FAF5FF]/40'
                    }`}
                  >
                    <div>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#1E1B4B]">{scene.title}</h3>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[#7C3AED] shadow-xs">
                          <Clock className="h-3 w-3" />
                          {scene.durationSec}s
                        </span>
                      </div>

                      <dl className="space-y-1.5 text-xs text-[#475569]">
                        <div>
                          <dt className="inline font-semibold text-[#1E1B4B]">Nội dung: </dt>
                          <dd className="inline">{scene.content}</dd>
                        </div>
                        <div>
                          <dt className="inline font-semibold text-[#1E1B4B]">Hành động: </dt>
                          <dd className="inline">{scene.action}</dd>
                        </div>
                        <div className="flex items-start gap-1">
                          <Camera className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0891B2]" />
                          <div>
                            <dt className="inline font-semibold text-[#1E1B4B]">Khung hình: </dt>
                            <dd className="inline">{scene.framing}</dd>
                          </div>
                        </div>
                      </dl>
                    </div>

                    <div className="mt-4 space-y-2 border-t border-[#DDD6FE]/70 pt-3">
                      <div className="flex items-center justify-between text-[11px]">
                        <span
                          className={`font-semibold ${
                            videoInfo?.ready ? 'text-emerald-700' : 'text-[#475569]'
                          }`}
                        >
                          {isBusy
                            ? 'Đang tạo video...'
                            : videoInfo?.ready
                            ? `Đã tạo xong (${videoInfo.generatedAt})`
                            : 'Chưa tạo video'}
                        </span>
                      </div>

                      {/* Exact 4 buttons per scene: Prompt, Generate, Preview, Regenerate */}
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSceneId(scene.id);
                            scrollTo(promptRef);
                          }}
                          className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#DDD6FE] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1E1B4B] transition hover:bg-purple-50"
                        >
                          <Sliders className="h-3.5 w-3.5 text-[#7C3AED]" />
                          Prompt
                        </button>

                        <button
                          type="button"
                          disabled={isBusy || isGeneratingAll}
                          onClick={() => generateSingleScene(scene)}
                          title={`Generate Scene ${scene.id}`}
                          className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#0891B2] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0E7490] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Play className="h-3.5 w-3.5" />
                          )}
                          Generate
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSceneId(scene.id);
                            scrollTo(previewRef);
                          }}
                          className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#DDD6FE] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1E1B4B] transition hover:bg-cyan-50"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#0891B2]" />
                          Preview
                        </button>

                        <button
                          type="button"
                          disabled={isBusy || isGeneratingAll}
                          onClick={() => generateSingleScene(scene)}
                          className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1 rounded-lg border border-purple-200 bg-purple-50 px-2.5 py-1.5 text-xs font-semibold text-[#7C3AED] transition hover:bg-purple-100 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Regenerate
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* BƯỚC 4: PROMPT CHI TIẾT & CHỈNH SỬA RIÊNG TỪNG CẢNH */}
        {selectedScene && (
          <section
            ref={promptRef}
            className="scroll-mt-36 rounded-2xl border border-[#DDD6FE] bg-white p-5 shadow-sm sm:p-7"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100 text-[#7C3AED]">
                  <Sliders className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-[#1E1B4B]">
                    4. Chỉnh sửa Prompt riêng từng cảnh
                  </h2>
                  <p className="text-xs text-[#475569]">
                    Sửa cảnh nào chỉ thay đổi cảnh đó — nhân vật &amp; sản phẩm ở các cảnh khác giữ nguyên.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {script.scenes.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setSelectedSceneId(sc.id)}
                    className={`min-h-[36px] cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold transition ${
                      selectedScene.id === sc.id
                        ? 'bg-[#7C3AED] text-white'
                        : 'bg-[#ECEEF9] text-[#475569] hover:bg-purple-100'
                    }`}
                  >
                    Cảnh {sc.id}
                  </button>
                ))}
              </div>
            </div>

            {/* 9 Structured Elements */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {PROMPT_FIELDS.map((field) => (
                <div key={field.key}>
                  <label className="mb-1 block text-xs font-semibold text-[#475569]">
                    {field.label}
                  </label>
                  <input
                    type="text"
                    value={selectedScene.promptElements?.[field.key] || ''}
                    onChange={(e) =>
                      handleUpdatePromptElement(selectedScene.id, field.key, e.target.value)
                    }
                    className="min-h-[40px] w-full rounded-xl border border-[#DDD6FE] bg-[#FAF5FF]/50 px-3 text-xs text-[#1E1B4B] focus:border-[#7C3AED] focus:bg-white focus:outline-none"
                  />
                </div>
              ))}
            </div>

            <div className="mt-4">
              <label
                htmlFor="full-prompt-editor"
                className="mb-1.5 block text-xs font-semibold text-[#1E1B4B]"
              >
                Prompt hoàn chỉnh gửi tới Gemini (Cảnh {selectedScene.id})
              </label>
              <textarea
                id="full-prompt-editor"
                rows={4}
                value={selectedScene.fullPrompt || ''}
                onChange={(e) => handleUpdateScenePrompt(selectedScene.id, e.target.value)}
                className="w-full rounded-xl border border-[#DDD6FE] bg-[#FAF5FF]/50 p-3 text-xs leading-relaxed text-[#1E1B4B] focus:border-[#7C3AED] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#475569]">
                Mẹo: Chỉnh xong bấm nút bên phải để tạo lại riêng Cảnh {selectedScene.id}.
              </span>
              <button
                type="button"
                disabled={Boolean(generatingSceneIds[selectedScene.id]) || isGeneratingAll}
                onClick={() => generateSingleScene(selectedScene)}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#0891B2] px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0E7490] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {generatingSceneIds[selectedScene.id] ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                Generate Scene {selectedScene.id}
              </button>
            </div>
          </section>
        )}

        {/* BƯỚC 5: XEM TRƯỚC VIDEO */}
        {script?.scenes?.length > 0 && (
          <section
            ref={previewRef}
            className="scroll-mt-36 rounded-2xl border border-[#DDD6FE] bg-white p-5 shadow-sm sm:p-7"
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-100 text-[#0891B2]">
                  <Film className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-[#1E1B4B]">
                    5. Xem trước video ({generatedCount}/{script.scenes.length} cảnh đã tạo)
                  </h2>
                  <p className="text-xs text-[#475569]">
                    Xem từng cảnh, tải về MP4 hoặc bấm Regenerate nếu muốn tạo lại cảnh bất kỳ.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {script.scenes.map((scene) => {
                const videoInfo = sceneVideos[scene.id];
                const isBusy = Boolean(generatingSceneIds[scene.id]);

                return (
                  <div
                    key={scene.id}
                    className="rounded-2xl border border-[#DDD6FE] bg-[#FAF5FF]/50 p-4"
                  >
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#1E1B4B]">
                        Cảnh {scene.id} ({scene.durationSec}s)
                      </span>
                      <div className="flex items-center gap-2">
                        {videoInfo?.videoUrl && (
                          <a
                            href={videoInfo.videoUrl}
                            download={`scene-${scene.id}.mp4`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#DDD6FE] bg-white px-2.5 py-1 text-xs font-semibold text-[#1E1B4B] hover:bg-purple-50"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Tải MP4
                          </a>
                        )}
                        <button
                          type="button"
                          disabled={isBusy || isGeneratingAll}
                          onClick={() => generateSingleScene(scene)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-purple-100 px-2.5 py-1 text-xs font-semibold text-[#7C3AED] hover:bg-purple-200 disabled:opacity-50"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                          Regenerate
                        </button>
                      </div>
                    </div>

                    {isBusy ? (
                      <div className="flex aspect-video w-full flex-col items-center justify-center rounded-xl border border-dashed border-[#DDD6FE] bg-white text-center">
                        <Loader2 className="mb-2 h-7 w-7 animate-spin text-[#7C3AED]" />
                        <p className="text-xs font-semibold text-[#1E1B4B]">
                          Đang tạo video Cảnh {scene.id}...
                        </p>
                        <p className="mt-1 text-[11px] text-[#475569]">
                          Gemini Omni 1.2 Flash đang dựng hình
                        </p>
                      </div>
                    ) : videoInfo?.ready ? (
                      videoInfo.videoUrl ? (
                        <video
                          controls
                          playsInline
                          src={videoInfo.videoUrl}
                          className={`w-full rounded-xl bg-black ${
                            form.aspectRatio === '9:16'
                              ? 'mx-auto aspect-[9/16] max-w-[240px]'
                              : 'aspect-video'
                          }`}
                        />
                      ) : (
                        <DemoVideoPlayer scene={scene} aspectRatio={form.aspectRatio} />
                      )
                    ) : (
                      <div className="flex aspect-video w-full flex-col items-center justify-center rounded-xl border border-dashed border-[#DDD6FE] bg-white p-4 text-center">
                        <Film className="mb-2 h-6 w-6 text-slate-400" />
                        <p className="text-xs text-[#475569]">Chưa có video cho Cảnh {scene.id}</p>
                        <button
                          type="button"
                          onClick={() => generateSingleScene(scene)}
                          className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0891B2] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0E7490]"
                        >
                          <Play className="h-3.5 w-3.5" />
                          Generate Scene {scene.id}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
