export interface VisitorEventRecord {
  id: string;
  session_id: string;
  user_id?: string | null;
  path: string;
  referrer?: string | null;
  traffic_source: string;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  ip_address?: string | null;
  country: string;
  region?: string | null;
  city?: string | null;
  device_type: 'Desktop' | 'Mobile' | 'Tablet';
  browser: string;
  os: string;
  user_agent?: string | null;
  created_at: string;
}

export interface SupportConversationRecord {
  id: string;
  session_id: string;
  user_id?: string | null;
  visitor_email?: string | null;
  visitor_name?: string | null;
  country?: string | null;
  page_path?: string | null;
  status: 'ai_active' | 'agent_active' | 'resolved';
  last_message_at: string;
  created_at: string;
}

export interface SupportMessageRecord {
  id: string;
  conversation_id: string;
  sender: 'user' | 'ai' | 'agent';
  content: string;
  created_at: string;
}

// In-memory fallback stores so analytics & live chat work even before running the SQL migration
const globalForAnalytics = globalThis as unknown as {
  __sabiremixVisitorEvents?: VisitorEventRecord[];
  __sabiremixConversations?: Map<string, SupportConversationRecord>;
  __sabiremixMessages?: Map<string, SupportMessageRecord[]>;
};

export const memoryVisitorEvents =
  globalForAnalytics.__sabiremixVisitorEvents ?? [];
globalForAnalytics.__sabiremixVisitorEvents = memoryVisitorEvents;

export const memoryConversations =
  globalForAnalytics.__sabiremixConversations ?? new Map<string, SupportConversationRecord>();
globalForAnalytics.__sabiremixConversations = memoryConversations;

export const memoryMessages =
  globalForAnalytics.__sabiremixMessages ?? new Map<string, SupportMessageRecord[]>();
globalForAnalytics.__sabiremixMessages = memoryMessages;

export function parseUserAgent(uaRaw: string): {
  device_type: 'Desktop' | 'Mobile' | 'Tablet';
  browser: string;
  os: string;
} {
  const ua = uaRaw || '';
  let device_type: 'Desktop' | 'Mobile' | 'Tablet' = 'Desktop';
  if (/ipad|tablet|playbook|silk/i.test(ua)) device_type = 'Tablet';
  else if (/mobile|iphone|ipod|android.*mobile|windows phone|blackberry/i.test(ua))
    device_type = 'Mobile';

  let browser = 'Other';
  if (/edg\//i.test(ua)) browser = 'Edge';
  else if (/opr\/|opera/i.test(ua)) browser = 'Opera';
  else if (/chrome|crios/i.test(ua) && !/edg/i.test(ua)) browser = 'Chrome';
  else if (/firefox|fxios/i.test(ua)) browser = 'Firefox';
  else if (/safari/i.test(ua) && !/chrome|crios/i.test(ua)) browser = 'Safari';

  let os = 'Other';
  if (/windows nt/i.test(ua)) os = 'Windows';
  else if (/iphone|ipad|ipod/i.test(ua)) os = 'iOS';
  else if (/android/i.test(ua)) os = 'Android';
  else if (/mac os x|macintosh/i.test(ua)) os = 'macOS';
  else if (/linux/i.test(ua)) os = 'Linux';

  return { device_type, browser, os };
}

export function classifyTrafficSource(
  referrer?: string | null,
  utmSource?: string | null
): string {
  const utm = (utmSource || '').toLowerCase().trim();
  if (utm) {
    if (utm.includes('twitter') || utm === 'x') return 'X / Twitter';
    if (utm.includes('google')) return 'Google Search';
    if (utm.includes('telegram') || utm === 'tg') return 'Telegram';
    if (utm.includes('whatsapp') || utm === 'wa') return 'WhatsApp';
    if (utm.includes('facebook') || utm === 'fb') return 'Facebook';
    if (utm.includes('instagram') || utm === 'ig') return 'Instagram';
    return `Campaign (${utmSource})`;
  }

  const ref = (referrer || '').toLowerCase();
  if (!ref) return 'Direct';
  if (ref.includes('t.co') || ref.includes('twitter.com') || ref.includes('x.com'))
    return 'X / Twitter';
  if (ref.includes('google.')) return 'Google Search';
  if (ref.includes('bing.com') || ref.includes('duckduckgo.com') || ref.includes('yahoo.'))
    return 'Search Engine';
  if (ref.includes('t.me') || ref.includes('telegram')) return 'Telegram';
  if (ref.includes('whatsapp.com') || ref.includes('wa.me')) return 'WhatsApp';
  if (ref.includes('facebook.com') || ref.includes('fb.com') || ref.includes('l.facebook'))
    return 'Facebook';
  if (ref.includes('instagram.com')) return 'Instagram';
  if (ref.includes('youtube.com') || ref.includes('youtu.be')) return 'YouTube';

  try {
    const host = new URL(referrer!).hostname.replace(/^www\./, '');
    return `Referral (${host})`;
  } catch {
    return 'Referral';
  }
}
