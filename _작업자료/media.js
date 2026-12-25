/* 송쌤과학 모션랩 — 움직이는 그림 풀기 · 움직이는 WebP · MP4 저장
   이 프로젝트용으로 쓴 코드입니다(바깥 라이브러리 없음). 브라우저가 가진 기능만 씁니다:
   ImageDecoder(풀기) · canvas.toBlob('image/webp')(WebP 장면) · VideoEncoder(H.264). */
(function (global) {
  'use strict';

  const abortError = () => new DOMException('작업을 취소했어요.', 'AbortError');
  const toBlob = (canvas, type, quality) => new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('장면을 그림으로 바꾸지 못했어요. 크기를 줄여 다시 해 보세요.')), type, quality);
  });
  /* 화질: 'low' · 'mid' · 'high' 또는 0.3~1 사이 숫자(용량 맞추기가 조금씩 낮출 때). */
  const QUALITY = { low: { webp: .68, bpp: .07 }, mid: { webp: .82, bpp: .13 }, high: { webp: .93, bpp: .24 } };

  /* ── 1. 움직이는 GIF · WebP · PNG → 장면 ─────────────────────────────── */
  function animatedType(file) {
    const name = (file.name || '').toLowerCase();
    if (file.type === 'image/gif' || name.endsWith('.gif')) return 'image/gif';
    if (file.type === 'image/webp' || name.endsWith('.webp')) return 'image/webp';
    if (file.type === 'image/png' || file.type === 'image/apng' || /\.a?png$/.test(name)) return 'image/png';
    return file.type || '';
  }

  async function decodeAnimated(file, { signal, onProgress, maxFrames = 600, maxSide = 1280 } = {}) {
    if (typeof ImageDecoder === 'undefined') throw new Error('이 브라우저는 움직이는 그림을 장면으로 풀지 못해요. PC의 Chrome이나 Edge에서 열어 주세요.');
    const type = animatedType(file);
    if (!type || !(await ImageDecoder.isTypeSupported(type))) throw new Error('이 형식의 움직이는 그림은 풀지 못해요. GIF·WebP·PNG를 넣어 주세요.');
    if (signal && signal.aborted) throw abortError();
    const decoder = new ImageDecoder({ data: await file.arrayBuffer(), type });
    let canvas = null;
    try {
      await decoder.tracks.ready;
      await decoder.completed;
      const track = decoder.tracks.selectedTrack;
      if (!track) throw new Error('그림을 읽지 못했어요. 다른 파일로 다시 해 보세요.');
      const all = track.frameCount || 1, total = Math.max(1, Math.min(all, maxFrames));
      const frames = [];
      let context = null;
      for (let i = 0; i < total; i++) {
        if (signal && signal.aborted) throw abortError();
        const { image } = await decoder.decode({ frameIndex: i });
        try {
          if (!canvas) {
            const w = image.displayWidth, h = image.displayHeight, scale = Math.min(1, maxSide / Math.max(w, h));
            canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(w * scale));
            canvas.height = Math.max(1, Math.round(h * scale));
            context = canvas.getContext('2d');
          }
          context.clearRect(0, 0, canvas.width, canvas.height);
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          const delay = Math.max(20, Math.min(60000, Math.round((image.duration || 100000) / 1000)));
          frames.push({ blob: await toBlob(canvas, 'image/png'), delay, width: canvas.width, height: canvas.height });
        } finally { image.close(); }
        if (typeof onProgress === 'function') onProgress({ current: i + 1, total });
      }
      return { frames, total: all, truncated: all > total, animated: all > 1 };
    } finally {
      try { decoder.close(); } catch (_) {}
      if (canvas) canvas.width = canvas.height = 1;
    }
  }

  /* 파일 머리만 보고 「움직이는 그림인가」를 가린다(GIF는 장면이 둘 이상일 때). */
  async function isAnimated(file) {
    const type = animatedType(file);
    const buf = new Uint8Array(await file.arrayBuffer());
    const tag = (p) => String.fromCharCode(buf[p], buf[p + 1], buf[p + 2], buf[p + 3]);
    if (type === 'image/gif') return true;
    if (type === 'image/webp') {
      for (let i = 12; i + 8 <= buf.length;) {
        const id = tag(i);
        if (id === 'ANIM' || id === 'ANMF') return true;
        const n = (buf[i + 4] | buf[i + 5] << 8 | buf[i + 6] << 16 | buf[i + 7] << 24) >>> 0;
        i += 8 + n + (n & 1);
      }
    }
    if (type === 'image/png') {
      for (let i = 8; i + 12 <= buf.length;) {
        const n = ((buf[i] << 24) | (buf[i + 1] << 16) | (buf[i + 2] << 8) | buf[i + 3]) >>> 0;
        const id = tag(i + 4);
        if (id === 'acTL') return true;
        if (id === 'IDAT') return false;
        i += 12 + n;
      }
    }
    return false;
  }

  /* ── 2. 움직이는 WebP ────────────────────────────────────────────────
     장면마다 브라우저가 만든 WebP 한 장에서 그림 덩어리(ALPH · VP8 · VP8L)를 꺼내
     RIFF/WEBP 안의 VP8X + ANIM + ANMF…로 다시 묶는다. */
  function webpFrameData(buffer) {
    const u = new Uint8Array(buffer), view = new DataView(buffer);
    const tag = (p) => String.fromCharCode(u[p], u[p + 1], u[p + 2], u[p + 3]);
    if (u.length < 20 || tag(0) !== 'RIFF' || tag(8) !== 'WEBP') throw new Error('WebP 장면을 만들지 못했어요. GIF나 MP4로 저장해 주세요.');
    const parts = [];
    let alpha = false, size = 0;
    for (let p = 12; p + 8 <= u.length;) {
      const id = tag(p), n = view.getUint32(p + 4, true), end = p + 8 + n;
      if (end > u.length) break;
      if (id === 'ALPH' || id === 'VP8 ' || id === 'VP8L') {
        if (id === 'ALPH') alpha = true;
        if (id === 'VP8L' && n >= 5 && (u[p + 8 + 4] & 0x10)) alpha = true;
        const chunk = new Uint8Array(8 + n + (n & 1));
        chunk.set(u.subarray(p, end));
        parts.push(chunk); size += chunk.length;
      }
      p = end + (n & 1);
    }
    if (!parts.length) throw new Error('WebP 장면을 만들지 못했어요. GIF나 MP4로 저장해 주세요.');
    const data = new Uint8Array(size);
    let offset = 0;
    for (const part of parts) { data.set(part, offset); offset += part.length; }
    return { data, alpha };
  }

  class WebPAnim {
    constructor({ width, height, loop = 0, quality = 'mid' } = {}) {
      this.width = width; this.height = height;
      this.loop = Math.max(0, Math.min(65535, loop | 0));
      this.quality = typeof quality === 'number' && Number.isFinite(quality) ? Math.max(.3, Math.min(1, quality)) : (QUALITY[quality] || QUALITY.mid).webp;
      this.parts = []; this.alpha = false; this.frameCount = 0; this.duration = 0;
    }
    async add(canvas, delay) {
      if (canvas.width !== this.width || canvas.height !== this.height) throw new Error('장면 크기가 서로 달라요.');
      const blob = await toBlob(canvas, 'image/webp', this.quality);
      if (blob.type !== 'image/webp') throw new Error('이 브라우저는 WebP로 저장하지 못해요. GIF나 MP4로 저장해 주세요.');
      const frame = webpFrameData(await blob.arrayBuffer());
      const ms = Math.max(1, Math.min(0xFFFFFF, Math.round(delay)));
      const head = new Uint8Array(24), view = new DataView(head.buffer);
      head.set([65, 78, 77, 70]);                                  // 'ANMF'
      view.setUint32(4, 16 + frame.data.length, true);
      const put24 = (at, value) => { head[at] = value & 255; head[at + 1] = value >> 8 & 255; head[at + 2] = value >> 16 & 255; };
      put24(8, 0); put24(11, 0);                                   // 놓는 자리(왼쪽 위)
      put24(14, this.width - 1); put24(17, this.height - 1);
      put24(20, ms);
      head[23] = 2;                                                // 섞지 않고 덮어쓰기, 지우지 않기
      this.parts.push(head, frame.data);
      if (frame.alpha) this.alpha = true;
      this.frameCount++; this.duration += ms;
    }
    finish() {
      if (!this.frameCount) throw new Error('저장할 장면이 없어요.');
      const vp8x = new Uint8Array(18), anim = new Uint8Array(14);
      vp8x.set([86, 80, 56, 88, 10, 0, 0, 0, 0x02 | (this.alpha ? 0x10 : 0), 0, 0, 0]);
      const w = this.width - 1, h = this.height - 1;
      vp8x.set([w & 255, w >> 8 & 255, w >> 16 & 255, h & 255, h >> 8 & 255, h >> 16 & 255], 12);
      anim.set([65, 78, 73, 77, 6, 0, 0, 0, 0, 0, 0, 0, this.loop & 255, this.loop >> 8 & 255]);
      let body = 4 + vp8x.length + anim.length;
      for (const part of this.parts) body += part.length;
      const riff = new Uint8Array(12);
      riff.set([82, 73, 70, 70]); new DataView(riff.buffer).setUint32(4, body, true); riff.set([87, 69, 66, 80], 8);
      const blob = new Blob([riff, vp8x, anim, ...this.parts], { type: 'image/webp' });
      this.parts = [];
      return { blob, width: this.width, height: this.height, frameCount: this.frameCount, duration: this.duration };
    }
  }

  /* ── 3. MP4(H.264) ───────────────────────────────────────────────────
     VideoEncoder가 내는 조각을 ISO BMFF 상자(ftyp · mdat · moov)에 차례로 담는다. 장면마다 길이가 달라도 된다. */
  const u32 = (n) => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255];
  const u16 = (n) => [n >>> 8 & 255, n & 255];
  const chars = (s) => Array.from(s, c => c.charCodeAt(0));
  function join(list) {
    let size = 0;
    for (const item of list) size += item.length;
    const out = new Uint8Array(size);
    let at = 0;
    for (const item of list) { out.set(item, at); at += item.length; }
    return out;
  }
  const box = (type, ...payload) => { const body = join(payload); return join([u32(8 + body.length), chars(type), body]); };
  const full = (type, version, flags, ...payload) => box(type, [version, flags >> 16 & 255, flags >> 8 & 255, flags & 255], ...payload);
  const MATRIX = [...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x40000000)];

  function buildMp4({ width, height, samples, description }) {
    const timescale = 1000;
    const total = samples.reduce((sum, s) => sum + s.duration, 0);
    const ftyp = box('ftyp', chars('isom'), u32(512), chars('isomiso2avc1mp41'));
    const mdatSize = 8 + samples.reduce((sum, s) => sum + s.data.length, 0);
    const stts = [];
    for (const s of samples) {
      const last = stts[stts.length - 1];
      if (last && last[1] === s.duration) last[0]++; else stts.push([1, s.duration]);
    }
    const keys = samples.map((s, i) => s.key ? i + 1 : 0).filter(Boolean);
    const avc1 = box('avc1', [0, 0, 0, 0, 0, 0], u16(1), u16(0), u16(0), u32(0), u32(0), u32(0), u16(width), u16(height),
      u32(0x480000), u32(0x480000), u32(0), u16(1), new Uint8Array(32), u16(24), [255, 255], box('avcC', description));
    const stbl = box('stbl',
      full('stsd', 0, 0, u32(1), avc1),
      full('stts', 0, 0, u32(stts.length), ...stts.map(([count, delta]) => [...u32(count), ...u32(delta)])),
      full('stss', 0, 0, u32(keys.length), ...keys.map(u32)),
      full('stsc', 0, 0, u32(1), u32(1), u32(samples.length), u32(1)),
      full('stsz', 0, 0, u32(0), u32(samples.length), ...samples.map(s => u32(s.data.length))),
      full('stco', 0, 0, u32(1), u32(ftyp.length + 8)));
    const minf = box('minf', full('vmhd', 0, 1, u16(0), u16(0), u16(0), u16(0)),
      box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), stbl);
    const mdia = box('mdia', full('mdhd', 0, 0, u32(0), u32(0), u32(timescale), u32(total), u16(0x55c4), u16(0)),
      full('hdlr', 0, 0, u32(0), chars('vide'), u32(0), u32(0), u32(0), chars('VideoHandler'), [0]), minf);
    const trak = box('trak', full('tkhd', 0, 3, u32(0), u32(0), u32(1), u32(0), u32(total), u32(0), u32(0), u16(0), u16(0), u16(0), u16(0),
      MATRIX, u32(width << 16), u32(height << 16)), mdia);
    const moov = box('moov', full('mvhd', 0, 0, u32(0), u32(0), u32(timescale), u32(total), u32(0x10000), u16(0x100), u16(0), u32(0), u32(0),
      MATRIX, u32(0), u32(0), u32(0), u32(0), u32(0), u32(0), u32(2)), trak);
    return new Blob([ftyp, new Uint8Array([...u32(mdatSize), ...chars('mdat')]), ...samples.map(s => s.data), moov], { type: 'video/mp4' });
  }

  async function pickAvcConfig(width, height, bitrate, framerate) {
    for (const hardwareAcceleration of ['prefer-software', 'no-preference']) {
      for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.42001f']) {
        const config = { codec, width, height, bitrate, framerate, hardwareAcceleration, latencyMode: 'quality', avc: { format: 'avc' } };
        try { if ((await VideoEncoder.isConfigSupported(config)).supported) return config; } catch (_) {}
      }
    }
    return null;
  }

  class Mp4Video {
    static supported() { return typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined'; }
    static async create({ width, height, quality = 'mid', fps = 10, bitrate: wanted = 0 } = {}) {
      if (!Mp4Video.supported()) throw new Error('이 브라우저는 MP4로 저장하지 못해요. PC의 Chrome이나 Edge에서 열거나 GIF로 저장해 주세요.');
      const w = width - (width & 1), h = height - (height & 1);
      if (w < 16 || h < 16) throw new Error('MP4는 가로·세로가 16 px보다 커야 해요.');
      const rate = Math.max(2, Math.min(30, Math.round(fps)));
      const bitrate = wanted > 0 ? Math.round(Math.max(80000, Math.min(20000000, wanted)))
        : Math.round(Math.max(400000, Math.min(20000000, w * h * rate * (QUALITY[quality] || QUALITY.mid).bpp)));
      const config = await pickAvcConfig(w, h, bitrate, rate);
      if (!config) throw new Error('이 컴퓨터에서는 MP4를 만들 수 없어요. GIF나 WebP로 저장해 주세요.');
      const self = new Mp4Video();
      Object.assign(self, { width: w, height: h, samples: [], durations: [], description: null, failure: null, clock: 0, count: 0, pad: null });
      self.encoder = new VideoEncoder({
        output: (chunk, meta) => {
          const desc = meta && meta.decoderConfig && meta.decoderConfig.description;
          if (desc && !self.description) self.description = new Uint8Array(desc instanceof ArrayBuffer ? desc.slice(0) : desc.buffer.slice(desc.byteOffset, desc.byteOffset + desc.byteLength));
          const data = new Uint8Array(chunk.byteLength);
          chunk.copyTo(data);
          self.samples.push({ data, timestamp: chunk.timestamp, key: chunk.type === 'key' });
        },
        error: (error) => { self.failure = error; }
      });
      self.encoder.configure(config);
      return self;
    }
    async add(canvas, delay) {
      if (this.failure) throw this.failure;
      let source = canvas;
      if (canvas.width !== this.width || canvas.height !== this.height) {
        if (!this.pad) { this.pad = document.createElement('canvas'); this.pad.width = this.width; this.pad.height = this.height; }
        this.pad.getContext('2d').drawImage(canvas, 0, 0);
        source = this.pad;
      }
      const ms = Math.max(1, Math.round(delay));
      const frame = new VideoFrame(source, { timestamp: this.clock * 1000, duration: ms * 1000 });
      try { this.encoder.encode(frame, { keyFrame: this.count % 30 === 0 }); } finally { frame.close(); }
      this.durations.push(ms); this.clock += ms; this.count++;
      if (this.encoder.encodeQueueSize > 4) await new Promise(resolve => this.encoder.addEventListener('dequeue', resolve, { once: true }));
    }
    async finish() {
      try {
        await this.encoder.flush();
        if (this.failure) throw this.failure;
        if (!this.samples.length || !this.description) throw new Error('MP4 장면을 만들지 못했어요. GIF나 WebP로 저장해 주세요.');
        for (let i = 1; i < this.samples.length; i++) {
          if (this.samples[i].timestamp <= this.samples[i - 1].timestamp) throw new Error('MP4 장면 순서를 맞추지 못했어요. GIF나 WebP로 저장해 주세요.');
        }
        const samples = this.samples.map((s, i) => ({
          data: s.data, key: s.key,
          duration: this.samples.length === this.count ? this.durations[i]
            : Math.max(1, Math.round(((i + 1 < this.samples.length ? this.samples[i + 1].timestamp : this.clock * 1000) - s.timestamp) / 1000))
        }));
        const blob = buildMp4({ width: this.width, height: this.height, samples, description: this.description });
        return { blob, width: this.width, height: this.height, frameCount: samples.length, duration: samples.reduce((sum, s) => sum + s.duration, 0) };
      } finally { this.close(); }
    }
    close() {
      try { if (this.encoder && this.encoder.state !== 'closed') this.encoder.close(); } catch (_) {}
      if (this.pad) this.pad.width = this.pad.height = 1;
      this.samples = [];
    }
  }

  global.MotionMedia = { decodeAnimated, isAnimated, animatedType, WebPAnim, Mp4Video };
})(window);
