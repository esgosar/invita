import React, { useEffect, useState } from 'react';
import { dataService } from './services/dataService.js';
import type { Experience, Host } from './types/cms';
import {
  buildCmsPath,
  parseAppRoute,
  type AppRoute,
  type CmsTab,
} from './utils/routing';
import { TopNavbar } from './components/TopNavbar';
import { PublicPlatformView } from './components/PublicPlatformView';
import { ExperiencesCmsModule } from './components/ExperiencesCmsModule';
import { HostsCmsModule } from './components/HostsCmsModule';
import { ExperienceFormModal } from './components/ExperienceFormModal';
import { ExperienceDetailModal } from './components/ExperienceDetailModal';
import { JsonBackupModal } from './components/JsonBackupModal';
import { Lock } from 'lucide-react';

export function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    parseAppRoute(window.location.href),
  );
  const [hosts, setHosts] = useState<Host[]>([]);
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [loading, setLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string>('');

  // Admin passcode prompt modal & in-memory Bearer token
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);
  const [adminSubmitting, setAdminSubmitting] = useState(false);
  const [secretInput, setSecretInput] = useState('');
  const [secretError, setSecretError] = useState('');

  // Shared modals
  const [expFormOpen, setExpFormOpen] = useState(false);
  const [editingExperience, setEditingExperience] = useState<Experience | null>(
    null,
  );
  const [detailExperience, setDetailExperience] = useState<Experience | null>(
    null,
  );
  const [backupOpen, setBackupOpen] = useState(false);

  const navigate = (path: string) => {
    window.history.pushState({}, '', path);
    setRoute(parseAppRoute(path));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(''), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [loadedHosts, loadedExperiences] = await Promise.all([
        dataService.getHosts(),
        dataService.getExperiences(),
      ]);
      setHosts(loadedHosts);
      setExperiences(loadedExperiences);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();

    const handleRouteChange = () => {
      setRoute(parseAppRoute(window.location.href));
    };

    const handleStorageSync = () => {
      loadAll();
    };

    window.addEventListener('popstate', handleRouteChange);
    window.addEventListener('hashchange', handleRouteChange);
    window.addEventListener('storage', handleStorageSync);
    return () => {
      window.removeEventListener('popstate', handleRouteChange);
      window.removeEventListener('hashchange', handleRouteChange);
      window.removeEventListener('storage', handleStorageSync);
    };
  }, []);

  const openAdminAccessModal = async () => {
    if (adminToken) {
      navigate(buildCmsPath('experiences'));
      return;
    }
    setSecretInput('');
    setSecretError('');
    try {
      const res = await fetch('/api/admin/status', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setNeedsAdminSetup(Boolean(data.needsSetup));
      }
    } catch {
      // Keep default login mode on transient error
    }
    setAdminModalOpen(true);
  };

  // Keyboard shortcut Ctrl + Shift + A to open private CMS modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toUpperCase() === 'A') {
        e.preventDefault();
        openAdminAccessModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [adminToken]);

  // Require passcode if user navigates directly to CMS hash without an active session
  useEffect(() => {
    if (route.mode === 'cms' && !adminToken && !adminModalOpen) {
      openAdminAccessModal();
    }
  }, [route.mode, adminToken]);

  // Toggle body styling between restored public storefront and private CMS
  useEffect(() => {
    document.body.classList.toggle('invita-public-body', route.mode !== 'cms');
    return () => {
      document.body.classList.remove('invita-public-body');
    };
  }, [route.mode]);

  // Update page metadata so private CMS routes stay noindex and title matches context
  useEffect(() => {
    document.title =
      route.mode === 'cms'
        ? 'INVITÁ · Gestión Privada'
        : 'INVITÁ — Lo importante es la gente';

    let robotsMeta = document.querySelector('meta[name="robots"]');
    if (route.mode === 'cms') {
      if (!robotsMeta) {
        robotsMeta = document.createElement('meta');
        robotsMeta.setAttribute('name', 'robots');
        document.head.appendChild(robotsMeta);
      }
      robotsMeta.setAttribute('content', 'noindex, nofollow');
    } else if (robotsMeta) {
      robotsMeta.remove();
    }
  }, [route]);

  // Experience handlers
  const handleSaveExperience = async (
    payload: Omit<Experience, 'id'> & { id?: string },
  ) => {
    const isEdit = Boolean(payload.id);
    await dataService.saveExperience(payload);
    const next = await dataService.getExperiences();
    setExperiences(next);
    showToast(
      isEdit
        ? 'Experiencia actualizada y reflejada en el sitio público.'
        : 'Nueva experiencia publicada en INVITÁ.',
    );
  };

  const handleDuplicateExperience = async (exp: Experience) => {
    await dataService.duplicateExperience(exp.id);
    const next = await dataService.getExperiences();
    setExperiences(next);
    showToast(`Salida duplicada desde "${exp.titulo}".`);
  };

  const handleDeleteExperience = async (exp: Experience) => {
    const next = await dataService.deleteExperience(exp.id);
    setExperiences(next);
    showToast(`Experiencia "${exp.titulo}" eliminada.`);
  };

  // Host handlers
  const handleSaveHost = async (payload: Omit<Host, 'id'> & { id?: string }) => {
    const isEdit = Boolean(payload.id);
    await dataService.saveHost(payload);
    const next = await dataService.getHosts();
    setHosts(next);
    showToast(
      isEdit
        ? `Perfil de ${payload.nombre} actualizado.`
        : `${payload.nombre} agregado al directorio de anfitriones.`,
    );
  };

  const handleDeleteHost = async (host: Host) => {
    const result = await dataService.deleteHost(host.id);
    setHosts(result.hosts);
    setExperiences(result.experiences);
    showToast(`Perfil de ${host.nombre} eliminado.`);
  };

  // Backup handlers
  const handleExportJson = async () => {
    const payload = await dataService.exportDatabaseJson();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `invita-cms-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showToast('Respaldo JSON descargado.');
  };

  const handleImportJson = async (data: {
    hosts: Host[];
    experiences: Experience[];
  }) => {
    const imported = await dataService.importDatabaseJson(data);
    setHosts(imported.hosts);
    setExperiences(imported.experiences);
    showToast(
      `Importados ${imported.hosts.length} anfitriones y ${imported.experiences.length} experiencias.`,
    );
  };

  const handleResetSeed = async () => {
    const seeded = await dataService.resetToSeedData();
    setHosts(seeded.hosts);
    setExperiences(seeded.experiences);
    showToast('Base de datos restaurada con los datos iniciales de Guatemala.');
  };

  const handleCmsTabChange = (tab: CmsTab) => {
    navigate(buildCmsPath(tab));
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!secretInput) {
      setSecretError('Ingresá la clave para continuar.');
      return;
    }
    if (needsAdminSetup && secretInput.length < 6) {
      setSecretError('Elegí una clave de al menos 6 caracteres.');
      return;
    }
    setAdminSubmitting(true);
    setSecretError('');
    try {
      const endpoint = needsAdminSetup ? '/api/admin/claim' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: secretInput }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token) {
        setSecretError(data.error || 'Clave incorrecta. Verificá tu clave.');
        return;
      }
      setAdminToken(data.token);
      setNeedsAdminSetup(false);
      setAdminModalOpen(false);
      setSecretInput('');
      setSecretError('');
      navigate(buildCmsPath('experiences'));
    } catch {
      setSecretError('Error de conexión con el servidor.');
    } finally {
      setAdminSubmitting(false);
    }
  };

  const isCms = route.mode === 'cms' && Boolean(adminToken);

  return (
    <div
      className={
        isCms
          ? 'min-h-screen flex flex-col bg-[#F6F5F1] text-[#111815]'
          : 'min-h-screen flex flex-col'
      }
    >
      {isCms && (
        <TopNavbar
          activeTab={route.tab}
          onChangeTab={handleCmsTabChange}
          onOpenPublicSite={() => navigate('/')}
          onOpenBackup={() => setBackupOpen(true)}
          onQuickCreateExperience={() => {
            setEditingExperience(null);
            setExpFormOpen(true);
          }}
        />
      )}

      {loading ? (
        isCms ? (
          <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-8 py-12 space-y-6">
            <div className="h-10 w-64 rounded-lg bg-[#E5E3DC] animate-pulse" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="h-72 rounded-2xl bg-white border border-[#E5E3DC] animate-pulse" />
              <div className="h-72 rounded-2xl bg-white border border-[#E5E3DC] animate-pulse" />
              <div className="h-72 rounded-2xl bg-white border border-[#E5E3DC] animate-pulse" />
            </div>
          </div>
        ) : (
          <div className="min-h-screen" />
        )
      ) : (
        <div className="flex-1">
          {!isCms && (
            <PublicPlatformView
              hosts={hosts}
              experiences={experiences}
              onSelectExperience={(exp) => setDetailExperience(exp)}
              onRequestAdminAccess={openAdminAccessModal}
            />
          )}

          {isCms && route.tab === 'experiences' && (
            <ExperiencesCmsModule
              experiences={experiences}
              hosts={hosts}
              onCreateExperience={() => {
                setEditingExperience(null);
                setExpFormOpen(true);
              }}
              onEditExperience={(exp) => {
                setEditingExperience(exp);
                setExpFormOpen(true);
              }}
              onDuplicateExperience={handleDuplicateExperience}
              onDeleteExperience={handleDeleteExperience}
              onPreviewExperience={(exp) => setDetailExperience(exp)}
            />
          )}

          {isCms && route.tab === 'hosts' && (
            <HostsCmsModule
              hosts={hosts}
              experiences={experiences}
              onSaveHost={handleSaveHost}
              onDeleteHost={handleDeleteHost}
              onOpenExperience={(exp) => setDetailExperience(exp)}
            />
          )}
        </div>
      )}

      {/* Experience Detail Modal */}
      <ExperienceDetailModal
        experience={detailExperience}
        hosts={hosts}
        onClose={() => setDetailExperience(null)}
        onEditInCms={
          isCms
            ? (exp) => {
                setEditingExperience(exp);
                setExpFormOpen(true);
              }
            : undefined
        }
      />

      {/* Admin Passcode Modal */}
      {adminModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F291E]/60 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-modal-title"
        >
          <div className="bg-white w-full max-w-sm rounded-2xl border border-[#E5E3DC] p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0F291E] text-white flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 id="admin-modal-title" className="text-base font-extrabold text-[#111815]">
                  {needsAdminSetup ? 'Configurá tu clave de administrador' : 'Acceso al Panel Administrador'}
                </h3>
                <p className="text-xs text-[#64748B]">
                  {needsAdminSetup
                    ? 'Elegí una clave (mínimo 6 caracteres) para proteger el panel de gestión.'
                    : 'Ingresá la clave de administrador para acceder al panel.'}
                </p>
              </div>
            </div>

            <form onSubmit={handleAdminSubmit} className="space-y-3">
              <div>
                <label htmlFor="admin-secret" className="block text-xs font-bold text-[#0F291E] mb-1">
                  {needsAdminSetup ? 'Nueva clave de administrador' : 'Clave de administrador'}
                </label>
                <input
                  id="admin-secret"
                  type="password"
                  autoComplete={needsAdminSetup ? 'new-password' : 'current-password'}
                  value={secretInput}
                  onChange={(e) => {
                    setSecretInput(e.target.value);
                    setSecretError('');
                  }}
                  placeholder="••••••••"
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
                  autoFocus
                />
                {secretError && (
                  <p className="mt-1 text-xs text-[#DC2626] font-medium">{secretError}</p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setAdminModalOpen(false);
                    if (route.mode === 'cms' && !adminToken) {
                      navigate('/');
                    }
                  }}
                  className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-sm font-semibold text-[#334155]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={adminSubmitting}
                  className="px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-sm font-bold"
                >
                  {adminSubmitting
                    ? 'Verificando...'
                    : needsAdminSetup
                      ? 'Guardar clave y entrar'
                      : 'Entrar al panel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Private CMS Modals */}
      {isCms && (
        <>
          <ExperienceFormModal
            isOpen={expFormOpen}
            initialExperience={editingExperience}
            hosts={hosts}
            onClose={() => setExpFormOpen(false)}
            onSave={handleSaveExperience}
          />

          <JsonBackupModal
            isOpen={backupOpen}
            onClose={() => setBackupOpen(false)}
            onExport={handleExportJson}
            onImport={handleImportJson}
            onResetSeed={handleResetSeed}
            hostsCount={hosts.length}
            experiencesCount={experiences.length}
          />
        </>
      )}

      {/* Toast Notification */}
      {isCms && toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-full bg-[#0F291E] text-white text-sm font-semibold shadow-xl border border-white/10"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default App;
