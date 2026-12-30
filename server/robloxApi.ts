// Safe server-side client for official public Roblox REST APIs (no password/cookie required)

export interface RobloxPublicGame {
  id: number;
  name: string;
  description: string;
  rootPlaceId: number;
  placeVisits: number;
  created: string;
  updated: string;
  iconUrl: string | null;
  playUrl: string;
}

export interface RobloxFullProfile {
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
  games: RobloxPublicGame[];
}

const ALLOWED_USERNAME_RE = /^[a-zA-Z0-9_]{3,20}$/;

async function fetchJsonWithTimeout<T>(
  url: string,
  init: RequestInit = {},
  timeoutMs = 8000,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'BloxForgeStudio/1.0',
        ...(init.headers || {}),
      },
    });
    if (!res.ok) {
      throw new Error(`Roblox API HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function lookupRobloxUserId(rawUsername: string): Promise<{
  id: number;
  name: string;
  displayName: string;
  hasVerifiedBadge: boolean;
} | null> {
  const username = rawUsername.trim().replace(/^@/, '');
  if (!ALLOWED_USERNAME_RE.test(username)) {
    throw new Error('Nome de usuário inválido. Use 3 a 20 letras, números ou _.');
  }

  const resp = await fetchJsonWithTimeout<{
    data?: Array<{
      requestedUsername: string;
      hasVerifiedBadge: boolean;
      id: number;
      name: string;
      displayName: string;
    }>;
  }>('https://users.roblox.com/v1/usernames/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      usernames: [username],
      excludeBannedUsers: false,
    }),
  });

  const user = resp.data?.[0];
  if (!user || typeof user.id !== 'number') return null;
  return {
    id: user.id,
    name: user.name,
    displayName: user.displayName || user.name,
    hasVerifiedBadge: Boolean(user.hasVerifiedBadge),
  };
}

export async function fetchRobloxProfileById(userId: number): Promise<RobloxFullProfile> {
  if (!Number.isInteger(userId) || userId <= 0) {
    throw new Error('ID de usuário Roblox inválido.');
  }

  const [detail, headshot, fullBody, followers, followings, friends, gamesResp] =
    await Promise.all([
      fetchJsonWithTimeout<{
        id: number;
        name: string;
        displayName: string;
        description: string;
        created: string;
        isBanned: boolean;
        hasVerifiedBadge: boolean;
      }>(`https://users.roblox.com/v1/users/${userId}`),
      fetchJsonWithTimeout<{ data?: Array<{ imageUrl?: string }> }>(
        `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${userId}&size=150x150&format=Png&isCircular=false`,
      ).catch(() => ({ data: [] })),
      fetchJsonWithTimeout<{ data?: Array<{ imageUrl?: string }> }>(
        `https://thumbnails.roblox.com/v1/users/avatar?userIds=${userId}&size=352x352&format=Png&isCircular=false`,
      ).catch(() => ({ data: [] })),
      fetchJsonWithTimeout<{ count?: number }>(
        `https://friends.roblox.com/v1/users/${userId}/followers/count`,
      ).catch(() => ({ count: 0 })),
      fetchJsonWithTimeout<{ count?: number }>(
        `https://friends.roblox.com/v1/users/${userId}/followings/count`,
      ).catch(() => ({ count: 0 })),
      fetchJsonWithTimeout<{ count?: number }>(
        `https://friends.roblox.com/v1/users/${userId}/friends/count`,
      ).catch(() => ({ count: 0 })),
      fetchJsonWithTimeout<{
        data?: Array<{
          id: number;
          name: string;
          description?: string;
          rootPlace?: { id: number };
          placeVisits?: number;
          created: string;
          updated: string;
        }>;
      }>(
        `https://games.roblox.com/v2/users/${userId}/games?accessFilter=2&limit=50&sortOrder=Desc`,
      ).catch(() => ({ data: [] })),
    ]);

  const rawGames = gamesResp.data ?? [];
  const iconMap = new Map<number, string>();
  if (rawGames.length > 0) {
    const ids = rawGames.map((g) => g.id).slice(0, 50).join(',');
    const iconsResp = await fetchJsonWithTimeout<{
      data?: Array<{ targetId: number; imageUrl?: string }>;
    }>(
      `https://thumbnails.roblox.com/v1/games/icons?universeIds=${ids}&returnPolicy=PlaceHolder&size=256x256&format=Png&isCircular=false`,
    ).catch(() => ({ data: [] }));
    for (const item of iconsResp.data ?? []) {
      if (item.targetId && item.imageUrl) {
        iconMap.set(item.targetId, item.imageUrl);
      }
    }
  }

  const games: RobloxPublicGame[] = rawGames.map((g) => {
    const rootPlaceId = g.rootPlace?.id ?? 0;
    return {
      id: g.id,
      name: g.name,
      description: g.description || '',
      rootPlaceId,
      placeVisits: g.placeVisits ?? 0,
      created: g.created,
      updated: g.updated,
      iconUrl: iconMap.get(g.id) ?? null,
      playUrl: rootPlaceId > 0 ? `https://www.roblox.com/games/${rootPlaceId}` : `https://www.roblox.com/users/${userId}/profile`,
    };
  });

  return {
    userId: detail.id,
    username: detail.name,
    displayName: detail.displayName || detail.name,
    description: detail.description || '',
    created: detail.created,
    hasVerifiedBadge: Boolean(detail.hasVerifiedBadge),
    isBanned: Boolean(detail.isBanned),
    avatarHeadshotUrl: headshot.data?.[0]?.imageUrl ?? null,
    avatarFullUrl: fullBody.data?.[0]?.imageUrl ?? null,
    followersCount: followers.count ?? 0,
    followingsCount: followings.count ?? 0,
    friendsCount: friends.count ?? 0,
    profileUrl: `https://www.roblox.com/users/${detail.id}/profile`,
    games,
  };
}

