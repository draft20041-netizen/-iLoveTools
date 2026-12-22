import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import { Camera, CameraOff, Copy, Download, UploadCloud } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { copyText, downloadBlob } from '../utils/format';

function QrGeneratorWorkspace({ mode }: { mode: string }) {
  const { trackToolUsage } = useApp();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [text, setText] = useState(
    mode === 'url-qr-generator'
      ? 'https://ilovetools.thardstudio.com'
      : mode === 'text-qr-generator'
        ? 'Hello from iLoveTools!'
        : 'https://ilovetools.thardstudio.com'
  );
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPass, setWifiPass] = useState('');
  const [wifiEnc, setWifiEnc] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [wifiHidden, setWifiHidden] = useState(false);

  const [emailTo, setEmailTo] = useState('hello@thardstudio.com');
  const [emailSubj, setEmailSubj] = useState('');
  const [emailBody, setEmailBody] = useState('');

  const [phoneMode, setPhoneMode] = useState<'tel' | 'sms'>('tel');
  const [phoneNum, setPhoneNum] = useState('');
  const [smsBody, setSmsBody] = useState('');

  const [fgColor, setFgColor] = useState('#111827');
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [size, setSize] = useState(320);
  const [margin, setMargin] = useState(2);
  const [ecc, setEcc] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [logoUrl, setLogoUrl] = useState('');

  const getPayload = (): string => {
    if (mode === 'wifi-qr-generator') {
      const esc = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');
      return `WIFI:T:${wifiEnc};S:${esc(wifiSsid || 'GuestWiFi')};P:${esc(wifiPass)};H:${wifiHidden ? 'true' : 'false'};;`;
    }
    if (mode === 'email-qr-generator') {
      const params = new URLSearchParams();
      if (emailSubj) params.set('subject', emailSubj);
      if (emailBody) params.set('body', emailBody);
      const qs = params.toString();
      return `mailto:${emailTo}${qs ? `?${qs}` : ''}`;
    }
    if (mode === 'phone-qr-generator') {
      if (phoneMode === 'sms') return `SMSTO:${phoneNum}:${smsBody}`;
      return `tel:${phoneNum}`;
    }
    return text.trim() || 'https://ilovetools.thardstudio.com';
  };

  const payload = getPayload();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    QRCode.toCanvas(
      canvas,
      payload,
      {
        width: size,
        margin,
        errorCorrectionLevel: logoUrl ? 'H' : ecc,
        color: { dark: fgColor, light: bgColor },
      },
      (err) => {
        if (err || !logoUrl) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const img = new Image();
        img.onload = () => {
          const logoSize = Math.round(size * 0.2);
          const x = Math.round((size - logoSize) / 2);
          const y = Math.round((size - logoSize) / 2);
          ctx.fillStyle = bgColor;
          ctx.fillRect(x - 6, y - 6, logoSize + 12, logoSize + 12);
          ctx.drawImage(img, x, y, logoSize, logoSize);
        };
        img.src = logoUrl;
      }
    );
  }, [payload, size, margin, ecc, fgColor, bgColor, logoUrl]);

  const downloadPng = () => {
    const c = canvasRef.current;
    if (!c) return;
    c.toBlob((blob) => {
      if (!blob) return;
      downloadBlob(blob, `${mode}.png`);
      trackToolUsage({ toolId: mode, category: 'qr', filesCount: 1, bytesIn: payload.length, bytesOut: blob.size });
    }, 'image/png');
  };

  const downloadSvg = async () => {
    const svg = await QRCode.toString(payload, {
      type: 'svg',
      width: size,
      margin,
      errorCorrectionLevel: ecc,
      color: { dark: fgColor, light: bgColor },
    });
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    downloadBlob(blob, `${mode}.svg`);
    trackToolUsage({ toolId: mode, category: 'qr', filesCount: 1, bytesIn: payload.length, bytesOut: blob.size });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-8 items-start">
      <div className="space-y-5">
        {mode === 'wifi-qr-generator' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="text-sm sm:col-span-2">
              <span className="block font-medium mb-1">Network Name (SSID)</span>
              <input type="text" value={wifiSsid} onChange={(e) => setWifiSsid(e.target.value)} placeholder="Home Wi-Fi" className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2" />
            </label>
            <label className="text-sm">
              <span className="block font-medium mb-1">Password</span>
              <input type="text" value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} placeholder="Enter Wi-Fi password" className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2" />
            </label>
            <label className="text-sm">
              <span className="block font-medium mb-1">Security</span>
              <select value={wifiEnc} onChange={(e) => setWifiEnc(e.target.value as 'WPA' | 'WEP' | 'nopass')} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
                <option value="WPA">WPA / WPA2 / WPA3</option>
                <option value="WEP">WEP</option>
                <option value="nopass">None (Open)</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" checked={wifiHidden} onChange={(e) => setWifiHidden(e.target.checked)} className="rounded accent-blue-600" />
              Hidden network
            </label>
          </div>
        ) : mode === 'email-qr-generator' ? (
          <div className="space-y-4">
            <label className="block text-sm">
              <span className="block font-medium mb-1">Recipient email</span>
              <input type="email" value={emailTo} onChange={(e) => setEmailTo(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2" />
            </label>
            <label className="block text-sm">
              <span className="block font-medium mb-1">Subject</span>
              <input type="text" value={emailSubj} onChange={(e) => setEmailSubj(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2" />
            </label>
            <label className="block text-sm">
              <span className="block font-medium mb-1">Message</span>
              <textarea rows={3} value={emailBody} onChange={(e) => setEmailBody(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2" />
            </label>
          </div>
        ) : mode === 'phone-qr-generator' ? (
          <div className="space-y-4">
            <div className="flex gap-2 p-1 rounded-lg bg-[#F1F5F9] dark:bg-slate-800 w-fit">
              <button type="button" onClick={() => setPhoneMode('tel')} className={`px-3 py-1.5 text-xs font-semibold rounded-md ${phoneMode === 'tel' ? 'bg-white dark:bg-slate-900 shadow-xs' : 'text-[#64748B]'}`}>Voice Call</button>
              <button type="button" onClick={() => setPhoneMode('sms')} className={`px-3 py-1.5 text-xs font-semibold rounded-md ${phoneMode === 'sms' ? 'bg-white dark:bg-slate-900 shadow-xs' : 'text-[#64748B]'}`}>SMS Message</button>
            </div>
            <label className="block text-sm">
              <span className="block font-medium mb-1">Phone number (include country code)</span>
              <input type="tel" value={phoneNum} onChange={(e) => setPhoneNum(e.target.value)} placeholder="+1 555 010 2030" className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2" />
            </label>
            {phoneMode === 'sms' && (
              <label className="block text-sm">
                <span className="block font-medium mb-1">SMS message</span>
                <textarea rows={3} value={smsBody} onChange={(e) => setSmsBody(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2" />
              </label>
            )}
          </div>
        ) : (
          <label className="block text-sm">
            <span className="block font-medium mb-1">{mode === 'url-qr-generator' ? 'Website URL' : 'Text or URL content'}</span>
            <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm" />
          </label>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
          <label className="text-sm">
            <span className="block font-medium mb-1">Foreground</span>
            <div className="flex items-center gap-2">
              <input type="color" value={fgColor} onChange={(e) => setFgColor(e.target.value)} className="h-9 w-12 rounded border border-[#E2E8F0] cursor-pointer" />
              <span className="text-xs font-mono">{fgColor}</span>
            </div>
          </label>
          <label className="text-sm">
            <span className="block font-medium mb-1">Background</span>
            <div className="flex items-center gap-2">
              <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-9 w-12 rounded border border-[#E2E8F0] cursor-pointer" />
              <span className="text-xs font-mono">{bgColor}</span>
            </div>
          </label>
          <label className="text-sm">
            <span className="block font-medium mb-1">Error correction</span>
            <select value={ecc} onChange={(e) => setEcc(e.target.value as 'L' | 'M' | 'Q' | 'H')} className="w-full rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2">
              <option value="L">Low (7%)</option>
              <option value="M">Medium (15%)</option>
              <option value="Q">Quartile (25%)</option>
              <option value="H">High (30%)</option>
            </select>
          </label>
          <label className="text-sm">
            <span className="block font-medium mb-1">Size ({size}px)</span>
            <input type="range" min={160} max={800} step={20} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-full accent-blue-600 mt-2" />
          </label>
          <label className="text-sm">
            <span className="block font-medium mb-1">Quiet margin ({margin})</span>
            <input type="range" min={0} max={6} value={margin} onChange={(e) => setMargin(Number(e.target.value))} className="w-full accent-blue-600 mt-2" />
          </label>
          <label className="text-sm">
            <span className="block font-medium mb-1">Center logo (optional)</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const reader = new FileReader();
                reader.onload = () => setLogoUrl(String(reader.result || ''));
                reader.readAsDataURL(f);
              }}
              className="block w-full text-xs text-slate-500 file:mr-2 file:rounded file:border-0 file:bg-blue-50 file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-blue-700"
            />
          </label>
        </div>
        {logoUrl && (
          <button type="button" onClick={() => setLogoUrl('')} className="text-xs font-medium text-rose-600 hover:underline">Remove center logo</button>
        )}
      </div>

      <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/40 p-6 flex flex-col items-center">
        <div className="rounded-xl bg-white p-3 shadow-xs border border-slate-200 max-w-full overflow-hidden">
          <canvas ref={canvasRef} className="max-w-full h-auto block" />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 w-full">
          <button type="button" onClick={downloadPng} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95">
            <Download className="w-4 h-4" /> PNG
          </button>
          <button type="button" onClick={downloadSvg} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800">
            <Download className="w-4 h-4" /> SVG
          </button>
        </div>
      </div>
    </div>
  );
}

function QrScannerTool() {
  const { trackToolUsage } = useApp();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);

  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const stopCamera = () => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  };

  useEffect(() => () => stopCamera(), []);

  const tick = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imgData.data, imgData.width, imgData.height);
        if (code?.data) {
          setResult(code.data);
          trackToolUsage({ toolId: 'qr-code-scanner', category: 'qr', filesCount: 1, bytesIn: 0, bytesOut: code.data.length });
          stopCamera();
          return;
        }
      }
    }
    rafRef.current = requestAnimationFrame(tick);
  };

  const startCamera = async () => {
    setError('');
    setResult('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setScanning(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().then(() => {
            rafRef.current = requestAnimationFrame(tick);
          });
        }
      }, 30);
    } catch {
      setError('Camera permission denied or unavailable. Try uploading a QR code image instead.');
    }
  };

  const scanFile = (file: File) => {
    setError('');
    setResult('');
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const code = jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
        if (code?.data) {
          setResult(code.data);
          trackToolUsage({ toolId: 'qr-code-scanner', category: 'qr', filesCount: 1, bytesIn: file.size, bytesOut: code.data.length });
        } else {
          setError('No readable QR code found in that image.');
        }
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const safeHref = /^https?:\/\//i.test(result) ? result : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={scanning ? stopCamera : startCamera}
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent,#2563EB)] px-5 py-2.5 text-sm font-semibold text-white"
        >
          {scanning ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
          {scanning ? 'Stop Camera' : 'Scan with Camera'}
        </button>

        <label className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-2.5 text-sm font-semibold cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700">
          <UploadCloud className="w-4 h-4" />
          Upload QR Image
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && scanFile(e.target.files[0])} />
        </label>
      </div>

      {scanning && (
        <div className="rounded-xl overflow-hidden border border-[#E2E8F0] dark:border-slate-800 max-w-md bg-black">
          <video ref={videoRef} playsInline muted className="w-full" />
        </div>
      )}
      <canvas ref={canvasRef} className="hidden" />

      {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

      {result && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30 p-5 space-y-3">
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Decoded QR result</p>
          <p className="font-mono text-sm break-all text-[#111827] dark:text-white">{result}</p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={async () => {
                if (await copyText(result)) {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold"
            >
              <Copy className="w-3.5 h-3.5" /> {copied ? 'Copied' : 'Copy'}
            </button>
            {safeHref && (
              <a href={safeHref} target="_blank" rel="noreferrer noopener" className="inline-flex items-center rounded-lg bg-[var(--brand-accent,#2563EB)] px-4 py-2 text-xs font-semibold text-white">
                Open Link
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function QrToolRouter({ toolId }: { toolId: string }) {
  if (toolId === 'qr-code-scanner') return <QrScannerTool />;
  return <QrGeneratorWorkspace mode={toolId} />;
}
