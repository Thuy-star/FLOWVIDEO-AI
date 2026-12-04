import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;
const MEDIA_DIR = path.join(__dirname, 'generated_videos');

if (!fs.existsSync(MEDIA_DIR)) {
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
}

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/media', express.static(MEDIA_DIR));

const DIST_DIR = path.join(__dirname, 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
}

function getApiKey(reqKey) {
  const key = (reqKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  return key;
}

function clampDuration(sec) {
  const n = Math.round(Number(sec) || 6);
  return Math.max(3, Math.min(15, n));
}

function buildDemoScript({ idea, videoType, style, duration, aspectRatio, sceneCount, language }) {
  const count = Math.max(2, Math.min(8, Number(sceneCount) || 4));
  const totalSec = Number(duration) || 24;
  const perScene = clampDuration(Math.round(totalSec / count));
  const cleanIdea = (idea || 'Giới thiệu sản phẩm cà phê rang xay thủ công').trim();

  const characterDesc =
    'Minh Anh, 26-year-old Vietnamese woman with shoulder-length straight dark brown hair, warm natural makeup, wearing a cream linen blazer over a white crewneck t-shirt and minimal gold hoop earrings';
  const productDesc =
    'A matte forest-green ceramic pour-over coffee dripper set with a minimalist gold-foil brand emblem and a clear borosilicate glass carafe';

  const templates = [
    {
      title: 'Mở đầu thu hút (Hook)',
      content: `Mở đầu bằng không khí buổi sáng dịu nhẹ gắn với ý tưởng: "${cleanIdea}".`,
      action: 'Nhân vật mỉm cười, bước vào không gian tràn ngập ánh nắng và cầm sản phẩm trên tay.',
      framing: 'Trung cảnh (Medium Shot), đặt nhân vật và sản phẩm ở vị trí 1/3 khung hình.',
      setting: 'Sunlit modern minimalist studio apartment with warm wooden table and soft indoor plants',
      cameraAngle: 'Eye-level medium shot',
      cameraMovement: 'Smooth slow push-in dolly shot',
      lighting: 'Warm golden hour morning sunlight streaming through sheer curtains, soft rim light',
      audio: 'Gentle acoustic guitar melody, soft morning ambiance, crisp natural voiceover',
    },
    {
      title: 'Giới thiệu chi tiết',
      content: `Khám phá điểm nổi bật và giá trị cốt lõi của "${cleanIdea}".`,
      action: 'Nhân vật thao tác nhẹ nhàng với sản phẩm, ánh mắt tập trung và hài lòng.',
      framing: 'Cận cảnh (Close-up) tập trung vào chi tiết sản phẩm và đôi tay nhân vật.',
      setting: 'Clean wooden countertop inside the same sunlit minimalist studio apartment',
      cameraAngle: '45-degree close-up angle',
      cameraMovement: 'Slow orbital arc around the product',
      lighting: 'Soft diffused natural window light highlighting textures and subtle reflections',
      audio: 'Subtle crisp ASMR pouring and handling sounds, warm background underscore',
    },
    {
      title: 'Trải nghiệm thực tế',
      content: `Cho thấy cảm xúc chân thật khi sử dụng trong đời sống hàng ngày.`,
      action: 'Nhân vật thưởng thức thành quả, gật đầu hài lòng với biểu cảm tự nhiên.',
      framing: 'Trung cận (Medium Close-up) lấy trọn biểu cảm khuôn mặt và sản phẩm.',
      setting: 'Cozy seating corner by a large window in the same minimalist apartment',
      cameraAngle: 'Slightly low eye-level angle',
      cameraMovement: 'Gentle handheld breathing motion for authenticity',
      lighting: 'Warm golden key light with soft fill shadows, cinematic shallow depth of field',
      audio: 'Uplifting warm piano chords, soft sigh of satisfaction, clear narration',
    },
    {
      title: 'Kết thúc & Kêu gọi hành động',
      content: `Thông điệp đọng lại và lời mời trải nghiệm cho "${cleanIdea}".`,
      action: 'Nhân vật đặt sản phẩm ngay ngắn trên bàn, nhìn thẳng ống kính và mỉm cười.',
      framing: 'Toàn cảnh cân đối (Balanced Medium-Wide Shot) chừa khoảng trống cho chữ.',
      setting: 'Sunlit modern minimalist studio table with clean background bokeh',
      cameraAngle: 'Eye-level centered composition',
      cameraMovement: 'Slow pull-back reveal',
      lighting: 'Bright, airy, balanced studio-natural daylight',
      audio: 'Warm musical resolution chime, confident friendly closing voiceover',
    },
  ];

  const scenes = Array.from({ length: count }, (_, idx) => {
    const tpl = templates[idx % templates.length];
    const promptElements = {
      character: `${characterDesc}. Product: ${productDesc}.`,
      action: tpl.action,
      setting: tpl.setting,
      cameraAngle: tpl.cameraAngle,
      cameraMovement: tpl.cameraMovement,
      lighting: tpl.lighting,
      visualQuality: '4K ultra-detailed, photorealistic, sharp focus, natural skin texture, 24fps',
      cinematicStyle: `${style || 'Cinematic'}, ${videoType || 'Commercial'}, aspect ratio ${aspectRatio || '16:9'}`,
      audio: tpl.audio,
    };
    const fullPrompt = [
      `[${promptElements.cinematicStyle}]`,
      `Subject & Consistency: ${promptElements.character}`,
      `Action: ${promptElements.action}`,
      `Setting: ${promptElements.setting}.`,
      `Camera: ${promptElements.cameraAngle}, ${promptElements.cameraMovement}.`,
      `Lighting: ${promptElements.lighting}.`,
      `Quality: ${promptElements.visualQuality}.`,
      `Audio: ${promptElements.audio}.`,
    ].join(' ');

    return {
      id: idx + 1,
      durationSec: perScene,
      title: `Cảnh ${idx + 1}: ${tpl.title}`,
      content: tpl.content,
      action: tpl.action,
      framing: tpl.framing,
      promptElements,
      fullPrompt,
    };
  });

  return {
    title: `Kịch bản Video: ${cleanIdea}`,
    summary: `Video ${videoType || 'Quảng cáo'} phong cách ${style || 'Điện ảnh'} (${language || 'Tiếng Việt'}), gồm ${count} cảnh, giữ nguyên ngoại hình nhân vật và sản phẩm xuyên suốt.`,
    consistencyBible: {
      character: characterDesc,
      product: productDesc,
      visualStyle: `${style || 'Điện ảnh'} — Ánh sáng tự nhiên ấm áp, tông màu kem và xanh rừng, độ nét 4K`,
    },
    scenes,
  };
}

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    hasServerKey: Boolean(getApiKey()),
    models: {
      script: 'gemini-4-hydrogen',
      video: 'gemini-omni-1.2-flash',
    },
  });
});

