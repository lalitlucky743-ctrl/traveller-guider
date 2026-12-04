import type { TripLog } from '../types/geo';

function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportTripsAsJSON(trips: TripLog[]): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    platform: 'GeoExplore Uttarakhand',
    totalTrips: trips.length,
    trips,
  };
  triggerDownload(
    `geoexplore-uttarakhand-trips-${new Date().toISOString().slice(0, 10)}.json`,
    JSON.stringify(payload, null, 2),
    'application/json'
  );
}

export function exportTripsAsCSV(trips: TripLog[]): void {
  const headers = [
    'ID',
    'Title',
    'Origin',
    'Destination',
    'Distance (km)',
    'Elevation Gain (m)',
    'Duration (min)',
    'Districts Visited',
    'Status',
    'Date',
    'Notes',
  ];
  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };
  const rows = trips.map((t) => [
    escapeCsv(t.id),
    escapeCsv(t.title),
    escapeCsv(t.originName),
    escapeCsv(t.destinationName),
    escapeCsv(t.distanceKm),
    escapeCsv(t.elevationGainMeters),
    escapeCsv(t.durationMinutes),
    escapeCsv(t.districtsVisited.join('; ')),
    escapeCsv(t.status),
    escapeCsv(new Date(t.createdAtMs).toISOString()),
    escapeCsv(t.notes),
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  triggerDownload(
    `geoexplore-uttarakhand-trips-${new Date().toISOString().slice(0, 10)}.csv`,
    csv,
    'text/csv;charset=utf-8;'
  );
}

export function exportTripsAsGPX(trips: TripLog[]): void {
  const escapeXml = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  const tracks = trips
    .map(
      (t) => `  <trk>
    <name>${escapeXml(t.title)}</name>
    <desc>${escapeXml(`${t.originName} to ${t.destinationName} (${t.distanceKm} km, +${t.elevationGainMeters} m)`)}</desc>
    <trkseg>
      <trkpt lat="30.0668" lon="79.0193"><ele>${t.elevationGainMeters}</ele><time>${new Date(t.createdAtMs).toISOString()}</time></trkpt>
    </trkseg>
  </trk>`
    )
    .join('\n');
  const gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="GeoExplore Uttarakhand" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>GeoExplore Uttarakhand Trip Logs</name>
    <time>${new Date().toISOString()}</time>
  </metadata>
${tracks}
</gpx>`;
  triggerDownload(
    `geoexplore-uttarakhand-trips-${new Date().toISOString().slice(0, 10)}.gpx`,
    gpx,
    'application/gpx+xml'
  );
}

export function generateMilestoneCardDataUrl(params: {
  travelerName: string;
  milestoneTitle: string;
  subtitle: string;
  distanceKm: number;
  elevationM: number;
  districtsCount: number;
}): string {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Clean cartographic slate + pine backdrop
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 1200, 630);

  const grad = ctx.createLinearGradient(0, 0, 1200, 630);
  grad.addColorStop(0, '#0F766E');
  grad.addColorStop(1, '#0F172A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 630);

  // Subtle topographic mountain silhouette
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.beginPath();
  ctx.moveTo(0, 630);
  ctx.lineTo(180, 420);
  ctx.lineTo(380, 510);
  ctx.lineTo(640, 310);
  ctx.lineTo(860, 460);
  ctx.lineTo(1060, 350);
  ctx.lineTo(1200, 470);
  ctx.lineTo(1200, 630);
  ctx.closePath();
  ctx.fill();

  // Header brand
  ctx.fillStyle = '#99F6E4';
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('GEOEXPLORE UTTARAKHAND · TRAVEL MILESTONE', 72, 92);

  // Milestone title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 48px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(params.milestoneTitle.slice(0, 42), 72, 185);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '400 26px "DM Sans", system-ui, sans-serif';
  ctx.fillText(params.subtitle.slice(0, 72), 72, 238);

  // Divider
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(72, 290);
  ctx.lineTo(1128, 290);
  ctx.stroke();

  // Metrics
  const drawStat = (x: number, label: string, value: string) => {
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 20px "DM Sans", system-ui, sans-serif';
    ctx.fillText(label, x, 355);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 46px "JetBrains Mono", monospace';
    ctx.fillText(value, x, 415);
  };

  drawStat(72, 'Distance Covered', `${params.distanceKm.toFixed(1)} km`);
  drawStat(430, 'Elevation Gained', `+${Math.round(params.elevationM)} m`);
  drawStat(790, 'Districts Explored', `${params.districtsCount} / 13`);

  // Footer
  ctx.fillStyle = '#99F6E4';
  ctx.font = '500 22px "DM Sans", system-ui, sans-serif';
  ctx.fillText(`Logged by ${params.travelerName}`, 72, 550);
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(new Date().toLocaleDateString('en-IN', { dateStyle: 'medium' }), 960, 550);

  return canvas.toDataURL('image/png');
}
