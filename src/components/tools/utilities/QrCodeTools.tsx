'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import { Download, QrCode, Upload } from 'lucide-react';
import type { ToolItem } from '@/types/tool';
import { ToolWorkspace } from '@/components/layout/ToolWorkspace';
import { useLanguage } from '@/hooks/useLanguage';

export type QrMode = 'general' | 'wifi' | 'vcard' | 'scanner';

export function QrCodeTools({
  tool,
  mode,
}: {
  tool: ToolItem;
  mode: QrMode;
}) {
  const { t } = useLanguage();
  const [text, setText] = useState('https://jellykit.site/utilities/');
  const [size, setSize] = useState(280);
  const [ecLevel, setEcLevel] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [fgColor, setFgColor] = useState('#111111');
  const [bgColor, setBgColor] = useState('#ffffff');

  // Wi-Fi fields
  const [ssid, setSsid] = useState('TINO_WiFi_5G');
  const [wifiPass, setWifiPass] = useState('MySecret1234');
  const [wifiAuth, setWifiAuth] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [wifiHidden, setWifiHidden] = useState(false);

  // vCard fields
  const [vcName, setVcName] = useState('Narin Chaiyawat');
  const [vcOrg, setVcOrg] = useState('Tino Data Studio');
  const [vcPhone, setVcPhone] = useState('+66-81-234-5678');
  const [vcEmail, setVcEmail] = useState('narin@example.com');
  const [vcUrl, setVcUrl] = useState('https://example.com');

  // Generated outputs
  const [pngDataUrl, setPngDataUrl] = useState('');
  const [svgMarkup, setSvgMarkup] = useState('');

  // Scanner state
  const [scannedResult, setScannedResult] = useState('');
  const [scanError, setScanError] = useState('');
  const [previewImg, setPreviewImg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const payload = useMemo(() => {
    if (mode === 'wifi') {
      const esc = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');
      return `WIFI:T:${wifiAuth};S:${esc(ssid)};P:${wifiAuth === 'nopass' ? '' : esc(wifiPass)};H:${wifiHidden ? 'true' : 'false'};;`;
    }
    if (mode === 'vcard') {
      return [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `FN:${vcName}`,
        vcOrg ? `ORG:${vcOrg}` : '',
        vcPhone ? `TEL;TYPE=CELL:${vcPhone}` : '',
        vcEmail ? `EMAIL:${vcEmail}` : '',
        vcUrl ? `URL:${vcUrl}` : '',
        'END:VCARD',
      ]
        .filter(Boolean)
        .join('\n');
    }
    return text;
  }, [mode, text, ssid, wifiPass, wifiAuth, wifiHidden, vcName, vcOrg, vcPhone, vcEmail, vcUrl]);

  useEffect(() => {
    if (mode === 'scanner') return;
    if (!payload.trim()) return;
    let cancelled = false;
    const opts = {
      width: size,
      margin: 2,
      errorCorrectionLevel: ecLevel,
      color: { dark: fgColor, light: bgColor },
    };

    Promise.all([
      QRCode.toDataURL(payload, opts),
      QRCode.toString(payload, { ...opts, type: 'svg' }),
    ])
      .then(([dataUrl, svg]) => {
        if (!cancelled) {
          setPngDataUrl(dataUrl);
          setSvgMarkup(svg);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPngDataUrl('');
          setSvgMarkup('');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [mode, payload, size, ecLevel, fgColor, bgColor]);

  const handleScanFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setScanError('');
    setScannedResult('');

    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === 'string' ? reader.result : '';
      if (!url) return;
      setPreviewImg(url);

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setScanError('Canvas unavailable');
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height);
        if (decoded?.data) {
          setScannedResult(decoded.data);
        } else {
          setScanError(
            t(
              'ไม่พบ QR Code ในรูปภาพนี้ ลองใช้ภาพที่คมชัดขึ้น',
              'No QR code detected in this image. Try a clearer image.'
            )
          );
        }
      };
      img.src = url;
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleDownloadPng = () => {
    if (!pngDataUrl) return;
    const a = document.createElement('a');
    a.href = pngDataUrl;
    a.download = `${tool.slug}.png`;
    a.click();
  };

  return (
    <ToolWorkspace
      tool={tool}
      inputTitle={
        mode === 'scanner'
          ? t('อัปโหลดรูปภาพที่มี QR Code', 'Upload QR Code Image')
          : t('ตั้งค่าข้อมูล QR Code', 'QR Code Content')
      }
      outputTitle={
        mode === 'scanner'
          ? t('ข้อความที่ถอดรหัสได้', 'Decoded QR Result')
          : t('พรีวิว QR Code (PNG / SVG)', 'QR Code Preview (PNG / SVG)')
      }
      outputValue={mode === 'scanner' ? scannedResult : svgMarkup}
      downloadFilename={mode === 'scanner' ? 'qr-decoded.txt' : `${tool.slug}.svg`}
      downloadMimeType={
        mode === 'scanner'
          ? 'text/plain;charset=utf-8'
          : 'image/svg+xml;charset=utf-8'
      }
      outputActions={
        mode !== 'scanner' && pngDataUrl ? (
          <button
            type="button"
            onClick={handleDownloadPng}
            className="jk-btn-secondary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            PNG
          </button>
        ) : undefined
      }
      leftPane={
        mode === 'scanner' ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleScanFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="jk-card flex w-full max-w-md cursor-pointer flex-col items-center justify-center border-dashed p-10 text-center transition-colors hover:border-[var(--cat)]"
            >
              <Upload className="mb-3 h-8 w-8 text-[var(--cat)]" />
              <div className="text-sm font-bold text-[var(--ink)]">
                {t('คลิกเพื่ออัปโหลดภาพ QR Code', 'Click to Upload QR Image')}
              </div>
              <div className="mt-1 text-xs text-[var(--ink-3)]">
                {t('รองรับ PNG, JPG, WebP — สแกนในเบราว์เซอร์ 100%', 'Supports PNG, JPG, WebP — 100% local decoding')}
              </div>
            </button>
            {previewImg && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewImg}
                alt="Uploaded QR preview"
                className="max-h-48 rounded-xl border border-[var(--edge)] object-contain"
              />
            )}
          </div>
        ) : (
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {mode === 'general' && (
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[var(--ink-2)]">
                  {t('ลิงก์ URL หรือข้อความ', 'URL or Text')}
                </span>
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="jk-input h-32 w-full rounded-xl p-3 font-mono text-xs"
                />
              </label>
            )}

            {mode === 'wifi' && (
              <div className="space-y-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[var(--ink-2)]">
                    {t('ชื่อเครือข่าย Wi-Fi (SSID)', 'Wi-Fi Name (SSID)')}
                  </span>
                  <input
                    type="text"
                    value={ssid}
                    onChange={(e) => setSsid(e.target.value)}
                    className="jk-input w-full rounded-xl px-3 py-2 text-sm"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[var(--ink-2)]">
                    {t('รหัสผ่าน Wi-Fi', 'Password')}
                  </span>
                  <input
                    type="text"
                    value={wifiPass}
                    onChange={(e) => setWifiPass(e.target.value)}
                    disabled={wifiAuth === 'nopass'}
                    className="jk-input w-full rounded-xl px-3 py-2 font-mono text-sm disabled:opacity-40"
                  />
                </label>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-2 text-xs text-[var(--ink-2)]">
                    <span>{t('การเข้ารหัส:', 'Security:')}</span>
                    <select
                      value={wifiAuth}
                      onChange={(e) =>
                        setWifiAuth(e.target.value as 'WPA' | 'WEP' | 'nopass')
                      }
                      className="jk-input rounded-lg px-2 py-1 text-xs"
                    >
                      <option value="WPA">WPA / WPA2</option>
                      <option value="WEP">WEP</option>
                      <option value="nopass">{t('ไม่มีรหัสผ่าน', 'Open (None)')}</option>
                    </select>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--ink-2)]">
                    <input
                      type="checkbox"
                      checked={wifiHidden}
                      onChange={(e) => setWifiHidden(e.target.checked)}
                      className="accent-[var(--cat)]"
                    />
                    {t('เครือข่ายที่ซ่อนไว้ (Hidden)', 'Hidden Network')}
                  </label>
                </div>
              </div>
            )}

            {mode === 'vcard' && (
              <div className="space-y-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[var(--ink-2)]">
                    {t('ชื่อ-นามสกุล', 'Full Name')}
                  </span>
                  <input type="text" value={vcName} onChange={(e) => setVcName(e.target.value)} className="jk-input w-full rounded-xl px-3 py-2 text-sm" />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[var(--ink-2)]">
                    {t('บริษัท / องค์กร', 'Organization')}
                  </span>
                  <input type="text" value={vcOrg} onChange={(e) => setVcOrg(e.target.value)} className="jk-input w-full rounded-xl px-3 py-2 text-sm" />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[var(--ink-2)]">
                      {t('เบอร์โทร', 'Phone')}
                    </span>
                    <input type="text" value={vcPhone} onChange={(e) => setVcPhone(e.target.value)} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-xs" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[var(--ink-2)]">
                      {t('อีเมล', 'Email')}
                    </span>
                    <input type="email" value={vcEmail} onChange={(e) => setVcEmail(e.target.value)} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-xs" />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[var(--ink-2)]">
                    {t('เว็บไซต์', 'Website')}
                  </span>
                  <input type="url" value={vcUrl} onChange={(e) => setVcUrl(e.target.value)} className="jk-input w-full rounded-xl px-3 py-2 font-mono text-xs" />
                </label>
              </div>
            )}

            {/* Styling Options */}
            <div className="grid grid-cols-2 gap-3 border-t border-[var(--edge)] pt-4 sm:grid-cols-4">
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-3)]">{t('ขนาด (px)', 'Size')}</span>
                <input
                  type="number"
                  min={120}
                  max={600}
                  step={20}
                  value={size}
                  onChange={(e) => setSize(Number(e.target.value) || 260)}
                  className="jk-input w-full rounded-lg px-2 py-1 font-mono text-xs"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-3)]">Error Corr.</span>
                <select
                  value={ecLevel}
                  onChange={(e) => setEcLevel(e.target.value as 'L' | 'M' | 'Q' | 'H')}
                  className="jk-input w-full rounded-lg px-2 py-1 text-xs"
                >
                  <option value="L">L (7%)</option>
                  <option value="M">M (15%)</option>
                  <option value="Q">Q (25%)</option>
                  <option value="H">H (30%)</option>
                </select>
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-3)]">{t('สี QR', 'Foreground')}</span>
                <input type="color" value={fgColor} onChange={(e) => setFgColor(e.target.value)} className="h-8 w-full cursor-pointer rounded-lg border border-[var(--edge)] bg-transparent" />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="text-[var(--ink-3)]">{t('สีพื้นหลัง', 'Background')}</span>
                <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-8 w-full cursor-pointer rounded-lg border border-[var(--edge)] bg-transparent" />
              </label>
            </div>
          </div>
        )
      }
      rightPane={
        mode === 'scanner' ? (
          <div className="flex flex-1 flex-col justify-center p-6">
            {scanError ? (
              <div className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 p-4 text-xs text-[var(--danger)]">
                {scanError}
              </div>
            ) : scannedResult ? (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[var(--success)]">
                  {t('อ่าน QR Code สำเร็จ!', 'QR Code Decoded!')}
                </div>
                <pre className="overflow-auto rounded-xl border border-[var(--edge)] bg-[var(--field)] p-4 font-mono text-sm text-[var(--ink)]">
                  <code>{scannedResult}</code>
                </pre>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-center text-xs text-[var(--ink-4)]">
                <QrCode className="mb-2 h-8 w-8 opacity-40" />
                <span>{t('อัปโหลดภาพด้านซ้ายเพื่ออ่านข้อความจาก QR Code', 'Upload an image on the left to decode its QR code')}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
            {pngDataUrl ? (
              <>
                <div className="rounded-2xl border border-[var(--edge)] bg-white p-4 shadow-md">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={pngDataUrl} alt="Generated QR Code" className="max-h-72 w-auto" />
                </div>
                <div className="max-w-full truncate rounded-lg bg-[var(--surface-2)] px-3 py-1.5 font-mono text-[11px] text-[var(--ink-3)]">
                  {payload.replace(/\n/g, ' · ')}
                </div>
              </>
            ) : (
              <div className="text-xs text-[var(--ink-4)]">
                {t('ป้อนข้อมูลด้านซ้ายเพื่อสร้าง QR Code', 'Enter content on the left to generate a QR code')}
              </div>
            )}
          </div>
        )
      }
    />
  );
}