app.post('/api/generate-script', async (req, res) => {
  try {
    const {
      idea,
      videoType = 'Quảng cáo / Giới thiệu',
      style = 'Điện ảnh (Cinematic)',
      duration = 24,
      aspectRatio = '16:9',
      sceneCount = 4,
      language = 'Tiếng Việt',
      apiKey,
      demoMode = false,
    } = req.body || {};

    if (!idea || !idea.trim()) {
      return res.status(400).json({ error: 'Vui lòng nhập ý tưởng video trước.' });
    }

    if (demoMode) {
      return res.json({
        mode: 'demo',
        script: buildDemoScript({ idea, videoType, style, duration, aspectRatio, sceneCount, language }),
      });
    }

    const resolvedKey = getApiKey(apiKey);
    if (!resolvedKey) {
      return res.status(401).json({
        error: 'Chưa có Gemini API Key. Hãy nhập API Key ở thanh trên hoặc bật Chế độ Dùng thử (Demo).',
      });
    }

    const ai = new GoogleGenAI({ apiKey: resolvedKey });
    const count = Math.max(1, Math.min(8, Number(sceneCount) || 4));
    const targetDuration = Number(duration) || 24;

    const systemInstruction = `Bạn là đạo diễn và biên kịch video AI chuyên nghiệp.
Nhiệm vụ: Từ ý tưởng ngắn của người dùng, hãy viết kịch bản hoàn chỉnh, chia thành đúng ${count} cảnh, và tạo prompt chi tiết cho từng cảnh để đưa vào mô hình tạo video Gemini Omni 1.2 Flash.

QUY TẮC SỐNG CÒN:
1. Tạo "consistencyBible" mô tả CỐ ĐỊNH, CỰC KỲ CHI TIẾT ngoại hình nhân vật chính (tuổi, khuôn mặt, kiểu tóc, màu tóc, trang phục, phụ kiện) và sản phẩm (màu sắc, chất liệu, hình dáng, logo) bằng tiếng Anh.
2. MỌI CẢNH từ Cảnh 1 đến Cảnh ${count} PHẢI giữ nguyên 100% mô tả nhân vật và sản phẩm từ "consistencyBible", KHÔNG được thay đổi quần áo, kiểu tóc, màu sắc hay hình dáng sản phẩm.
3. Mỗi cảnh phải có:
   - durationSec: số nguyên từ 3 đến 15 (tổng các cảnh gần bằng ${targetDuration} giây).
   - title, content, action, framing viết bằng ${language} rõ ràng, dễ hiểu cho người không rành công nghệ.
   - promptElements: 9 yếu tố chi tiết bằng tiếng Anh (character, action, setting, cameraAngle, cameraMovement, lighting, visualQuality, cinematicStyle, audio).
   - fullPrompt: đoạn prompt tiếng Anh hoàn chỉnh kết hợp cả 9 yếu tố và mô tả đồng nhất nhân vật/sản phẩm.`;

    const userPrompt = `Ý tưởng video: "${idea.trim()}"
- Loại video: ${videoType}
- Phong cách: ${style}
- Tổng thời lượng mong muốn: ${targetDuration} giây
- Tỷ lệ khung hình: ${aspectRatio}
- Số cảnh: ${count}
- Ngôn ngữ nội dung kịch bản: ${language}`;

    const schema = {
      type: 'object',
      properties: {
        title: { type: 'string' },
        summary: { type: 'string' },
        consistencyBible: {
          type: 'object',
          properties: {
            character: { type: 'string' },
            product: { type: 'string' },
            visualStyle: { type: 'string' },
          },
          required: ['character', 'product', 'visualStyle'],
        },
        scenes: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'integer' },
              durationSec: { type: 'integer' },
              title: { type: 'string' },
              content: { type: 'string' },
              action: { type: 'string' },
              framing: { type: 'string' },
              promptElements: {
                type: 'object',
                properties: {
                  character: { type: 'string' },
                  action: { type: 'string' },
                  setting: { type: 'string' },
                  cameraAngle: { type: 'string' },
                  cameraMovement: { type: 'string' },
                  lighting: { type: 'string' },
                  visualQuality: { type: 'string' },
                  cinematicStyle: { type: 'string' },
                  audio: { type: 'string' },
                },
                required: [
                  'character',
                  'action',
                  'setting',
                  'cameraAngle',
                  'cameraMovement',
                  'lighting',
                  'visualQuality',
                  'cinematicStyle',
                  'audio',
                ],
              },
              fullPrompt: { type: 'string' },
            },
            required: ['id', 'durationSec', 'title', 'content', 'action', 'framing', 'promptElements', 'fullPrompt'],
          },
        },
      },
      required: ['title', 'summary', 'consistencyBible', 'scenes'],
    };

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction: systemInstruction,
      input: userPrompt,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
    });

    const rawText = interaction.output_text;
    if (!rawText) {
      throw new Error('Gemini không trả về nội dung kịch bản.');
    }

    const parsed = JSON.parse(rawText);
    if (Array.isArray(parsed.scenes)) {
      parsed.scenes = parsed.scenes.map((scene, index) => ({
        ...scene,
        id: index + 1,
        durationSec: clampDuration(scene.durationSec),
      }));
    }

    res.json({ mode: 'gemini', script: parsed });
  } catch (err) {
    console.error('generate-script error:', err);
    res.status(500).json({
      error: err?.message || 'Không thể tạo kịch bản bằng Gemini. Vui lòng kiểm tra API Key và thử lại.',
    });
  }
});