// --- Real Roblox Creator Store (Toolbox Service v2 public endpoint) ---

export type RobloxStoreCategory = 'Model' | 'MeshPart' | 'Audio' | 'Decal' | 'Plugin';

const ALLOWED_STORE_CATEGORIES = new Set<RobloxStoreCategory>([
  'Model',
  'MeshPart',
  'Audio',
  'Decal',
  'Plugin',
]);

export interface RobloxStoreAssetItem {
  id: number;
  name: string;
  description: string;
  assetTypeId: number;
  category: RobloxStoreCategory;
  categoryPath: string;
  creatorName: string;
  creatorUserId: number;
  creatorVerified: boolean;
  upVotePercent: number;
  voteCount: number;
  hasScripts: boolean;
  scriptCount: number;
  triangles: number;
  isFree: boolean;
  priceDisplay: string;
  thumbnailUrl: string | null;
  storeUrl: string;
}

export interface RobloxStoreSearchResult {
  items: RobloxStoreAssetItem[];
  nextPageToken: string | null;
  availableFacets: string[];
}

const MAX_THUMB_CACHE = 500;
const thumbUrlCache = new Map<number, { url: string; expiresAt: number }>();

function cacheThumbUrl(assetId: number, url: string): void {
  if (!url.startsWith('https://')) return;
  const now = Date.now();
  while (thumbUrlCache.size >= MAX_THUMB_CACHE) {
    const oldest = thumbUrlCache.keys().next().value;
    if (oldest === undefined) break;
    thumbUrlCache.delete(oldest);
  }
  thumbUrlCache.set(assetId, { url, expiresAt: now + 6 * 60 * 60 * 1000 });
}

function getCachedThumbUrl(assetId: number): string | null {
  const entry = thumbUrlCache.get(assetId);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    thumbUrlCache.delete(assetId);
    return null;
  }
  return entry.url;
}

interface RawToolboxAsset {
  voting?: {
    voteCount?: number;
    upVotePercent?: number;
  };
  creator?: {
    userId?: number;
    name?: string;
    verified?: boolean;
  };
  creatorStoreProduct?: {
    purchasePrice?: {
      currencyCode?: string;
      quantity?: {
        significand?: number;
        exponent?: number;
      };
    };
  };
  asset?: {
    id?: number;
    name?: string;
    description?: string;
    assetTypeId?: number;
    hasScripts?: boolean;
    scriptCount?: number;
    categoryPath?: string;
    objectMeshSummary?: {
      triangles?: number;
    };
  };
}

function formatStorePrice(
  product?: RawToolboxAsset['creatorStoreProduct'],
): { isFree: boolean; priceDisplay: string } {
  const sig = product?.purchasePrice?.quantity?.significand ?? 0;
  const exp = product?.purchasePrice?.quantity?.exponent ?? 0;
  const code = product?.purchasePrice?.currencyCode || 'USD';
  if (!sig) return { isFree: true, priceDisplay: 'Grátis' };
  const amount = sig * Math.pow(10, exp);
  return {
    isFree: false,
    priceDisplay: `${code === 'USD' ? '$' : code + ' '}${amount.toFixed(2)}`,
  };
}

