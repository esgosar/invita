import React, { useEffect, useMemo, useState } from 'react';
import { dataService } from './services/dataService.js';
import type {
  AuthSession,
  Experience,
  Host,
  HostAccountSummary,
  Interes,
  NuevaReserva,
  Reserva,
  ReservaEstado,
} from './types/cms';
import type { RemoteStatus } from './services/dataService';
import {
  buildBookingPath,
  buildCmsPath,
  buildExperiencePath,
  buildHostPath,
  buildPublicSearchPath,
  parseAppRoute,
  type AppRoute,
  type CmsTab,
} from './utils/routing';
import {
  getPendingInvitationsForHost,
  normalizeCollaborationState,
} from './utils/cmsLogic';
import { TopNavbar } from './components/TopNavbar';
import { PublicPlatformView } from './components/PublicPlatformView';
import { HostPublicPage } from './components/HostPublicPage';
import { ReservationLookupPage } from './components/ReservationLookupPage';
import { ExperienceImportModal } from './components/ExperienceImportModal';
import { ReservationsPanel } from './components/ReservationsPanel';
import { SyncStatusBanner } from './components/SyncStatusBanner';
import { ExperienceDetailPage } from './components/ExperienceDetailPage';
import { ExperiencesCmsModule } from './components/ExperiencesCmsModule';
import { HostsCmsModule } from './components/HostsCmsModule';
import { ExperienceFormModal } from './components/ExperienceFormModal';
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

  // Auth modal & in-memory Bearer session
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [hostAccounts, setHostAccounts] = useState<HostAccountSummary[]>([]);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [adminSubmitting, setAdminSubmitting] = useState(false);
  const [usernameInput, setUsernameInput] = useState('');
  const [secretInput, setSecretInput] = useState('');
  const [secretError, setSecretError] = useState('');

  // Shared modals
  const [expFormOpen, setExpFormOpen] = useState(false);
  const [editingExperience, setEditingExperience] = useState<Experience | null>(
    null,
  );
  const [backupOpen, setBackupOpen] = useState(false);
  const [remoteStatus, setRemoteStatus] = useState<RemoteStatus>('unknown');
  const [publishingData, setPublishingData] = useState(false);
  const [reservas, setReservas] = useState<Reserva[]>([]);
  const [importOpen, setImportOpen] = useState(false);
  const [intereses, setIntereses] = useState<Interes[]>([]);
  const [formNotice, setFormNotice] = useState('');
  const [reservasLoading, setReservasLoading] = useState(false);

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

  const loadHostAccounts = async (token: string) => {
    try {
      const res = await fetch('/api/cuentas', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        setHostAccounts(Array.isArray(data.accounts) ? data.accounts : []);
      }
    } catch {
      // ignore non-fatal fetch error
    }
  };

  useEffect(() => {
    // Primero se consulta el servidor (si tiene datos, son la fuente de verdad)
    dataService.init().then((st) => {
      setRemoteStatus(st.status);
      loadAll();
    });

    // Errores de guardado (sin conexión, permisos, fotos repetidas…) como aviso
    const handleRejection = (e: PromiseRejectionEvent) => {
      const msg = e.reason instanceof Error ? e.reason.message : '';
      if (msg) {
        e.preventDefault();
        setToastMessage(msg);
      }
    };
    window.addEventListener('unhandledrejection', handleRejection);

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
      window.removeEventListener('unhandledrejection', handleRejection);
    };
  }, []);

  // El servicio de datos necesita el token para guardar en el servidor
  useEffect(() => {
    dataService.setAuthToken(adminToken);
  }, [adminToken]);

  const loadReservations = async () => {
    if (!adminToken || !session) return;
    setReservasLoading(true);
    try {
      const list = await dataService.listReservations();
      setReservas(
        session.role === 'host' && session.hostId
          ? list.filter((r) => (r.anfitrionesIds || []).includes(session.hostId as string))
          : list,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudieron cargar las reservas.');
    } finally {
      setReservasLoading(false);
    }
  };

  const loadInterests = async () => {
    try {
      setIntereses(await dataService.listInterests());
    } catch {
      // no crítico
    }
  };

  useEffect(() => {
    if (adminToken && session) {
      loadReservations();
      loadInterests();
    } else {
      setReservas([]);
      setIntereses([]);
    }
  }, [adminToken, session]);

  const interesadosPorExp = useMemo(() => {
    const map: Record<string, Interes[]> = {};
    for (const i of intereses) (map[i.experienciaId] ||= []).push(i);
    return map;
  }, [intereses]);

  const handleRepeatExperience = (exp: Experience) => {
    if (!canManageExperience(exp)) return;
    const n = (interesadosPorExp[exp.id] || []).reduce((a, i) => a + (i.personas || 1), 0);
    setFormNotice(
      n > 0
        ? `Elegí las nuevas fechas. ${n} ${n === 1 ? 'persona está interesada' : 'personas están interesadas'}: avisales cuando la publiques.`
        : 'Elegí las nuevas fechas en "¿Cuándo se vive?".',
    );
    setEditingExperience({ ...exp, fechaSalida: '', fechasRepeticion: [], seRepite: false });
    setExpFormOpen(true);
  };

  const handleUpdateReservation = async (codigo: string, estado: ReservaEstado) => {
    const updated = await dataService.updateReservationStatus(codigo, estado, session?.label);
    setReservas((prev) => prev.map((r) => (r.codigo === codigo ? updated : r)));
    setExperiences(await dataService.getExperiences());
    showToast(
      estado === 'pagada'
        ? `Reserva ${codigo} marcada como pagada.`
        : estado === 'cancelada'
          ? `Reserva ${codigo} cancelada. Los cupos volvieron a la experiencia.`
          : `Reserva ${codigo} volvió a pendiente de pago.`,
    );
  };

  const handlePublishLocalData = async () => {
    setPublishingData(true);
    try {
      const published = await dataService.publishLocalData();
      setHosts(published.hosts);
      setExperiences(published.experiences);
      setRemoteStatus(dataService.getRemoteStatus().status);
      showToast('Datos publicados en el servidor. Ya los ven todos los visitantes.');
    } finally {
      setPublishingData(false);
    }
  };

  const openAdminAccessModal = async () => {
    if (adminToken && session) {
      navigate(buildCmsPath('experiences'));
      return;
    }
    setUsernameInput('');
    setSecretInput('');
    setSecretError('');
    try {
      const res = await fetch('/api/admin/status', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        const setupNeeded = Boolean(data.needsSetup);
        setNeedsAdminSetup(setupNeeded);
        setAdminConfigured(data.configured !== false);
        if (setupNeeded) {
          setUsernameInput('admin');
        }
      }
    } catch {
      // Keep default login mode on transient error
    }
    setAdminModalOpen(true);
  };

  // Keyboard shortcut Ctrl + Shift + A to open login modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toUpperCase() === 'A') {
        e.preventDefault();
        openAdminAccessModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [adminToken, session]);

  // Require authentication if user navigates directly to CMS hash without an active session
  useEffect(() => {
    if (route.mode === 'cms' && (!adminToken || !session) && !adminModalOpen) {
      openAdminAccessModal();
    }
  }, [route.mode, adminToken, session]);

  // Load host credentials list for admin
  useEffect(() => {
    if (adminToken && session?.role === 'admin') {
      loadHostAccounts(adminToken);
    } else {
      setHostAccounts([]);
    }
  }, [adminToken, session?.role]);

  // Toggle body styling between public storefront/detail page and private CMS
  const isAuthenticated = Boolean(adminToken && session);
  const isCms = route.mode === 'cms' && isAuthenticated;

  const activeDetailExperience = useMemo(() => {
    if (route.mode !== 'experience') return null;
    if (!route.id) return experiences[0] || null;
    return experiences.find((e) => e.id === route.id) || null;
  }, [route, experiences]);

  useEffect(() => {
    document.body.classList.toggle('invita-public-body', !isCms);
    return () => {
      document.body.classList.remove('invita-public-body');
    };
  }, [isCms]);

  // Update page metadata so private CMS routes stay noindex and title matches context
  useEffect(() => {
    if (isCms) {
      document.title =
        session?.role === 'host'
          ? `INVITÁ · ${session.label}`
          : 'INVITÁ · Gestión Privada';
    } else if (route.mode === 'host') {
      const h = hosts.find((x) => x.id === route.id);
      document.title = h ? `${h.nombre} — Anfitrión en INVITÁ` : 'Anfitrión — INVITÁ';
    } else if (route.mode === 'experience') {
      document.title = activeDetailExperience
        ? `${activeDetailExperience.titulo} — INVITÁ`
        : 'Experiencia — INVITÁ';
    } else {
      document.title = 'INVITÁ — Lo importante es la gente';
    }

    let robotsMeta = document.querySelector('meta[name="robots"]');
    if (isCms) {
      if (!robotsMeta) {
        robotsMeta = document.createElement('meta');
        robotsMeta.setAttribute('name', 'robots');
        document.head.appendChild(robotsMeta);
      }
      robotsMeta.setAttribute('content', 'noindex, nofollow');
    } else if (robotsMeta) {
      robotsMeta.remove();
    }
  }, [isCms, session, route, activeDetailExperience, hosts]);

  const isHostSession = session?.role === 'host' && Boolean(session.hostId);
  // El sitio público nunca muestra las experiencias ocultas
  const publicExperiences = useMemo(() => experiences.filter((e) => !e.oculta), [experiences]);
  const scopedHost = useMemo<Host | null>(() => {
    if (!isHostSession || !session?.hostId) return null;
    return (
      hosts.find((h) => h.id === session.hostId) || {
        id: session.hostId,
        tipo: 'Guía Individual',
        nombre: session.label,
        insignia: 'Verificado',
        especialidad: '',
        fotoUrl: '/img/alatorre-logo.png',
        biografia: '',
        rating: 5,
        exploradoresAtendidos: 0,
        estado: 'Activo',
      }
    );
  }, [isHostSession, session, hosts]);

  const cmsExperiences = useMemo(() => {
    if (!isHostSession || !session?.hostId) return experiences;
    return experiences.filter(
      (exp) =>
        Array.isArray(exp.anfitrionesIds) &&
        exp.anfitrionesIds.includes(session.hostId!),
    );
  }, [experiences, isHostSession, session]);

  const canManageExperience = (exp: Experience): boolean => {
    if (!session) return false;
    if (session.role === 'admin') return true;
    return Boolean(
      session.hostId &&
        Array.isArray(exp.anfitrionesIds) &&
        exp.anfitrionesIds.includes(session.hostId),
    );
  };

  const pendingInvitations = useMemo(() => {
    if (!isHostSession || !session?.hostId) return [];
    return getPendingInvitationsForHost(session.hostId, experiences);
  }, [isHostSession, session?.hostId, experiences]);

  // Experience handlers (enforcing host scoping & collaboration invites)
  const handleSaveExperience = async (
    payload: Omit<Experience, 'id'> & { id?: string },
  ) => {
    if (!session) return;
    const lockedId =
      session.role === 'host' && session.hostId ? session.hostId : undefined;

    if (lockedId && payload.id) {
      const existing = experiences.find((e) => e.id === payload.id);
      if (!existing || !canManageExperience(existing)) {
        showToast('No tenés permiso para editar esta experiencia.');
        return;
      }
    }

    const previousPending = payload.id
      ? experiences.find((e) => e.id === payload.id)?.invitacionesPendientesIds || []
      : [];

    const collab = normalizeCollaborationState(
      payload.anfitrionesIds || [],
      payload.invitacionesPendientesIds || [],
      lockedId,
    );

    const safePayload: Omit<Experience, 'id'> & { id?: string } = {
      ...payload,
      anfitrionesIds: collab.anfitrionesIds,
      invitacionesPendientesIds: collab.invitacionesPendientesIds,
    };

    const isEdit = Boolean(safePayload.id);
    const existingForBase = safePayload.id
      ? experiences.find((e) => e.id === safePayload.id)
      : undefined;
    await dataService.saveExperience({
      ...safePayload,
      _cuposBase: existingForBase ? Number(existingForBase.cuposDisponibles) : undefined,
    });
    const next = await dataService.getExperiences();
    setExperiences(next);

    const newInviteIds = collab.invitacionesPendientesIds.filter(
      (id) => !previousPending.includes(id),
    );
    if (newInviteIds.length > 0) {
      const invitedNames = newInviteIds
        .map((id) => hosts.find((h) => h.id === id)?.nombre)
        .filter(Boolean)
        .join(', ');
      showToast(
        invitedNames
          ? `Guardado. Invitación para colaborar enviada a ${invitedNames}.`
          : 'Guardado. Invitaciones de colaboración enviadas.',
      );
      return;
    }

    showToast(
      isEdit
        ? 'Experiencia actualizada y reflejada en el sitio público.'
        : 'Nueva experiencia publicada en INVITÁ.',
    );
  };

  const handleAcceptInvitation = async (exp: Experience) => {
    if (!session?.hostId) return;
    const next = await dataService.respondCollaborationInvite(
      exp.id,
      session.hostId,
      true,
    );
    setExperiences(next);
    showToast(`Aceptaste colaborar en "${exp.titulo}".`);
  };

  const handleDeclineInvitation = async (exp: Experience) => {
    if (!session?.hostId) return;
    const next = await dataService.respondCollaborationInvite(
      exp.id,
      session.hostId,
      false,
    );
    setExperiences(next);
    showToast(`Rechazaste la invitación de "${exp.titulo}".`);
  };

  const handleReservationConfirmed = async (nueva: NuevaReserva) => {
    const result = await dataService.createReservation(nueva);
    setExperiences(await dataService.getExperiences());
    return result.reserva;
  };

  const handleDuplicateExperience = async (exp: Experience) => {
    if (!canManageExperience(exp)) {
      showToast('No tenés permiso para duplicar esta experiencia.');
      return;
    }
    const draft = await dataService.buildDuplicateDraft(exp.id);
    setEditingExperience({ ...draft, id: '' } as Experience);
    setExpFormOpen(true);
    showToast('Copia lista: subí fotos originales y publicala.');
  };

  const handleDeleteExperience = async (exp: Experience) => {
    if (!canManageExperience(exp)) {
      showToast('No tenés permiso para eliminar esta experiencia.');
      return;
    }
    const next = await dataService.deleteExperience(exp.id);
    setExperiences(next);
    showToast(`Experiencia "${exp.titulo}" eliminada.`);
  };

  // Host handlers (admin only)
  const handleSaveHost = async (payload: Omit<Host, 'id'> & { id?: string }) => {
    if (session?.role !== 'admin') return;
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
    if (session?.role !== 'admin') return;
    const result = await dataService.deleteHost(host.id);
    setHosts(result.hosts);
    setExperiences(result.experiences);
    showToast(`Perfil de ${host.nombre} eliminado.`);
  };

  /**
   * Vincula una cuenta existente a un anfitrión (sin clave) o crea una cuenta
   * nueva (con clave). Las cuentas se guardan en la base de datos.
   */
  const handleSaveHostCredentials = async (payload: {
    hostId: string;
    username: string;
    password?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (!adminToken || session?.role !== 'admin') {
      return { ok: false, error: 'Permisos insuficientes.' };
    }
    try {
      const res = await fetch('/api/cuentas', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.error || 'No se pudo guardar el acceso.' };
      }
      setHostAccounts(Array.isArray(data.accounts) ? data.accounts : []);
      const hostName = hosts.find((h) => h.id === payload.hostId)?.nombre || 'el anfitrión';
      showToast(
        payload.password
          ? `Cuenta @${payload.username} creada para ${hostName}.`
          : `Cuenta @${payload.username} vinculada a ${hostName}.`,
      );
      return { ok: true };
    } catch {
      return { ok: false, error: 'Error de conexión con el servidor.' };
    }
  };

  const handleRemoveHostCredentials = async (username: string) => {
    if (!adminToken || session?.role !== 'admin') return;
    const res = await fetch(`/api/cuentas/${encodeURIComponent(username)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'No se pudo quitar el acceso.');
    setHostAccounts(Array.isArray(data.accounts) ? data.accounts : []);
    showToast(`Cuenta @${username} desvinculada.`);
  };

  // Backup handlers (admin only)
  const handleExportJson = async () => {
    if (session?.role !== 'admin') return;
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
    if (session?.role !== 'admin') return;
    const imported = await dataService.importDatabaseJson(data);
    setHosts(imported.hosts);
    setExperiences(imported.experiences);
    showToast(
      `Importados ${imported.hosts.length} anfitriones y ${imported.experiences.length} experiencias.`,
    );
  };

  const handleResetSeed = async () => {
    if (session?.role !== 'admin') return;
    const seeded = await dataService.resetToSeedData();
    setHosts(seeded.hosts);
    setExperiences(seeded.experiences);
    showToast('Base de datos restaurada con los datos iniciales de Guatemala.');
  };

  const handleCmsTabChange = (tab: CmsTab) => {
    if (session?.role !== 'admin' && tab === 'hosts') {
      navigate(buildCmsPath('experiences'));
      return;
    }
    navigate(buildCmsPath(tab));
  };

  const handleLogout = async () => {
    const token = adminToken;
    dataService.setAuthToken(null);
    dataService.init().then(() => loadAll());
    setAdminToken(null);
    setSession(null);
    setHostAccounts([]);
    setExpFormOpen(false);
    setBackupOpen(false);
    navigate('/');
    if (token) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // ignore logout cleanup errors
      }
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUsername = usernameInput.trim().toLowerCase();
    if (!cleanUsername) {
      setSecretError('Ingresá tu usuario para continuar.');
      return;
    }
    if (!secretInput) {
      setSecretError('Ingresá tu clave para continuar.');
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
        body: JSON.stringify({ username: cleanUsername, password: secretInput }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token || !data.session) {
        setSecretError(data.error || 'Usuario o clave incorrectos.');
        return;
      }
      dataService.setAuthToken(data.token);
      setAdminToken(data.token);
      setSession(data.session as AuthSession);
      setNeedsAdminSetup(false);
      setAdminModalOpen(false);
      setUsernameInput('');
      setSecretInput('');
      setSecretError('');
      navigate(buildCmsPath('experiences'));
      // Con sesión también se traen las experiencias ocultas
      dataService.init().then(() => loadAll());
    } catch {
      setSecretError('Error de conexión con el servidor.');
    } finally {
      setAdminSubmitting(false);
    }
  };

  const activeCmsTab: CmsTab =
    isCms && session?.role === 'admin' && route.mode === 'cms'
      ? route.tab
      : 'experiences';

  return (
    <div
      className={
        isCms
          ? 'min-h-screen flex flex-col bg-[#F6F5F1] text-[#111815]'
          : 'min-h-screen flex flex-col'
      }
    >
      {isCms && session && (
        <TopNavbar
          session={session}
          activeTab={activeCmsTab}
          onChangeTab={handleCmsTabChange}
          onOpenPublicSite={() => navigate('/')}
          onOpenBackup={() => setBackupOpen(true)}
          onQuickCreateExperience={() => {
            setEditingExperience(null);
            setExpFormOpen(true);
          }}
          onLogout={handleLogout}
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
          {!isCms && route.mode === 'public' && (
            <PublicPlatformView
              hosts={hosts}
              experiences={publicExperiences}
              initialQuery={route.query || ''}
              onSelectExperience={(exp) => navigate(buildExperiencePath(exp.id))}
              onSelectHost={(host) => navigate(buildHostPath(host.id))}
              onFindBooking={() => navigate(buildBookingPath())}
              onRequestAdminAccess={openAdminAccessModal}
              isAuthenticated={isAuthenticated}
            />
          )}

          {!isCms && route.mode === 'booking' && (
            <ReservationLookupPage
              initialCode={route.codigo}
              experiences={experiences}
              onNavigateHome={() => navigate(buildPublicSearchPath(''))}
              onSearchCode={(code) => {
                window.history.replaceState({}, '', buildBookingPath(code));
              }}
              onSelectExperience={(id) => navigate(buildExperiencePath(id))}
              onRequestLogin={openAdminAccessModal}
              isAuthenticated={isAuthenticated}
            />
          )}

          {!isCms && route.mode === 'host' && (
            <HostPublicPage
              host={hosts.find((h) => h.id === route.id) || null}
              hosts={hosts}
              experiences={publicExperiences}
              onNavigateHome={() => navigate(buildPublicSearchPath(''))}
              onSelectExperience={(exp) => navigate(buildExperiencePath(exp.id))}
              onFindBooking={() => navigate(buildBookingPath())}
              onRequestLogin={openAdminAccessModal}
              isAuthenticated={isAuthenticated}
            />
          )}

          {!isCms && route.mode === 'experience' && (
            <ExperienceDetailPage
              experience={activeDetailExperience}
              allExperiences={publicExperiences}
              hosts={hosts}
              isAuthenticatedCms={isAuthenticated}
              onNavigateHome={(searchQuery) =>
                navigate(buildPublicSearchPath(searchQuery || ''))
              }
              onSelectExperience={(exp) => navigate(buildExperiencePath(exp.id))}
              onSelectHost={(host) => navigate(buildHostPath(host.id))}
              onFindBooking={(code) => navigate(buildBookingPath(code || ''))}
              onRequestAdminAccess={openAdminAccessModal}
              onReservationConfirmed={handleReservationConfirmed}
              onInterest={async (nuevo) => {
                await dataService.createInterest(nuevo);
              }}
            />
          )}

          {isCms && activeCmsTab === 'experiences' && (
            <ExperiencesCmsModule
              experiences={cmsExperiences}
              hosts={hosts}
              scopedHost={scopedHost}
              pendingInvitations={pendingInvitations}
              onCreateExperience={() => {
                setFormNotice('');
                setEditingExperience(null);
                setExpFormOpen(true);
              }}
              onEditExperience={(exp) => {
                if (!canManageExperience(exp)) return;
                setFormNotice('');
                setEditingExperience(exp);
                setExpFormOpen(true);
              }}
              onDuplicateExperience={handleDuplicateExperience}
              onDeleteExperience={handleDeleteExperience}
              onPreviewExperience={(exp) => navigate(buildExperiencePath(exp.id))}
              onAcceptInvitation={handleAcceptInvitation}
              onDeclineInvitation={handleDeclineInvitation}
              interesados={interesadosPorExp}
              onRepeatExperience={handleRepeatExperience}
              onDeleteInterest={async (id) => {
                await dataService.deleteInterest(id);
                setIntereses((prev) => prev.filter((i) => i.id !== id));
              }}
              onImportExperiences={
                session?.role === 'admin' ? () => setImportOpen(true) : undefined
              }
              topSlot={
                <>
                  <SyncStatusBanner
                    status={remoteStatus}
                    isAdmin={session?.role === 'admin'}
                    publishing={publishingData}
                    onPublish={handlePublishLocalData}
                  />
                  <ReservationsPanel
                    reservas={reservas}
                    experiences={experiences}
                    loading={reservasLoading}
                    isAdmin={session?.role === 'admin'}
                    onRefresh={loadReservations}
                    onUpdateStatus={handleUpdateReservation}
                    onPreviewExperience={(id) => navigate(buildExperiencePath(id))}
                  />
                </>
              }
            />
          )}

          {isCms && session?.role === 'admin' && activeCmsTab === 'hosts' && (
            <HostsCmsModule
              hosts={hosts}
              experiences={experiences}
              hostAccounts={hostAccounts}
              onSaveHost={handleSaveHost}
              onDeleteHost={handleDeleteHost}
              onOpenExperience={(exp) => navigate(buildExperiencePath(exp.id))}
              onSaveHostCredentials={handleSaveHostCredentials}
              onRemoveHostCredentials={handleRemoveHostCredentials}
            />
          )}
        </div>
      )}

      {/* User & Passcode Login Modal */}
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
                  {needsAdminSetup
                    ? 'Configurá tu acceso principal'
                    : 'Ingresá a tu panel'}
                </h3>
                <p className="text-xs text-[#64748B]">
                  {!adminConfigured
                    ? 'Falta configurar ADMIN_PASSCODE o HOST_ACCOUNTS en Cloudflare Pages.'
                    : needsAdminSetup
                      ? 'Definí el usuario y clave principal (mínimo 6 caracteres) para empezar.'
                      : 'Usá tu usuario de agencia, guía anfitrión o administrador.'}
                </p>
              </div>
            </div>

            <form onSubmit={handleAdminSubmit} className="space-y-3">
              <div>
                <label htmlFor="admin-username" className="block text-xs font-bold text-[#0F291E] mb-1">
                  Usuario
                </label>
                <input
                  id="admin-username"
                  type="text"
                  autoComplete="username"
                  value={usernameInput}
                  onChange={(e) => {
                    setUsernameInput(e.target.value);
                    setSecretError('');
                  }}
                  placeholder="ej. alatorre o admin"
                  className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
                  autoFocus
                />
              </div>

              <div>
                <label htmlFor="admin-secret" className="block text-xs font-bold text-[#0F291E] mb-1">
                  Clave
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
                />
                {secretError && (
                  <p className="mt-1.5 text-xs text-[#DC2626] font-medium">{secretError}</p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setAdminModalOpen(false);
                    if (route.mode === 'cms' && !isAuthenticated) {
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
                      ? 'Guardar y entrar'
                      : 'Entrar'}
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
            experiences={experiences}
            lockedHostId={isHostSession ? session?.hostId : undefined}
            onClose={() => {
              setExpFormOpen(false);
              setFormNotice('');
            }}
            onSave={handleSaveExperience}
            notice={formNotice}
          />

          {importOpen && session?.role === 'admin' && (
              <ExperienceImportModal
                hosts={hosts}
                experiences={experiences}
                onImport={async (exp) => {
                  await dataService.importExperience(exp);
                }}
                onDone={async () => setExperiences(await dataService.getExperiences())}
                onClose={() => setImportOpen(false)}
              />
          )}
          {session?.role === 'admin' && (
            <JsonBackupModal
              isOpen={backupOpen}
              onClose={() => setBackupOpen(false)}
              onExport={handleExportJson}
              onImport={handleImportJson}
              onResetSeed={handleResetSeed}
              hostsCount={hosts.length}
              experiencesCount={experiences.length}
            />
          )}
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
