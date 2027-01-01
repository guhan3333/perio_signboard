import React, { useEffect, useMemo, useState } from 'react';
import { Download, Printer, QrCode, ExternalLink } from 'lucide-react';
import { useNavigationStore } from '../../store/useNavigationStore';
import {
  buildFloorQrUrl,
  buildQrUrl,
  generateQrPngDataUrl,
  generateQrSvgString,
  getPublicBaseUrl,
} from '../../utils/qr';

export function AdminQrManager() {
  const { draftData } = useNavigationStore();
  const [floorQrImages, setFloorQrImages] = useState({});
  const [qrImages, setQrImages] = useState({});
  const [floorFilter, setFloorFilter] = useState('GF');
  const publicBase = getPublicBaseUrl(draftData.siteSettings?.publicBaseUrl);

  const floors = draftData.floors || [];

  const qrNodes = useMemo(
    () =>
      (draftData.nodes || []).filter(
        (n) =>
          (floorFilter === 'ALL' || n.floorId === floorFilter) &&
          (n.qrEnabled ||
            ['entrance', 'reception', 'department', 'lift', 'staircase', 'junction'].includes(n.type))
      ),
    [draftData.nodes, floorFilter]
  );

  useEffect(() => {
    let mounted = true;
    async function generateFloors() {
      const entries = await Promise.all(
        floors.map(async (f) => {
          const url = buildFloorQrUrl(f.id, publicBase);
          const png = await generateQrPngDataUrl(url, 280);
          return [f.id, { url, png }];
        })
      );
      if (mounted) setFloorQrImages(Object.fromEntries(entries));
    }
    generateFloors();
    return () => {
      mounted = false;
    };
  }, [floors, publicBase]);

  useEffect(() => {
    let mounted = true;
    async function generateAll() {
      const entries = await Promise.all(
        qrNodes.map(async (node) => {
          const url = buildQrUrl(node.id, publicBase);
          const png = await generateQrPngDataUrl(url, 240);
          return [node.id, { url, png }];
        })
      );
      if (mounted) {
        setQrImages(Object.fromEntries(entries));
      }
    }
    generateAll();
    return () => {
      mounted = false;
    };
  }, [qrNodes, publicBase]);

  const handleDownloadPng = async (id, url) => {
    const png = await generateQrPngDataUrl(url, 512);
    const a = document.createElement('a');
    a.href = png;
    a.download = `RVS-QR-${id}.png`;
    a.click();
  };

  const handleDownloadSvg = async (id, url) => {
    const svg = await generateQrSvgString(url);
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = `RVS-QR-${id}.svg`;
    a.click();
    URL.revokeObjectURL(blobUrl);
  };

  const handleBulkExportJson = () => {
    const manifest = {
      floorQrCodes: floors.map((f) => ({
        floorId: f.id,
        name: f.name?.en,
        url: buildFloorQrUrl(f.id, publicBase),
      })),
      locationQrCodes: qrNodes.map((n) => ({
        id: n.id,
        floorId: n.floorId,
        name: n.name?.en,
        url: buildQrUrl(n.id, publicBase),
      })),
    };
    const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rvs-qr-manifest.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-[#142D21] flex items-center gap-2">
            <QrCode className="w-4 h-4 text-[#08783E]" />
            <span>Unique Floor QR Codes (1 per Floor — Place at Multiple Spots)</span>
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Public Base URL: <code className="bg-slate-100 px-1.5 py-0.5 rounded">{publicBase}</code>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#142D21] hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Sheet</span>
          </button>
          <button
            type="button"
            onClick={handleBulkExportJson}
            className="px-3.5 py-2 rounded-xl bg-[#08783E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export QR Manifest</span>
          </button>
        </div>
      </div>

      {/* Primary: One Unique QR Code Per Floor */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {floors.map((floor) => {
          const item = floorQrImages[floor.id];
          const url = buildFloorQrUrl(floor.id, publicBase);
          return (
            <div
              key={floor.id}
              className="bg-white rounded-2xl border-2 border-[#08783E]/30 p-4 flex flex-col justify-between gap-3 shadow-xs break-inside-avoid"
            >
              <div>
                <span className="inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#EAF7EF] text-[#064E2B] uppercase">
                  Floor QR • {floor.id}
                </span>
                <div className="text-base font-extrabold text-[#142D21] mt-1">{floor.name?.en}</div>
                <p className="text-[11px] text-[#64748B] mt-0.5">
                  Scan to view all {floor.name?.en} departments & pick current spot.
                </p>
              </div>

              {item?.png && (
                <div className="bg-[#F7FAF8] rounded-xl p-3 flex flex-col items-center border border-slate-100">
                  <img src={item.png} alt={`Floor QR for ${floor.id}`} className="w-36 h-36" />
                  <a
                    href={`/navigate?floor=${encodeURIComponent(floor.id)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 text-[11px] font-bold text-[#08783E] hover:underline inline-flex items-center gap-1"
                  >
                    <span>Test /navigate?floor={floor.id}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadPng(`FLOOR-${floor.id}`, url)}
                  className="py-2 px-3 rounded-xl bg-[#08783E] text-white text-xs font-bold inline-flex items-center justify-center gap-1 hover:bg-[#064E2B] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadSvg(`FLOOR-${floor.id}`, url)}
                  className="py-2 px-3 rounded-xl border border-slate-200 text-[#142D21] text-xs font-bold inline-flex items-center justify-center gap-1 hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>SVG</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Optional Spot-Specific QR Codes */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#142D21]">
            Spot-Specific QR Codes (Optional Direct Start)
          </h3>
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'GF', label: 'Ground Floor' },
              { id: 'FF', label: '1st Floor' },
              { id: 'SF', label: '2nd Floor' },
              { id: 'TF', label: '3rd Floor' },
              { id: 'ALL', label: 'All Floors' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFloorFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  floorFilter === f.id
                    ? 'bg-[#08783E] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-[#EAF7EF]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {qrNodes.map((node) => {
            const item = qrImages[node.id];
            const url = buildQrUrl(node.id, publicBase);
            return (
              <div
                key={node.id}
                className="bg-[#F7FAF8] rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-3 break-inside-avoid"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[#08783E] uppercase">
                    {node.floorId} • {node.type}
                  </div>
                  <div className="text-sm font-bold text-[#142D21] truncate">{node.name?.en}</div>
                  <div className="text-[11px] text-slate-400 font-mono">{node.id}</div>
                </div>

                {item?.png && (
                  <div className="bg-white rounded-xl p-3 flex flex-col items-center border border-slate-100">
                    <img src={item.png} alt={`QR for ${node.id}`} className="w-28 h-28" />
                    <a
                      href={`/navigate?from=${encodeURIComponent(node.id)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 text-[11px] font-semibold text-[#08783E] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Test /navigate?from={node.id}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadPng(node.id, url)}
                    className="py-2 px-3 rounded-xl bg-[#EAF7EF] text-[#064E2B] text-xs font-bold inline-flex items-center justify-center gap-1 hover:bg-[#08783E]/15 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PNG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadSvg(node.id, url)}
                    className="py-2 px-3 rounded-xl border border-slate-200 bg-white text-[#142D21] text-xs font-bold inline-flex items-center justify-center gap-1 hover:bg-slate-50 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>SVG</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
