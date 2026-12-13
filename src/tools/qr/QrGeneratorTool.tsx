import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download } from 'lucide-react';
import { downloadBlob } from '../../utils/fileHelpers';

type QrMode = 'text' | 'url' | 'wifi';
type WifiAuth = 'WPA' | 'WEP' | 'nopass';

const COLOR_PRESETS = [
  { name: 'Classic', fg: '#0B0F19', bg: '#FFFFFF' },
  { name: 'Neon Dark', fg: '#C6F135', bg: '#0B0F19' },
  { name: 'Violet', fg: '#4C1D95', bg: '#F5F3FF' },
  { name: 'Cyan Slate', fg: '#0E7490', bg: '#ECFEFF' },
];

export const QrGeneratorTool: React.FC = () => {
  const [mode, setMode] = useState<QrMode>('url');
  const [textValue, setTextValue] = useState('https://snaptools-rho.vercel.app');
  const [ssid, setSsid] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');
  const [wifiAuth, setWifiAuth] = useState<WifiAuth>('WPA');
  const [wifiHidden, setWifiHidden] = useState(false);

  const [fgColor, setFgColor] = useState('#0B0F19');
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [size, setSize] = useState(512);
  const [ecLevel, setEcLevel] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const payload = useMemo(() => {
    if (mode === 'wifi') {
      if (!ssid.trim()) return '';
      const esc = (v: string) => v.replace(/([\\;,:"])/g, '\\$1');
      const passPart = wifiAuth === 'nopass' ? '' : `P:${esc(wifiPassword)};`;
      const hiddenPart = wifiHidden ? 'H:true;' : '';
      return `WIFI:T:${wifiAuth};S:${esc(ssid)};${passPart}${hiddenPart};`;
    }
    return textValue.trim();
  }, [mode, textValue, ssid, wifiPassword, wifiAuth, wifiHidden]);

  useEffect(() => {
    if (!payload) {
      setQrDataUrl(null);
      setError(null);
      return;
    }

    let cancelled = false;
    QRCode.toDataURL(payload, {
      width: size,
      margin: 2,
      errorCorrectionLevel: ecLevel,
      color: {
        dark: fgColor,
        light: bgColor,
      },
    })
      .then((url) => {
        if (!cancelled) {
          setQrDataUrl(url);
          setError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('That text is too long for a QR code. Try making it shorter.');
          setQrDataUrl(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [payload, size, ecLevel, fgColor, bgColor]);

  const handleDownload = async () => {
    if (!qrDataUrl) return;
    const res = await fetch(qrDataUrl);
    const blob = await res.blob();
    downloadBlob(blob, `snaptools-qr-${mode}.png`);
  };

  const handleCopyPayload = async () => {
    if (!payload) return;
    await navigator.clipboard.writeText(payload);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* Configuration Panel */}
      <div className="lg:col-span-3 rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6 space-y-5">
        <div className="inline-flex rounded-2xl bg-[#F6F7FB] dark:bg-[#0B0F19] p-1 border border-black/8 dark:border-white/8">
          {(
            [
              { id: 'url', label: 'URL' },
              { id: 'text', label: 'Text' },
              { id: 'wifi', label: 'Wi-Fi' },
            ] as { id: QrMode; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMode(tab.id);
                if (tab.id === 'url' && !textValue) setTextValue('https://');
              }}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                mode === tab.id
                  ? 'bg-[#C6F135] text-[#0B0F19] font-semibold'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {mode === 'wifi' ? (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="qr-wifi-ssid"
                className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5"
              >
                Network Name (SSID)
              </label>
              <input
                id="qr-wifi-ssid"
                type="text"
                value={ssid}
                onChange={(e) => setSsid(e.target.value)}
                placeholder="e.g. StudioGuest_5G"
                className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-4 text-sm text-[#111827] dark:text-[#F8FAFC]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="qr-wifi-auth"
                  className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5"
                >
                  Security Type
                </label>
                <select
                  id="qr-wifi-auth"
                  value={wifiAuth}
                  onChange={(e) => setWifiAuth(e.target.value as WifiAuth)}
                  className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 text-sm text-[#111827] dark:text-[#F8FAFC]"
                >
                  <option value="WPA">WPA / WPA2 / WPA3</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">None (Open Network)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="qr-wifi-pass"
                  className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5"
                >
                  Password
                </label>
                <input
                  id="qr-wifi-pass"
                  type="text"
                  disabled={wifiAuth === 'nopass'}
                  value={wifiPassword}
                  onChange={(e) => setWifiPassword(e.target.value)}
                  placeholder={wifiAuth === 'nopass' ? 'No password needed' : 'Enter Wi-Fi password'}
                  className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-4 text-sm text-[#111827] dark:text-[#F8FAFC] disabled:opacity-50"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer text-sm text-[#111827] dark:text-[#F8FAFC]">
              <input
                type="checkbox"
                checked={wifiHidden}
                onChange={(e) => setWifiHidden(e.target.checked)}
                className="h-4 w-4 rounded accent-[#C6F135]"
              />
              <span>Hidden network</span>
            </label>
          </div>
        ) : (
          <div>
            <label
              htmlFor="qr-content-input"
              className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5"
            >
              {mode === 'url' ? 'Website URL' : 'Text Content'}
            </label>
            <textarea
              id="qr-content-input"
              rows={4}
              value={textValue}
              onChange={(e) => setTextValue(e.target.value)}
              placeholder={mode === 'url' ? 'https://example.com' : 'Type text, a note, or contact details...'}
              className="w-full rounded-2xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] p-4 text-sm text-[#111827] dark:text-[#F8FAFC]"
            />
          </div>
        )}

        {/* Colour Presets & Pickers */}
        <div className="space-y-3 pt-2 border-t border-black/8 dark:border-white/8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              Colour Style
            </span>
            <div className="flex flex-wrap gap-2">
              {COLOR_PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => {
                    setFgColor(p.fg);
                    setBgColor(p.bg);
                  }}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border border-black/10 dark:border-white/10 text-xs font-medium text-[#111827] dark:text-[#F8FAFC] hover:border-[#C6F135]/60 cursor-pointer"
                >
                  <span
                    className="h-3 w-3 rounded-full border border-black/20"
                    style={{ backgroundColor: p.fg }}
                  />
                  <span>{p.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label
                htmlFor="qr-fg"
                className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
              >
                Foreground
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="qr-fg"
                  type="color"
                  value={fgColor}
                  onChange={(e) => setFgColor(e.target.value)}
                  className="h-11 w-12 rounded-xl border border-black/10 dark:border-white/10 bg-transparent cursor-pointer"
                />
                <span className="font-mono text-xs text-[#111827] dark:text-[#F8FAFC]">
                  {fgColor.toUpperCase()}
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="qr-bg"
                className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
              >
                Background
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="qr-bg"
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="h-11 w-12 rounded-xl border border-black/10 dark:border-white/10 bg-transparent cursor-pointer"
                />
                <span className="font-mono text-xs text-[#111827] dark:text-[#F8FAFC]">
                  {bgColor.toUpperCase()}
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="qr-size"
                className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
              >
                PNG Size
              </label>
              <select
                id="qr-size"
                value={size}
                onChange={(e) => setSize(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-2.5 text-xs font-mono text-[#111827] dark:text-[#F8FAFC]"
              >
                <option value={256}>256 px</option>
                <option value={512}>512 px</option>
                <option value={1024}>1024 px</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="qr-ec"
                className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1"
              >
                Error Correction
              </label>
              <select
                id="qr-ec"
                value={ecLevel}
                onChange={(e) => setEcLevel(e.target.value as 'L' | 'M' | 'Q' | 'H')}
                className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-2.5 text-xs font-mono text-[#111827] dark:text-[#F8FAFC]"
              >
                <option value="L">L (7%)</option>
                <option value="M">M (15%)</option>
                <option value="Q">Q (25%)</option>
                <option value="H">H (30%)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Preview & Download */}
      <div className="lg:col-span-2 rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6 flex flex-col items-center justify-between gap-5">
        <div className="w-full flex-1 flex flex-col items-center justify-center rounded-2xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] p-6 min-h-[260px]">
          {error ? (
            <p className="text-sm text-center text-red-600 dark:text-red-400">{error}</p>
          ) : qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="Generated QR code"
              className="w-52 h-52 sm:w-60 sm:h-60 rounded-xl shadow-sm"
            />
          ) : (
            <p className="text-sm text-center text-[#64748B] dark:text-[#94A3B8]">
              {mode === 'wifi'
                ? 'Enter a Wi-Fi network name to generate its QR code.'
                : 'Enter text or a URL to generate a QR code.'}
            </p>
          )}
        </div>

        <div className="w-full flex flex-col sm:flex-row lg:flex-col gap-2.5">
          <button
            type="button"
            disabled={!qrDataUrl}
            onClick={handleDownload}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 disabled:opacity-50 transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download PNG</span>
          </button>

          <button
            type="button"
            disabled={!payload}
            onClick={handleCopyPayload}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl border border-black/10 dark:border-white/10 text-sm font-medium text-[#111827] dark:text-[#F8FAFC] disabled:opacity-50 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-[#C6F135]" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied' : 'Copy Text'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