app.post('/api/generate-video', async (req, res) => {
  try {
    const {
      sceneId,
      prompt,
      durationSec = 6,
      aspectRatio = '16:9',
      resolution = '720p',
      apiKey,
      demoMode = false,
    } = req.body || {};

    if (!prompt || !prompt.trim()) {
      return res.status(400).json({ error: 'Prompt của cảnh đang trống.' });
    }

    if (demoMode) {
      await new Promise((r) => setTimeout(r, 900));
      return res.json({
        mode: 'demo',
        sceneId,
        videoUrl: null,
        isDemoPreview: true,
        message: 'Đã tạo bản xem trước mô phỏng (Demo Mode). Nhập Gemini API Key thật để xuất file MP4 từ Gemini Omni 1.2 Flash.',
      });
    }

    const resolvedKey = getApiKey(apiKey);
    if (!resolvedKey) {
      return res.status(401).json({
        error: 'Chưa có Gemini API Key. Hãy nhập API Key ở thanh trên hoặc bật Chế độ Dùng thử (Demo).',
      });
    }

    const ai = new GoogleGenAI({ apiKey: resolvedKey });
    const safeDuration = clampDuration(durationSec);
    const safeRatio = aspectRatio === '9:16' ? '9:16' : '16:9';

    const interaction = await ai.interactions.create({
      model: 'gemini-omni-1.2-flash',
      input: [{ type: 'text', text: prompt.trim() }],
      response_format: {
        type: 'video',
        delivery: 'uri',
        aspect_ratio: safeRatio,
        duration: `${safeDuration}s`,
        resolution: resolution || '720p',
      },
    });

    const outputVideo = interaction.output_video;
    if (!outputVideo || !outputVideo.uri) {
      throw new Error('Gemini Omni 1.2 Flash không trả về video URI.');
    }

    const filename = `scene-${sceneId || 1}-${Date.now()}.mp4`;
    const filePath = path.join(MEDIA_DIR, filename);

    // Download via fetch using Gemini API key header
    const downloadUrl = outputVideo.uri.includes('?')
      ? `${outputVideo.uri}&key=${encodeURIComponent(resolvedKey)}`
      : `${outputVideo.uri}?key=${encodeURIComponent(resolvedKey)}`;

    const videoResp = await fetch(downloadUrl, {
      headers: { 'x-goog-api-key': resolvedKey },
    });

    if (!videoResp.ok) {
      throw new Error(`Không thể tải video về máy (HTTP ${videoResp.status}).`);
    }

    const arrayBuffer = await videoResp.arrayBuffer();
    fs.writeFileSync(filePath, Buffer.from(arrayBuffer));

    res.json({
      mode: 'gemini',
      sceneId,
      interactionId: interaction.id,
      videoUrl: `/media/${filename}`,
      isDemoPreview: false,
    });
  } catch (err) {
    console.error('generate-video error:', err);
    res.status(500).json({
      error: err?.message || 'Lỗi khi tạo video với Gemini Omni 1.2 Flash.',
    });
  }
});

app.listen(PORT, () => {
  console.log(`FlowVideo AI backend running on http://localhost:${PORT}`);
});