export async function searchRobloxCreatorStore(options: {
  category?: string;
  query?: string;
  pageSize?: number;
  pageToken?: string;
}): Promise<RobloxStoreSearchResult> {
  const rawCategory = (options.category || 'Model') as RobloxStoreCategory;
  const category: RobloxStoreCategory = ALLOWED_STORE_CATEGORIES.has(rawCategory)
    ? rawCategory
    : 'Model';
  const query = (options.query || '').trim().slice(0, 100);
  const pageSize = Math.min(30, Math.max(1, Math.floor(options.pageSize ?? 18)));
  const pageToken = (options.pageToken || '').trim().slice(0, 200);

  const params = new URLSearchParams({
    searchCategoryType: category,
    maxPageSize: String(pageSize),
  });
  if (query) params.set('query', query);
  if (pageToken) params.set('pageToken', pageToken);

  const resp = await fetchJsonWithTimeout<{
    nextPageToken?: string;
    queryFacets?: { availableFacets?: string[] };
    creatorStoreAssets?: RawToolboxAsset[];
  }>(`https://apis.roblox.com/toolbox-service/v2/assets:search?${params.toString()}`, {}, 10000);

  const rawList = (resp.creatorStoreAssets ?? []).filter(
    (entry) => typeof entry.asset?.id === 'number' && entry.asset.id > 0,
  );

  // Fetch real high-res PNG thumbnails from Roblox's public thumbnails API
  const thumbMap = new Map<number, string>();
  if (rawList.length > 0) {
    const ids = rawList.map((r) => r.asset!.id!).slice(0, 30).join(',');
    const thumbResp = await fetchJsonWithTimeout<{
      data?: Array<{ targetId?: number; imageUrl?: string }>;
    }>(
      `https://thumbnails.roblox.com/v1/assets?assetIds=${ids}&returnPolicy=PlaceHolder&size=420x420&format=Png&isCircular=false`,
      {},
      8000,
    ).catch(() => ({ data: [] }));

    for (const item of thumbResp.data ?? []) {
      if (item.targetId && item.imageUrl && item.imageUrl.startsWith('https://')) {
        thumbMap.set(item.targetId, item.imageUrl);
        cacheThumbUrl(item.targetId, item.imageUrl);
      }
    }
  }

  const items: RobloxStoreAssetItem[] = rawList.map((entry) => {
    const a = entry.asset!;
    const id = a.id!;
    const { isFree, priceDisplay } = formatStorePrice(entry.creatorStoreProduct);
    return {
      id,
      name: a.name || `Modelo ${id}`,
      description: (a.description || '').slice(0, 280),
      assetTypeId: a.assetTypeId ?? 10,
      category,
      categoryPath: a.categoryPath || '',
      creatorName: entry.creator?.name || 'Roblox',
      creatorUserId: entry.creator?.userId ?? 0,
      creatorVerified: Boolean(entry.creator?.verified),
      upVotePercent: entry.voting?.upVotePercent ?? 0,
      voteCount: entry.voting?.voteCount ?? 0,
      hasScripts: Boolean(a.hasScripts),
      scriptCount: a.scriptCount ?? 0,
      triangles: a.objectMeshSummary?.triangles ?? 0,
      isFree,
      priceDisplay,
      thumbnailUrl: thumbMap.get(id) ?? null,
      storeUrl: `https://create.roblox.com/store/asset/${id}`,
    };
  });

  return {
    items,
    nextPageToken: resp.nextPageToken || null,
    availableFacets: (resp.queryFacets?.availableFacets ?? []).slice(0, 12),
  };
}

export async function fetchRobloxAssetThumbnailBuffer(
  assetId: number,
): Promise<{ buffer: Buffer; contentType: string } | null> {
  if (!Number.isInteger(assetId) || assetId <= 0) {
    throw new Error('AssetId inválido.');
  }

  let imageUrl = getCachedThumbUrl(assetId);
  if (!imageUrl) {
    const thumbResp = await fetchJsonWithTimeout<{
      data?: Array<{ imageUrl?: string; state?: string }>;
    }>(
      `https://thumbnails.roblox.com/v1/assets?assetIds=${assetId}&returnPolicy=PlaceHolder&size=420x420&format=Png&isCircular=false`,
      {},
      8000,
    ).catch(() => ({ data: [] }));
    imageUrl = thumbResp.data?.[0]?.imageUrl ?? null;
    if (imageUrl) cacheThumbUrl(assetId, imageUrl);
  }
  if (!imageUrl) return null;

  // Strictly validate hostname to prevent arbitrary external fetches
  let parsed: URL;
  try {
    parsed = new URL(imageUrl);
  } catch {
    return null;
  }
  if (
    parsed.protocol !== 'https:' ||
    !(parsed.hostname === 'rbxcdn.com' || parsed.hostname.endsWith('.rbxcdn.com'))
  ) {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const imgRes = await fetch(parsed.toString(), {
      signal: controller.signal,
      headers: { 'User-Agent': 'BloxForgeStudio/1.0' },
    });
    if (!imgRes.ok) return null;
    const rawType = imgRes.headers.get('content-type') || 'image/png';
    const contentType = rawType.toLowerCase();
    if (!contentType.startsWith('image/')) return null;
    const arr = await imgRes.arrayBuffer();
    if (arr.byteLength > 5 * 1024 * 1024) return null;
    return { buffer: Buffer.from(arr), contentType };
  } finally {
    clearTimeout(timer);
  }
}
