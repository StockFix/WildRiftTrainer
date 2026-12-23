import { useEffect, useState } from 'react';
import { loadLocalPublication, type PublicationLoadResult } from './application/publication';

async function fetchPublication(): Promise<PublicationLoadResult> {
  try {
    const response = await fetch('/data/publication-manifest.json');
    if (!response.ok) return { ok: false, manifest: null, code: 'publication-unavailable', message: `No se pudo cargar el manifiesto (${response.status}).` };
    const manifest = await response.json();
    if (manifest.status !== 'published' || !manifest.activePatchId) return loadLocalPublication(manifest);

    const activeHash = manifest.snapshotHashes[manifest.activePatchId];
    const previousHash = manifest.previousPatchId ? manifest.snapshotHashes[manifest.previousPatchId] : null;
    const [activeResponse, previousResponse] = await Promise.all([
      fetch(`/data/snapshots/${activeHash}.json`),
      previousHash ? fetch(`/data/snapshots/${previousHash}.json`) : Promise.resolve(null),
    ]);
    if (!activeResponse.ok) return { ok: false, manifest, code: 'snapshot-integrity-unavailable', message: 'El snapshot activo no está disponible.' };
    if (previousHash && !previousResponse?.ok) return { ok: false, manifest, code: 'snapshot-integrity-unavailable', message: 'El snapshot anterior declarado no está disponible.' };
    return loadLocalPublication(manifest, await activeResponse.json(), previousResponse?.ok ? await previousResponse.json() : undefined);
  } catch (error) {
    return { ok: false, manifest: null, code: 'publication-unavailable', message: error instanceof Error ? error.message : 'Error de publicación.' };
  }
}

function BlockedPublication({ result }: { result: Extract<PublicationLoadResult, { ok: false }> }) {
  return <main className="shell"><section className="notice publication-blocked"><strong>Publicación detenida</strong><h1>No hay datos disponibles.</h1><p>{result.message}</p><p>El constructor público solo puede cargar snapshots que hayan pasado la validación.</p><small>Estado: {result.manifest?.status ?? 'manifiesto inválido'}</small></section></main>;
}

export function App() {
  const [publication, setPublication] = useState<PublicationLoadResult | null>(null);
  useEffect(() => { fetchPublication().then(setPublication); }, []);
  if (!publication) return <main className="shell"><section className="notice"><strong>Cargando publicación…</strong></section></main>;
  if (!publication.ok) return <BlockedPublication result={publication} />;
  return <main className="shell"><section className="notice"><strong>Publicación disponible</strong><h1>{publication.active.patch.displayName}</h1><p>El snapshot publicado está listo. El constructor completo se integrará con esta publicación.</p></section></main>;
}
