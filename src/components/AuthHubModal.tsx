import {
  BadgeCheck,
  Box,
  Clock,
  Download,
  ExternalLink,
  FolderOpen,
  Gamepad2,
  Globe,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  User,
  Users,
} from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PLACE_TEMPLATES } from '../data/templates';
import { CreatorProfile, RobloxGameSummary, StudioProject } from '../types/studio';

export interface RobloxApiProfilePayload {
  userId: number;
  username: string;
  displayName: string;
  description: string;
  created: string;
  hasVerifiedBadge: boolean;
  isBanned: boolean;
  avatarHeadshotUrl: string | null;
  avatarFullUrl: string | null;
  followersCount: number;
  followingsCount: number;
  friendsCount: number;
  profileUrl: string;
  games: RobloxGameSummary[];
}

interface AuthStatusResponse {
  configured: boolean;
  connected: boolean;
  redirectUri?: string;
  user?: {
    userId: string;
    username: string;
    displayName: string;
    picture?: string;
    profileUrl?: string;
  };
  profile?: RobloxApiProfilePayload | null;
}

interface AuthHubModalProps {
  profile: CreatorProfile | null;
  projects: StudioProject[];
  onSaveProfile: (profile: CreatorProfile) => void;
  onLogout: () => Promise<void> | void;
  onOpenProject: (project: StudioProject) => void;
  onCreateFromTemplate: (templateId: string, name: string, description?: string) => void;
  onDeleteProject: (projectId: string) => void;
  onImportJson: (file: File) => void;
  onExportProjectJson: (project: StudioProject) => void;
  onClose?: () => void;
}

const AVATAR_COLORS = ['#00a2ff', '#e33b3b', '#2ea043', '#8b46ff', '#ff7a29', '#f05ba8'];

function isSafeRobloxUrl(url?: string | null): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && (parsed.hostname === 'www.roblox.com' || parsed.hostname === 'roblox.com');
  } catch {
    return false;
  }
}

function isSafeHttpsImage(url?: string | null): url is string {
  if (!url) return false;
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

export function mapRobloxApiToProfile(
  data: RobloxApiProfilePayload,
  authMode: 'oauth' | 'public_lookup',
  existing?: CreatorProfile | null,
): CreatorProfile {
  return {
    username: data.username,
    displayName: data.displayName || data.username,
    avatarColor: existing?.avatarColor || '#00a2ff',
    accentColor: existing?.accentColor || '#00a2ff',
    rigType: existing?.rigType || 'R15',
    bio: data.description || 'Criador no Roblox',
    createdAt: existing?.createdAt || new Date().toISOString(),
    robloxUserId: data.userId,
    avatarUrl: data.avatarHeadshotUrl,
    avatarFullUrl: data.avatarFullUrl,
    hasVerifiedBadge: data.hasVerifiedBadge,
    followersCount: data.followersCount,
    followingsCount: data.followingsCount,
    friendsCount: data.friendsCount,
    profileUrl: data.profileUrl,
    authMode,
    robloxGames: data.games || [],
    robloxCreated: data.created,
  };
}

function formatCompactCount(n?: number): string {
  if (typeof n !== 'number' || Number.isNaN(n)) return '0';
  return new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
}

const AvatarImg: React.FC<{
  src?: string | null;
  alt: string;
  color: string;
  className: string;
  fallbackTextClass?: string;
}> = ({ src, alt, color, className, fallbackTextClass = 'text-xs' }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (isSafeHttpsImage(src) && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${className} object-cover bg-[#1b1d21]`}
      />
    );
  }
  return (
    <span
      className={`${className} inline-flex items-center justify-center font-bold text-white shrink-0 ${fallbackTextClass}`}
      style={{ backgroundColor: color }}
    >
      {(alt || 'R').charAt(0).toUpperCase()}
    </span>
  );
};

const GameThumb: React.FC<{ iconUrl?: string | null; name: string }> = ({ iconUrl, name }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [iconUrl]);

  if (isSafeHttpsImage(iconUrl) && !failed) {
    return (
      <img
        src={iconUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-36 object-cover bg-[#181a1f]"
      />
    );
  }
  return (
    <div
      className="w-full h-36 flex items-center justify-center text-white/80"
      style={{
        background: 'linear-gradient(135deg, #102a43 0%, #1c4e80 55%, #0f3057 100%)',
      }}
    >
      <Gamepad2 className="w-10 h-10 opacity-70" />
    </div>
  );
};

export const AuthHubModal: React.FC<AuthHubModalProps> = ({
  profile,
  projects,
  onSaveProfile,
  onLogout,
  onOpenProject,
  onCreateFromTemplate,
  onDeleteProject,
  onImportJson,
  onExportProjectJson,
  onClose,
}) => {
  const [step, setStep] = useState<'connect' | 'hub'>(profile ? 'hub' : 'connect');
  const [entryMode, setEntryMode] = useState<'roblox' | 'local'>('roblox');

  // Real Roblox lookup state
  const [robloxHandle, setRobloxHandle] = useState(
    profile?.authMode !== 'local' ? profile?.username || '' : '',
  );
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  // Official OAuth 2.0 state
  const [oauthStatus, setOauthStatus] = useState<AuthStatusResponse | null>(null);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [showOAuthSetupTip, setShowOAuthSetupTip] = useState(false);
  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  // Local profile fallback
  const [localUsername, setLocalUsername] = useState(profile?.username || 'CriadorBR');
  const [localDisplayName, setLocalDisplayName] = useState(profile?.displayName || 'Construtor');
  const [rigType, setRigType] = useState<'R15' | 'R6'>(profile?.rigType || 'R15');
  const [avatarColor, setAvatarColor] = useState(profile?.avatarColor || '#00a2ff');

  // Hub tabs
  const [sidebarTab, setSidebarTab] = useState<'roblox' | 'new' | 'mygames' | 'recent' | 'profile'>(
    profile?.authMode === 'public_lookup' || profile?.authMode === 'oauth' ? 'roblox' : 'new',
  );
  const [tplFilter, setTplFilter] = useState<'all' | 'theme' | 'gameplay'>('all');
  const [newPlaceName, setNewPlaceName] = useState('Meu Jogo');
  const fileRef = useRef<HTMLInputElement>(null);

  const onSaveProfileRef = useRef(onSaveProfile);
  const profileRef = useRef(profile);
  useEffect(() => {
    onSaveProfileRef.current = onSaveProfile;
  }, [onSaveProfile]);
  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  const checkOAuthStatus = useCallback(
    async (applyConnectedProfile = false): Promise<AuthStatusResponse | null> => {
      try {
        const res = await fetch('/api/auth/roblox/status', { credentials: 'include' });
        if (!res.ok) return null;
        const data = (await res.json()) as AuthStatusResponse;
        setOauthStatus(data);

        if (applyConnectedProfile && data.connected) {
          const curr = profileRef.current;
          if (data.profile) {
            onSaveProfileRef.current(mapRobloxApiToProfile(data.profile, 'oauth', curr));
            setStep('hub');
            setSidebarTab('roblox');
          } else if (data.user) {
            onSaveProfileRef.current({
              username: data.user.username,
              displayName: data.user.displayName,
              avatarColor: curr?.avatarColor || '#00a2ff',
              accentColor: curr?.accentColor || '#00a2ff',
              rigType: curr?.rigType || 'R15',
              bio: 'Conta conectada via Roblox OAuth 2.0',
              createdAt: curr?.createdAt || new Date().toISOString(),
              robloxUserId: Number(data.user.userId) || undefined,
              avatarUrl: data.user.picture || null,
              profileUrl: data.user.profileUrl,
              authMode: 'oauth',
              robloxGames: curr?.robloxGames || [],
            });
            setStep('hub');
            setSidebarTab('roblox');
          }
        }
        return data;
      } catch {
        return null;
      }
    },
    [],
  );

  useEffect(() => {
    void checkOAuthStatus(false);
    return () => {
      if (pollTimerRef.current !== null) {
        window.clearInterval(pollTimerRef.current);
      }
    };
  }, [checkOAuthStatus]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (popupRef.current && event.source !== popupRef.current) return;
      const msg = event.data as { type?: string; error?: string } | null;
      if (!msg?.type) return;

      if (pollTimerRef.current !== null) {
        window.clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
      popupRef.current = null;
      setOauthLoading(false);

      if (msg.type === 'OAUTH_AUTH_SUCCESS') {
        setLookupError(null);
        void checkOAuthStatus(true);
      } else if (msg.type === 'OAUTH_AUTH_ERROR') {
        setLookupError(msg.error || 'Não foi possível concluir o login oficial com o Roblox.');
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [checkOAuthStatus]);

  const handleLookupRoblox = async (usernameOverride?: string) => {
    const raw = (usernameOverride ?? robloxHandle).trim().replace(/^@/, '');
    if (!raw) {
      setLookupError('Digite seu @usuário do Roblox para conectar.');
      return;
    }
    setLookupError(null);
    setLookupLoading(true);
    try {
      const res = await fetch(`/api/roblox/profile?username=${encodeURIComponent(raw)}`, {
        credentials: 'include',
      });
      const data = (await res.json()) as RobloxApiProfilePayload & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Não foi possível carregar esse usuário do Roblox.');
      }
      setRobloxHandle(data.username);
      onSaveProfile(mapRobloxApiToProfile(data, 'public_lookup', profile));
      setStep('hub');
      setSidebarTab('roblox');
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Erro ao consultar a API do Roblox.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleSyncCurrentRoblox = async () => {
    if (!profile) return;
    if (profile.authMode === 'local' || (!profile.robloxUserId && !profile.username)) {
      setStep('connect');
      setEntryMode('roblox');
      return;
    }
    setSyncing(true);
    setLookupError(null);
    try {
      const query = profile.robloxUserId
        ? `userId=${encodeURIComponent(String(profile.robloxUserId))}`
        : `username=${encodeURIComponent(profile.username)}`;
      const res = await fetch(`/api/roblox/profile?${query}`, { credentials: 'include' });
      const data = (await res.json()) as RobloxApiProfilePayload & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Erro ao sincronizar com o Roblox.');
      onSaveProfile(
        mapRobloxApiToProfile(
          data,
          profile.authMode === 'oauth' ? 'oauth' : 'public_lookup',
          profile,
        ),
      );
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Falha ao atualizar perfil.');
    } finally {
      setSyncing(false);
    }
  };

  const handleStartOAuth = async () => {
    if (!oauthStatus?.configured) {
      setShowOAuthSetupTip((v) => !v);
      return;
    }
    setLookupError(null);
    setOauthLoading(true);
    try {
      const res = await fetch('/api/auth/roblox/url', { credentials: 'include' });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        throw new Error(data.error || 'Não foi possível iniciar o OAuth do Roblox.');
      }
      const popup = window.open(
        data.url,
        'roblox_oauth_popup',
        'width=560,height=680,menubar=no,toolbar=no,status=no',
      );
      if (!popup) {
        setOauthLoading(false);
        setLookupError('O navegador bloqueou a janela popup. Permita popups para entrar com Roblox OAuth.');
        return;
      }
      popupRef.current = popup;
      pollTimerRef.current = window.setInterval(() => {
        if (!popupRef.current || popupRef.current.closed) {
          if (pollTimerRef.current !== null) {
            window.clearInterval(pollTimerRef.current);
            pollTimerRef.current = null;
          }
          popupRef.current = null;
          setOauthLoading(false);
          void checkOAuthStatus(true);
        }
      }, 600);
    } catch (err) {
      setOauthLoading(false);
      setLookupError(err instanceof Error ? err.message : 'Erro ao abrir login oficial.');
    }
  };

  const handleLocalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = localUsername.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 22) || 'CriadorBR';
    onSaveProfile({
      username: cleanUser,
      displayName: localDisplayName.trim() || cleanUser,
      avatarColor,
      accentColor: avatarColor,
      rigType,
      bio: 'Criador no BloxForge Studio',
      createdAt: profile?.createdAt || new Date().toISOString(),
      authMode: 'local',
      robloxGames: [],
    });
    setStep('hub');
    setSidebarTab('new');
  };

  const filteredTemplates = PLACE_TEMPLATES.filter(
    (t) => tplFilter === 'all' || t.category === tplFilter,
  );

  const displayedProjects =
    sidebarTab === 'recent'
      ? [...projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 8)
      : projects;

  const robloxGames = profile?.robloxGames || [];
  const isRealRobloxAccount = profile?.authMode === 'public_lookup' || profile?.authMode === 'oauth';

  // --- TELA 1: CONECTAR CONTA REAL DO ROBLOX ---
  if (step === 'connect') {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-[#1b1d21] text-[#e6e8ec] overflow-y-auto">
        <div
          className="relative h-56 sm:h-64 shrink-0 flex flex-col items-center justify-center px-6 text-center overflow-hidden border-b border-[#323640]"
          style={{
            background:
              'linear-gradient(135deg, #0b192c 0%, #11304f 45%, #164863 78%, #0f293d 100%)',
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />
          <div className="relative z-10 flex flex-col items-center">
            <div className="w-15 h-15 rounded-xl bg-[#00a2ff] flex items-center justify-center rotate-[-12deg] shadow-2xl border-2 border-[#7ccbff]/60 mb-4">
              <div className="w-5.5 h-5.5 bg-[#0d1f33] rounded-[4px]" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight text-balance">
              Comece a criar seus jogos no BloxForge Studio!
            </h1>
            <p className="text-xs sm:text-sm text-[#c7e0f4] mt-1.5 max-w-lg">
              Conecte sua conta real do Roblox para ver seu avatar, seguidores e jogos publicados de verdade direto no estúdio.
            </p>
          </div>
        </div>

        <main className="flex-1 flex flex-col items-center justify-center px-4 py-8">
          <div className="w-full max-w-[420px] space-y-4">
            {/* Abas: Conta Real vs Local */}
            <div className="grid grid-cols-2 rounded-md bg-[#252830] p-1 border border-[#3d424d] text-xs font-medium">
              <button
                type="button"
                onClick={() => {
                  setEntryMode('roblox');
                  setLookupError(null);
                }}
                className={`py-2 rounded-[4px] transition-colors ${
                  entryMode === 'roblox'
                    ? 'bg-[#00a2ff] text-white'
                    : 'text-[#9ca3af] hover:text-white'
                }`}
              >
                Minha Conta Roblox
              </button>
              <button
                type="button"
                onClick={() => {
                  setEntryMode('local');
                  setLookupError(null);
                }}
                className={`py-2 rounded-[4px] transition-colors ${
                  entryMode === 'local'
                    ? 'bg-[#00a2ff] text-white'
                    : 'text-[#9ca3af] hover:text-white'
                }`}
              >
                Perfil Local (Offline)
              </button>
            </div>

            {entryMode === 'roblox' ? (
              <div className="space-y-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleLookupRoblox();
                  }}
                  className="space-y-3"
                >
                  <div>
                    <label
                      htmlFor="roblox-username"
                      className="block text-xs font-medium text-[#cfd3db] mb-1.5"
                    >
                      Seu @usuário oficial do Roblox
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#6b7280] font-semibold">
                        @
                      </span>
                      <input
                        id="roblox-username"
                        type="text"
                        required
                        autoComplete="username"
                        value={robloxHandle}
                        onChange={(e) => setRobloxHandle(e.target.value)}
                        placeholder="ex: Roblox ou Builderman"
                        className="studio-input w-full h-11 pl-8 pr-3.5 text-sm bg-[#252830] border-[#3d424d]"
                      />
                    </div>
                  </div>

                  {lookupError && (
                    <div className="rounded-md border border-[#7f2d2d] bg-[#361c1c] px-3 py-2 text-xs text-[#fca5a5]">
                      {lookupError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={lookupLoading}
                    className="studio-btn w-full h-11 bg-[#00a2ff] hover:bg-[#008ce0] disabled:opacity-60 text-white font-semibold text-sm rounded-[5px] justify-center"
                  >
                    {lookupLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Buscando perfil e jogos reais...
                      </>
                    ) : (
                      <>
                        <Globe className="w-4 h-4" />
                        Conectar Perfil Real do Roblox
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-center gap-2 text-[11px] text-[#9ca3af]">
                    <span>Testar com:</span>
                    {['Roblox', 'Builderman'].map((sample) => (
                      <button
                        key={sample}
                        type="button"
                        onClick={() => void handleLookupRoblox(sample)}
                        className="text-[#5cc2ff] hover:underline font-medium"
                      >
                        @{sample}
                      </button>
                    ))}
                  </div>
                </form>

                {/* Separador + OAuth 2.0 Oficial */}
                <div className="relative py-1">
                  <div className="border-t border-[#323640]" />
                  <span className="absolute left-1/2 -translate-x-1/2 -top-2 bg-[#1b1d21] px-2.5 text-[10px] uppercase tracking-wider text-[#6b7280]">
                    ou login oficial
                  </span>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={oauthLoading}
                    onClick={() => void handleStartOAuth()}
                    className="studio-btn w-full h-10 bg-[#262a33] hover:bg-[#323744] border border-[#3f4552] text-white font-medium text-xs rounded-[5px] justify-center"
                  >
                    {oauthLoading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Aguardando autorização do Roblox...
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4 text-[#4ade80]" />
                        {oauthStatus?.configured
                          ? 'Entrar com Roblox Oficial (OAuth 2.0)'
                          : 'Login Oficial Roblox (OAuth 2.0 — configurar)'}
                      </>
                    )}
                  </button>

                  {showOAuthSetupTip && !oauthStatus?.configured && (
                    <div className="rounded-md border border-[#364152] bg-[#1f242e] p-3 text-[11px] text-[#cbd5e1] space-y-1.5">
                      <p className="font-semibold text-white">
                        Para ativar o botão de login oficial (OAuth 2.0):
                      </p>
                      <p>
                        Adicione <code className="font-mono text-[#7ccbff]">ROBLOX_CLIENT_ID</code> e{' '}
                        <code className="font-mono text-[#7ccbff]">ROBLOX_CLIENT_SECRET</code> em{' '}
                        <strong>Settings &gt; Secrets</strong> usando o callback:
                      </p>
                      <code className="block break-all rounded bg-[#14171d] px-2 py-1 text-[10px] font-mono text-[#93c5fd]">
                        {oauthStatus?.redirectUri || `${window.location.origin}/auth/callback`}
                      </code>
                    </div>
                  )}
                </div>

                <div className="flex items-start gap-2.5 rounded-md border border-[#2f455c] bg-[#182330] p-3 text-left">
                  <ShieldCheck className="w-4 h-4 text-[#4db8ff] shrink-0 mt-0.5" />
                  <p className="text-[11px] text-[#b8d4ea] leading-relaxed">
                    <strong>100% seguro:</strong> este estúdio nunca pede sua senha do Roblox. Os dados do seu perfil e jogos públicos são buscados diretamente da API oficial do Roblox pelo nosso servidor.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleLocalSubmit} className="space-y-3">
                <input
                  type="text"
                  required
                  value={localUsername}
                  onChange={(e) => setLocalUsername(e.target.value)}
                  placeholder="Nome de usuário (ex: BuilderBR)"
                  aria-label="Nome de usuário"
                  className="studio-input w-full h-11 px-3.5 text-sm bg-[#252830] border-[#3d424d]"
                />
                <input
                  type="text"
                  value={localDisplayName}
                  onChange={(e) => setLocalDisplayName(e.target.value)}
                  placeholder="Nome de exibição no jogo"
                  aria-label="Nome de exibição"
                  className="studio-input w-full h-11 px-3.5 text-sm bg-[#252830] border-[#3d424d]"
                />
                <div className="flex items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-1.5">
                    {AVATAR_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setAvatarColor(hex)}
                        className={`w-6 h-6 rounded transition-transform ${
                          avatarColor === hex ? 'ring-2 ring-white scale-110' : 'opacity-75 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-label={`Cor do avatar ${hex}`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center rounded bg-[#252830] border border-[#3d424d] p-0.5 text-[11px]">
                    {(['R15', 'R6'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRigType(r)}
                        className={`px-2.5 py-1 rounded-[3px] font-medium transition-colors ${
                          rigType === r ? 'bg-[#00a2ff] text-white' : 'text-[#9ca3af] hover:text-white'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="submit"
                  className="studio-btn w-full h-11 bg-[#00a2ff] hover:bg-[#008ce0] text-white font-semibold text-sm rounded-[5px] justify-center"
                >
                  Entrar no Estúdio Local
                </button>
              </form>
            )}

            {profile && (
              <button
                type="button"
                onClick={() => setStep('hub')}
                className="w-full text-center text-xs text-[#9ca3af] hover:text-white pt-1"
              >
                Voltar para o painel de @{profile.username}
              </button>
            )}
          </div>
        </main>

        <footer className="py-4 text-center text-[11px] text-[#6b7280]">
          BloxForge Studio · Integração Oficial com a API Pública do Roblox
        </footer>
      </div>
    );
  }

  // --- TELA 2: HUB PRINCIPAL (MEUS JOGOS DO ROBLOX + TEMPLATES + SALVOS + PERFIL) ---
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#1b1d21] text-[#e6e8ec]">
      <header className="h-12 shrink-0 flex items-center justify-between px-4 bg-[#22242a] border-b border-[#343840]">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 rounded-[4px] bg-[#00a2ff] flex items-center justify-center rotate-[-12deg]">
            <div className="w-2.5 h-2.5 bg-[#22242a] rounded-[1px]" />
          </div>
          <span className="text-sm font-bold text-white whitespace-nowrap">BloxForge Studio</span>
        </div>

        <div className="flex items-center gap-2.5">
          {isRealRobloxAccount && (
            <button
              type="button"
              onClick={() => void handleSyncCurrentRoblox()}
              disabled={syncing}
              className="studio-btn px-2.5 py-1.5 text-xs bg-[#262c38] hover:bg-[#323a4a] text-[#7ccbff] border border-[#3a4a63]"
              title="Atualizar avatar, seguidores e jogos da sua conta Roblox"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Sincronizar</span>
            </button>
          )}

          <input
            ref={fileRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportJson(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="studio-btn px-2.5 py-1.5 text-xs bg-[#2d3038] hover:bg-[#3a3e47] text-[#e6e8ec] border border-[#424650]"
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Abrir .json</span>
          </button>

          {profile && (
            <button
              type="button"
              onClick={() => setSidebarTab('profile')}
              className="studio-btn px-2 py-1 text-xs bg-[#1b1d21] hover:bg-[#2d3038] border border-[#3a3e46] text-[#e6e8ec]"
              title="Ver meu perfil Roblox"
            >
              <AvatarImg
                src={profile.avatarUrl}
                alt={profile.displayName}
                color={profile.avatarColor}
                className="w-5 h-5 rounded-sm"
                fallbackTextClass="text-[10px]"
              />
              <span className="font-medium max-w-[120px] truncate">@{profile.username}</span>
              {profile.hasVerifiedBadge && (
                <BadgeCheck className="w-3.5 h-3.5 text-[#00a2ff] shrink-0" />
              )}
            </button>
          )}

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="studio-btn px-3 py-1.5 text-xs bg-[#00a2ff] hover:bg-[#008ce0] text-white font-semibold"
            >
              Voltar ao Editor
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        {/* Sidebar azul estilo Roblox Studio */}
        <aside className="w-40 sm:w-48 shrink-0 bg-[#0d6ec4] text-white flex flex-col py-4 select-none">
          {[
            { id: 'roblox' as const, label: 'Meus Jogos Roblox', icon: Globe },
            { id: 'new' as const, label: 'Novo', icon: Plus },
            { id: 'mygames' as const, label: 'Salvos no Estúdio', icon: Gamepad2 },
            { id: 'recent' as const, label: 'Recentes', icon: Clock },
            { id: 'profile' as const, label: 'Meu Perfil', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            const active = sidebarTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSidebarTab(item.id)}
                className={`flex flex-col items-center justify-center py-3.5 px-3 gap-1.5 text-xs font-medium text-center transition-colors ${
                  active ? 'bg-black/25 text-white' : 'text-white/85 hover:bg-white/10'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="mt-auto px-3 pt-4 border-t border-white/15">
            <button
              type="button"
              onClick={() => {
                setStep('connect');
                setEntryMode('roblox');
              }}
              className="w-full flex items-center justify-center gap-1.5 py-2 rounded bg-white/10 hover:bg-white/20 text-[11px] font-medium"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Trocar Conta
            </button>
          </div>
        </aside>

        {/* Área Principal */}
        <main className="flex-1 overflow-y-auto p-6 bg-[#1e2024]">
          {lookupError && (
            <div className="max-w-5xl mx-auto mb-4 rounded-md border border-[#7f2d2d] bg-[#361c1c] px-3.5 py-2.5 text-xs text-[#fca5a5]">
              {lookupError}
            </div>
          )}

          {/* ABA 1: MEUS JOGOS REAIS DO ROBLOX */}
          {sidebarTab === 'roblox' && (
            <div className="max-w-5xl mx-auto space-y-6">
              {profile && isRealRobloxAccount ? (
                <>
                  {/* Card resumo da conta oficial */}
                  <div className="rounded-lg border border-[#343840] bg-[#25272d] p-5 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <AvatarImg
                        src={profile.avatarUrl}
                        alt={profile.displayName}
                        color={profile.avatarColor}
                        className="w-16 h-16 rounded-lg border border-[#3f4450]"
                        fallbackTextClass="text-xl"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h2 className="text-lg font-bold text-white truncate">
                            {profile.displayName}
                          </h2>
                          {profile.hasVerifiedBadge && (
                            <BadgeCheck className="w-4 h-4 text-[#00a2ff] shrink-0" />
                          )}
                          <span className="text-[11px] text-[#7ccbff] font-medium">
                            {profile.authMode === 'oauth' ? '· Conectado via OAuth' : '· Perfil oficial'}
                          </span>
                        </div>
                        <p className="text-xs text-[#9ca3af]">
                          @{profile.username}
                          {profile.robloxUserId ? ` · ID ${profile.robloxUserId}` : ''}
                        </p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-[#cfd3db] tabular-nums">
                          <span>
                            <strong className="text-white">{formatCompactCount(profile.followersCount)}</strong>{' '}
                            seguidores
                          </span>
                          <span>
                            <strong className="text-white">{formatCompactCount(profile.friendsCount)}</strong>{' '}
                            amigos
                          </span>
                          <span>
                            <strong className="text-white">{robloxGames.length}</strong>{' '}
                            jogo(s) público(s)
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleSyncCurrentRoblox()}
                        disabled={syncing}
                        className="studio-btn px-3 py-2 text-xs bg-[#2f333c] hover:bg-[#3b404b] text-white border border-[#454a56]"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                        Atualizar
                      </button>
                      {isSafeRobloxUrl(profile.profileUrl) && (
                        <a
                          href={profile.profileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="studio-btn px-3 py-2 text-xs bg-[#00a2ff] hover:bg-[#008ce0] text-white font-semibold"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Abrir no Roblox
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Lista de jogos publicados reais */}
                  <div className="flex items-center justify-between pb-3 border-b border-[#323640]">
                    <div>
                      <h3 className="text-base font-semibold text-white">
                        Experiências Publicadas no Roblox
                      </h3>
                      <p className="text-xs text-[#9ca3af] mt-0.5">
                        Carregadas diretamente da sua conta oficial @{profile.username}.
                      </p>
                    </div>
                  </div>

                  {robloxGames.length === 0 ? (
                    <div className="rounded-md border border-dashed border-[#3d414a] p-10 text-center space-y-3">
                      <Gamepad2 className="w-8 h-8 text-[#6b7280] mx-auto" />
                      <p className="text-sm font-medium text-[#cfd3db]">
                        Nenhum jogo público encontrado nessa conta ainda
                      </p>
                      <p className="text-xs text-[#9ca3af] max-w-md mx-auto">
                        Se seus jogos estiverem privados no Roblox, eles não aparecem na consulta pública. Você pode criar um novo Place agora e exportar em <span className="font-mono text-white">.rbxlx</span>.
                      </p>
                      <button
                        type="button"
                        onClick={() => setSidebarTab('new')}
                        className="studio-btn px-4 py-2 text-xs bg-[#00a2ff] hover:bg-[#008ce0] text-white font-semibold"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Criar Novo Jogo
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {robloxGames.map((game) => (
                        <article
                          key={game.id}
                          className="rounded-md overflow-hidden border border-[#343840] bg-[#25272d] flex flex-col hover:border-[#00a2ff] transition-colors"
                        >
                          <GameThumb iconUrl={game.iconUrl} name={game.name} />
                          <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                            <div>
                              <h4 className="text-sm font-semibold text-white line-clamp-1">
                                {game.name}
                              </h4>
                              <p className="text-xs text-[#9ca3af] mt-1 line-clamp-2 min-h-[2rem]">
                                {game.description || 'Experiência publicada no Roblox.'}
                              </p>
                              <div className="flex items-center gap-3 mt-2 text-[11px] text-[#b4bcc9] tabular-nums">
                                <span>{formatCompactCount(game.placeVisits)} visitas</span>
                                <span>·</span>
                                <span>Atualizado {new Date(game.updated).toLocaleDateString('pt-BR')}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 pt-2.5 border-t border-[#323640]">
                              <button
                                type="button"
                                onClick={() =>
                                  onCreateFromTemplate('baseplate', game.name, game.description)
                                }
                                className="studio-btn flex-1 py-1.5 text-xs bg-[#00a2ff] hover:bg-[#008ce0] text-white font-medium justify-center"
                              >
                                Editar no Estúdio
                              </button>
                              {isSafeRobloxUrl(game.playUrl) && (
                                <a
                                  href={game.playUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Abrir página do jogo no Roblox"
                                  className="studio-btn p-1.5 bg-[#2f333b] hover:bg-[#3e434d] text-[#cfd3db]"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="rounded-lg border border-dashed border-[#3d414a] p-12 text-center space-y-3">
                  <Globe className="w-10 h-10 text-[#4db8ff] mx-auto" />
                  <h2 className="text-base font-semibold text-white">
                    Conecte sua conta real do Roblox
                  </h2>
                  <p className="text-xs text-[#9ca3af] max-w-md mx-auto">
                    Você está usando um perfil local. Informe seu @usuário do Roblox (sem senha) para carregar seu avatar real, seguidores e todos os seus jogos publicados.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('connect');
                      setEntryMode('roblox');
                    }}
                    className="studio-btn px-4 py-2 text-xs bg-[#00a2ff] hover:bg-[#008ce0] text-white font-semibold"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Conectar Minha Conta Roblox
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ABA 2: TEMPLATES (NOVO) */}
          {sidebarTab === 'new' && (
            <div className="max-w-5xl mx-auto">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-6 border-b border-[#323640]">
                <div className="flex items-center gap-6">
                  {[
                    { id: 'all' as const, label: 'Todos os Templates' },
                    { id: 'theme' as const, label: 'Tema' },
                    { id: 'gameplay' as const, label: 'Gameplay' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setTplFilter(tab.id)}
                      className={`pb-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                        tplFilter === tab.id
                          ? 'border-[#00a2ff] text-white'
                          : 'border-transparent text-[#9ca3af] hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <label className="flex items-center gap-2 text-xs text-[#9ca3af]">
                  <span>Nome do Place:</span>
                  <input
                    type="text"
                    value={newPlaceName}
                    onChange={(e) => setNewPlaceName(e.target.value)}
                    className="studio-input px-2.5 py-1.5 text-xs w-44"
                    placeholder="Meu Novo Jogo"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {filteredTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onCreateFromTemplate(tpl.id, newPlaceName.trim() || tpl.name)}
                    className="group text-left rounded-md overflow-hidden border border-[#343840] bg-[#25272d] hover:border-[#00a2ff] transition-colors flex flex-col"
                  >
                    <div
                      className="h-32 w-full relative overflow-hidden flex items-end p-2.5"
                      style={{ background: tpl.previewBg }}
                    >
                      <div className="w-8 h-8 rounded bg-black/35 border border-white/20 flex items-center justify-center text-white">
                        <Box className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="p-3 flex-1 flex flex-col">
                      <h3 className="text-sm font-semibold text-white group-hover:text-[#5cc2ff] transition-colors">
                        {tpl.name}
                      </h3>
                      <p className="text-xs text-[#9ca3af] mt-1 leading-snug line-clamp-2">
                        {tpl.description}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ABA 3/4: PROJETOS SALVOS / RECENTES */}
          {(sidebarTab === 'mygames' || sidebarTab === 'recent') && (
            <div className="max-w-5xl mx-auto">
              <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#323640]">
                <div>
                  <h2 className="text-lg font-semibold text-white">
                    {sidebarTab === 'recent' ? 'Projetos Recentes' : 'Meus Jogos Salvos no Estúdio'}
                  </h2>
                  <p className="text-xs text-[#9ca3af] mt-0.5">
                    Salvos neste navegador para @{profile?.username} · {projects.length} projeto(s)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarTab('new')}
                  className="studio-btn px-3 py-1.5 text-xs bg-[#00a2ff] hover:bg-[#008ce0] text-white font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Novo Jogo
                </button>
              </div>

              {displayedProjects.length === 0 ? (
                <div className="rounded-md border border-dashed border-[#3d414a] p-12 text-center">
                  <FolderOpen className="w-8 h-8 text-[#6b7280] mx-auto mb-3" />
                  <p className="text-sm text-[#cfd3db] font-medium">Nenhum jogo salvo ainda</p>
                  <p className="text-xs text-[#9ca3af] mt-1 mb-4">
                    Escolha um template na aba Novo ou edite um jogo da sua conta Roblox.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSidebarTab('new')}
                    className="studio-btn px-4 py-2 text-xs bg-[#00a2ff] hover:bg-[#008ce0] text-white font-semibold"
                  >
                    Explorar Templates
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {displayedProjects.map((proj) => {
                    const tpl = PLACE_TEMPLATES.find((t) => t.id === proj.templateId);
                    return (
                      <div
                        key={proj.id}
                        className="rounded-md overflow-hidden border border-[#343840] bg-[#25272d] flex flex-col"
                      >
                        <button
                          type="button"
                          onClick={() => onOpenProject(proj)}
                          className="h-28 w-full relative text-left flex items-end p-3 hover:opacity-95 transition-opacity"
                          style={{
                            background: tpl?.previewBg || 'linear-gradient(135deg,#25272d,#3a3f4a)',
                          }}
                        >
                          <span className="text-xs font-medium text-white bg-black/55 px-2 py-0.5 rounded">
                            Abrir no Estúdio
                          </span>
                        </button>
                        <div className="p-3 flex-1 flex flex-col justify-between gap-3">
                          <div>
                            <h3 className="text-sm font-semibold text-white truncate">{proj.name}</h3>
                            <p className="text-[11px] text-[#9ca3af] mt-0.5">
                              {proj.nodes.length} instâncias ·{' '}
                              {new Date(proj.updatedAt).toLocaleDateString('pt-BR')}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 pt-2 border-t border-[#323640]">
                            <button
                              type="button"
                              onClick={() => onOpenProject(proj)}
                              className="studio-btn flex-1 py-1.5 text-xs bg-[#00a2ff] hover:bg-[#008ce0] text-white font-medium justify-center"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => onExportProjectJson(proj)}
                              className="studio-btn p-1.5 bg-[#2f333b] hover:bg-[#3e434d] text-[#cfd3db]"
                              title="Baixar backup .json"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteProject(proj.id)}
                              className="studio-btn p-1.5 bg-[#2f333b] hover:bg-[#5c2626] text-[#f87171]"
                              title="Excluir projeto"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ABA 5: MEU PERFIL COMPLETO */}
          {sidebarTab === 'profile' && profile && (
            <div className="max-w-4xl mx-auto">
              <div className="rounded-lg border border-[#343840] bg-[#25272d] overflow-hidden">
                <div
                  className="h-28 w-full border-b border-[#343840]"
                  style={{
                    background: 'linear-gradient(120deg, #0b192c 0%, #164863 60%, #0d6ec4 100%)',
                  }}
                />
                <div className="p-6 flex flex-col sm:flex-row gap-6 -mt-14">
                  <div className="shrink-0 flex flex-col items-center gap-3">
                    <AvatarImg
                      src={profile.avatarFullUrl || profile.avatarUrl}
                      alt={profile.displayName}
                      color={profile.avatarColor}
                      className="w-36 h-36 rounded-lg border-4 border-[#25272d] shadow-xl bg-[#1a1c22]"
                      fallbackTextClass="text-4xl"
                    />
                    {isSafeRobloxUrl(profile.profileUrl) && (
                      <a
                        href={profile.profileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="studio-btn w-full py-1.5 text-xs bg-[#00a2ff] hover:bg-[#008ce0] text-white font-semibold justify-center"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Ver no Roblox
                      </a>
                    )}
                  </div>

                  <div className="flex-1 pt-2 sm:pt-12 space-y-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-2xl font-bold text-white">{profile.displayName}</h2>
                        {profile.hasVerifiedBadge && (
                          <BadgeCheck className="w-5 h-5 text-[#00a2ff]" />
                        )}
                      </div>
                      <p className="text-sm text-[#9ca3af]">
                        @{profile.username}
                        {profile.robloxUserId ? ` · UserID ${profile.robloxUserId}` : ' · Perfil Local'}
                      </p>
                    </div>

                    {isRealRobloxAccount && (
                      <div className="grid grid-cols-3 gap-3 max-w-md">
                        {[
                          { label: 'Seguidores', value: formatCompactCount(profile.followersCount) },
                          { label: 'Seguindo', value: formatCompactCount(profile.followingsCount) },
                          { label: 'Amigos', value: formatCompactCount(profile.friendsCount) },
                        ].map((stat) => (
                          <div
                            key={stat.label}
                            className="rounded-md bg-[#1c1e24] border border-[#323640] p-3 text-center"
                          >
                            <div className="text-lg font-bold text-white tabular-nums">
                              {stat.value}
                            </div>
                            <div className="text-[11px] text-[#9ca3af]">{stat.label}</div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="space-y-1">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-[#9ca3af]">
                        Sobre
                      </h3>
                      <p className="text-sm text-[#d7dbe2] leading-relaxed whitespace-pre-wrap">
                        {profile.bio || 'Sem descrição no perfil.'}
                      </p>
                    </div>

                    {profile.robloxCreated && (
                      <p className="text-xs text-[#9ca3af] flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5" />
                        Conta criada em {new Date(profile.robloxCreated).toLocaleDateString('pt-BR')}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#323640]">
                      <button
                        type="button"
                        onClick={() => {
                          setStep('connect');
                          setEntryMode('roblox');
                        }}
                        className="studio-btn px-3 py-1.5 text-xs bg-[#2f333b] hover:bg-[#3d424d] text-white"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Trocar Conta
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void onLogout();
                          setStep('connect');
                        }}
                        className="studio-btn px-3 py-1.5 text-xs bg-[#3a2224] hover:bg-[#54282b] text-[#fca5a5]"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sair da Conta
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
