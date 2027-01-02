"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  BellOff,
  EyeOff,
  Flag,
  MessageCircle,
  Search,
  Send,
  ShieldCheck,
  User,
  Users,
  X,
} from "lucide-react";
import { LANGUAGES } from "@/lib/constants";
import { useUiLang } from "@/components/LanguageContext";

interface Group {
  id: number;
  name: string;
  language: string;
  description: string;
}

interface GroupMessage {
  id: number;
  groupId: number;
  messageText: string;
  reactions: Record<string, number>;
  createdAt: string;
  userId: number;
  senderName: string;
  senderCardId: string;
  senderVillage: string;
}

interface MemberProfile {
  userId: number;
  name: string;
  cardId: string;
  village: string;
  messageCount: number;
  lastActive: string;
}

const REPORT_REASONS = [
  { key: "spam", en: "Spam / Promo", hi: "स्पैम / प्रचार" },
  { key: "respect", en: "Disrespectful", hi: "अभद्र भाषा" },
  { key: "offtopic", en: "Off-topic", hi: "विषय से बाहर" },
];

export default function GroupsPage() {
  const { uiLang } = useUiLang();
  const isHi = uiLang === "hi";
  const [groups, setGroups] = useState<Group[]>([]);
  const [activeGroupId, setActiveGroupId] = useState<number | null>(null);
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [user, setUser] = useState<{ id: number; cardId: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Discovery filters
  const [groupSearch, setGroupSearch] = useState("");
  const [langFilter, setLangFilter] = useState("all");

  // Profiles & Moderation (client-side safe)
  const [activeProfile, setActiveProfile] = useState<MemberProfile | null>(null);
  const [reportingMsgId, setReportingMsgId] = useState<number | null>(null);
  const [hiddenMsgIds, setHiddenMsgIds] = useState<number[]>([]);
  const [mutedUserIds, setMutedUserIds] = useState<number[]>([]);
  const [showGuidelines, setShowGuidelines] = useState(false);

  // Notifications
  const [notificationsMuted, setNotificationsMuted] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const lastSeenCountRef = useRef<number>(0);

  useEffect(() => {
    Promise.resolve().then(() => {
      try {
        const h = JSON.parse(localStorage.getItem("saraini_hidden_msgs") || "[]");
        const m = JSON.parse(localStorage.getItem("saraini_muted_users") || "[]");
        if (Array.isArray(h)) setHiddenMsgIds(h);
        if (Array.isArray(m)) setMutedUserIds(m);
      } catch {
        // Ignore storage errors
      }
    });

    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d?.user) setUser(d.user);
      })
      .catch(() => {});

    fetch("/api/groups")
      .then((r) => r.json())
      .then((d) => {
        if (d?.groups?.length > 0) {
          setGroups(d.groups);
          setActiveGroupId(d.groups[0].id);
        }
      })
      .catch(() => {
        setError(
          isHi
            ? "समूह लोड नहीं हो सके। कृपया पुनः प्रयास करें।"
            : "Could not load reader groups right now."
        );
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadMessages = async (gid: number, notify = false) => {
    const res = await fetch(`/api/groups/${gid}/messages`, { cache: "no-store" });
    const data = await res.json();
    if (data?.messages) {
      const list: GroupMessage[] = data.messages;
      if (notify && !notificationsMuted && list.length > lastSeenCountRef.current) {
        const diff = list.length - lastSeenCountRef.current;
        setUnreadCount((c) => c + diff);
        setNotice(
          isHi
            ? `${diff} नया संदेश आया!`
            : `${diff} new message${diff > 1 ? "s" : ""} arrived!`
        );
      }
      lastSeenCountRef.current = list.length;
      setMessages(list);
    }
  };

  useEffect(() => {
    if (!activeGroupId) return;
    let cancelled = false;
    lastSeenCountRef.current = 0;
    Promise.resolve().then(() => {
      if (!cancelled) setUnreadCount(0);
    });

    const fetchMsgs = async (notify: boolean) => {
      try {
        const res = await fetch(`/api/groups/${activeGroupId}/messages`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!cancelled && data?.messages) {
          const list: GroupMessage[] = data.messages;
          if (
            notify &&
            !notificationsMuted &&
            lastSeenCountRef.current > 0 &&
            list.length > lastSeenCountRef.current
          ) {
            const diff = list.length - lastSeenCountRef.current;
            setUnreadCount((c) => c + diff);
            setNotice(
              isHi
                ? `${diff} नया संदेश आया!`
                : `${diff} new message${diff > 1 ? "s" : ""} arrived!`
            );
          }
          lastSeenCountRef.current = list.length;
          setMessages(list);
        }
      } catch {
        // Retry silently on next tick
      }
    };

    fetchMsgs(false);
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchMsgs(true);
      }
    }, 5000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [activeGroupId, notificationsMuted, isHi]);

  const filteredGroups = useMemo(() => {
    const q = groupSearch.trim().toLowerCase();
    return groups.filter((g) => {
      if (langFilter !== "all" && g.language !== langFilter) return false;
      if (
        q &&
        !g.name.toLowerCase().includes(q) &&
        !g.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [groups, groupSearch, langFilter]);

  const visibleMessages = useMemo(
    () =>
      messages.filter(
        (m) =>
          !hiddenMsgIds.includes(m.id) && !mutedUserIds.includes(m.userId)
      ),
    [messages, hiddenMsgIds, mutedUserIds]
  );

  const openProfile = (m: GroupMessage) => {
    const userMsgs = messages.filter((item) => item.userId === m.userId);
    const last = userMsgs[userMsgs.length - 1];
    setActiveProfile({
      userId: m.userId,
      name: m.senderName,
      cardId: m.senderCardId,
      village: m.senderVillage,
      messageCount: userMsgs.length,
      lastActive: last
        ? new Date(last.createdAt).toLocaleString(isHi ? "hi-IN" : "en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
          })
        : "",
    });
  };

  const hideMessage = (msgId: number) => {
    const next = [...new Set([...hiddenMsgIds, msgId])];
    setHiddenMsgIds(next);
    try {
      localStorage.setItem("saraini_hidden_msgs", JSON.stringify(next));
    } catch {
      // ignore
    }
    setNotice(isHi ? "संदेश छुपा दिया गया।" : "Message hidden from your view.");
  };

  const toggleMuteUser = (userId: number, name: string) => {
    const isMuted = mutedUserIds.includes(userId);
    const next = isMuted
      ? mutedUserIds.filter((id) => id !== userId)
      : [...mutedUserIds, userId];
    setMutedUserIds(next);
    try {
      localStorage.setItem("saraini_muted_users", JSON.stringify(next));
    } catch {
      // ignore
    }
    setActiveProfile(null);
    setNotice(
      isMuted
        ? isHi
          ? `${name} को अनम्यूट किया गया।`
          : `Unmuted ${name}.`
        : isHi
        ? `${name} के संदेश म्यूट किए गए।`
        : `Muted messages from ${name}.`
    );
  };

  const submitReport = (msgId: number, reason: string) => {
    try {
      const existing = JSON.parse(
        localStorage.getItem("saraini_reports") || "[]"
      );
      existing.push({ msgId, reason, at: new Date().toISOString() });
      localStorage.setItem("saraini_reports", JSON.stringify(existing));
    } catch {
      // ignore
    }
    setReportingMsgId(null);
    hideMessage(msgId);
    setNotice(
      isHi
        ? "धन्यवाद — संदेश रिपोर्ट करके छुपा दिया गया।"
        : "Thanks — message reported for review and hidden."
    );
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroupId || !newMessage.trim()) return;
    setError(null);
    setSending(true);
    try {
      const res = await fetch(`/api/groups/${activeGroupId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageText: newMessage }),
      });
      if (res.ok) {
        setNewMessage("");
        setUnreadCount(0);
        await loadMessages(activeGroupId, false);
      } else {
        const errData = await res.json().catch(() => ({}));
        setError(
          errData.error ||
            (isHi ? "संदेश नहीं भेजा जा सका।" : "Could not send message.")
        );
      }
    } catch {
      setError(
        isHi
          ? "नेटवर्क त्रुटि। कृपया पुनः प्रयास करें।"
          : "Network error while sending message."
      );
    } finally {
      setSending(false);
    }
  };

  const handleReact = async (messageId: number, emoji: string) => {
    if (!activeGroupId || !user) return;
    setError(null);
    try {
      const res = await fetch(`/api/groups/${activeGroupId}/messages`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId, emoji }),
      });
      if (res.ok) {
        await loadMessages(activeGroupId, false);
      } else {
        setError(
          isHi ? "प्रतिक्रिया दर्ज नहीं हो सकी।" : "Could not save reaction."
        );
      }
    } catch {
      setError(isHi ? "नेटवर्क त्रुटि।" : "Network error.");
    }
  };

  const activeGroup = groups.find((g) => g.id === activeGroupId);

  return (
    <div className="space-y-5">
      {/* Header + Notifications + Guidelines Toggle */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Users className="w-6 h-6 text-[#c2410c]" />
            <span>{isHi ? "पाठक समूह" : "Reader Groups"}</span>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#c2410c] text-white text-xs font-extrabold">
                {unreadCount}
              </span>
            )}
          </h1>
          <p className="text-sm text-[#5c5346]">
            {isHi
              ? "किताबों पर चर्चा करें, विचार साझा करें और अपने गाँव के पाठकों से जुड़ें।"
              : "Discuss books, share thoughts, and connect with readers in your village."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGuidelines((v) => !v)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-[#e7dfd3] hover:border-[#c2410c] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span>{isHi ? "नियम" : "Guidelines"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setNotificationsMuted((m) => !m);
              setUnreadCount(0);
            }}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              notificationsMuted
                ? "bg-[#faf6ef] border-[#e7dfd3] text-[#5c5346]"
                : "bg-white border-[#e7dfd3] text-[#1e1b18] hover:border-[#c2410c]"
            }`}
          >
            {notificationsMuted ? (
              <BellOff className="w-4 h-4" />
            ) : (
              <Bell className="w-4 h-4 text-[#c2410c]" />
            )}
            <span>
              {notificationsMuted
                ? isHi
                  ? "सूचना बंद"
                  : "Muted"
                : isHi
                ? "सूचना चालू"
                : "Alerts On"}
            </span>
          </button>
        </div>
      </div>

      {showGuidelines && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs sm:text-sm space-y-1">
          <div className="font-bold flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            {isHi ? "समुदाय के नियम" : "Community Guidelines"}
          </div>
          <p>
            {isHi
              ? "सभी पाठकों का सम्मान करें, किताबों व सीखने से जुड़े विचार साझा करें, और स्पैम या अभद्र संदेश रिपोर्ट करें।"
              : "Respect fellow readers, keep discussions helpful and book-focused, and report any spam or disrespectful messages."}
          </p>
        </div>
      )}

      {notice && (
        <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-sm flex items-center justify-between gap-2">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => {
              setNotice(null);
              setUnreadCount(0);
            }}
            aria-label="Dismiss notice"
            className="p-1 rounded hover:bg-amber-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Group Discovery Sidebar */}
        <aside className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#5c5346] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={groupSearch}
              onChange={(e) => setGroupSearch(e.target.value)}
              placeholder={isHi ? "समूह खोजें..." : "Find a group..."}
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-[#e7dfd3] focus:outline-none focus:border-[#c2410c] text-sm"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setLangFilter("all")}
              className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-bold border cursor-pointer ${
                langFilter === "all"
                  ? "bg-[#1e1b18] text-white border-[#1e1b18]"
                  : "bg-white border-[#e7dfd3] text-[#1e1b18]"
              }`}
            >
              {isHi ? "सभी" : "All"}
            </button>
            {LANGUAGES.map((l) => (
              <button
                key={l.key}
                type="button"
                onClick={() => setLangFilter(l.key)}
                className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-bold border cursor-pointer ${
                  langFilter === l.key
                    ? "bg-[#c2410c] text-white border-[#c2410c]"
                    : "bg-white border-[#e7dfd3] text-[#1e1b18]"
                }`}
              >
                {isHi ? l.nativeLabel : l.label}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            {filteredGroups.length === 0 ? (
              <div className="p-4 rounded-2xl bg-white border border-[#e7dfd3] text-xs text-[#5c5346] text-center">
                {isHi ? "कोई समूह नहीं मिला।" : "No matching groups found."}
              </div>
            ) : (
              filteredGroups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setActiveGroupId(g.id)}
                  className={`w-full p-4 rounded-2xl border text-left transition cursor-pointer ${
                    activeGroupId === g.id
                      ? "bg-[#c2410c] text-white border-[#c2410c] shadow-sm"
                      : "bg-white border-[#e7dfd3] hover:border-[#c2410c]"
                  }`}
                >
                  <div className="font-bold flex items-center justify-between gap-2">
                    <span className="truncate">{g.name}</span>
                    <span className="text-[10px] uppercase opacity-80 shrink-0">
                      {g.language}
                    </span>
                  </div>
                  {g.description && (
                    <p className="text-xs mt-1 opacity-85 line-clamp-2">
                      {g.description}
                    </p>
                  )}
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Chat Area */}
        <section className="md:col-span-2 bg-white rounded-3xl border border-[#e7dfd3] flex flex-col h-[560px] shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#e7dfd3] bg-[#faf6ef] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold min-w-0">
              <MessageCircle className="w-5 h-5 text-[#c2410c] shrink-0" />
              <span className="truncate">
                {activeGroup?.name || (isHi ? "समूह चुनें" : "Select a group")}
              </span>
            </div>
            <span className="text-xs text-[#5c5346] shrink-0">
              {visibleMessages.length}{" "}
              {isHi ? "संदेश" : visibleMessages.length === 1 ? "msg" : "msgs"}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {visibleMessages.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-[#5c5346]">
                {isHi
                  ? "अभी कोई संदेश नहीं है। नमस्ते कहें! 🙏"
                  : "No messages yet. Say namaste to the group! 🙏"}
              </div>
            ) : (
              visibleMessages.map((m) => {
                const mine = user?.id === m.userId;
                return (
                  <div
                    key={m.id}
                    className={`p-3.5 rounded-2xl max-w-[90%] sm:max-w-[82%] space-y-1.5 ${
                      mine
                        ? "ml-auto bg-amber-50 border border-amber-200"
                        : "bg-[#faf6ef] border border-[#e7dfd3]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 text-xs text-[#5c5346]">
                      <button
                        type="button"
                        onClick={() => openProfile(m)}
                        className="font-bold text-[#1e1b18] hover:text-[#c2410c] inline-flex items-center gap-1 cursor-pointer text-left"
                      >
                        <User className="w-3 h-3 text-[#c2410c]" />
                        <span>
                          {m.senderName} ({m.senderVillage})
                        </span>
                      </button>
                      <span className="shrink-0">{m.senderCardId}</span>
                    </div>

                    <p className="text-sm sm:text-base text-[#1e1b18] whitespace-pre-wrap">
                      {m.messageText}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1.5">
                        {["👍", "❤️", "🙏"].map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => handleReact(m.id, emoji)}
                            className="px-2 py-0.5 rounded-full bg-white border border-[#e7dfd3] text-xs hover:border-[#c2410c] cursor-pointer"
                          >
                            {emoji}{" "}
                            {m.reactions?.[emoji] ? m.reactions[emoji] : ""}
                          </button>
                        ))}
                      </div>

                      {!mine && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => hideMessage(m.id)}
                            title={isHi ? "संदेश छुपाएँ" : "Hide message"}
                            className="p-1 rounded-lg text-[#5c5346] hover:bg-white hover:text-[#1e1b18] cursor-pointer"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setReportingMsgId(
                                reportingMsgId === m.id ? null : m.id
                              )
                            }
                            title={isHi ? "रिपोर्ट करें" : "Report message"}
                            className="p-1 rounded-lg text-[#5c5346] hover:bg-white hover:text-red-700 cursor-pointer"
                          >
                            <Flag className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {reportingMsgId === m.id && (
                      <div className="pt-2 border-t border-[#e7dfd3] flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold text-red-700">
                          {isHi ? "कारण:" : "Reason:"}
                        </span>
                        {REPORT_REASONS.map((r) => (
                          <button
                            key={r.key}
                            type="button"
                            onClick={() => submitReport(m.id, r.key)}
                            className="px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 text-red-800 text-[11px] font-bold hover:bg-red-100 cursor-pointer"
                          >
                            {isHi ? r.hi : r.en}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {user ? (
            <form
              onSubmit={handleSend}
              className="p-3 border-t border-[#e7dfd3] flex gap-2 bg-white"
            >
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder={
                  isHi ? "संदेश लिखें..." : "Write a message..."
                }
                className="flex-1 px-4 py-3 rounded-xl border border-[#e7dfd3] focus:outline-none focus:border-[#c2410c] text-sm"
              />
              <button
                type="submit"
                disabled={sending || !newMessage.trim()}
                className="min-h-[48px] px-4 sm:px-5 rounded-xl bg-[#c2410c] text-white font-bold flex items-center gap-1.5 hover:bg-[#9a3412] disabled:opacity-50 cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">
                  {isHi ? "भेजें" : "Send"}
                </span>
              </button>
            </form>
          ) : (
            <div className="p-4 border-t border-[#e7dfd3] bg-[#faf6ef] text-center text-sm">
              <Link href="/card" className="font-bold text-[#c2410c] underline">
                {isHi
                  ? "अपने लाइब्रेरी कार्ड से लॉगिन करें"
                  : "Sign in with your Library Card"}
              </Link>{" "}
              {isHi ? "संदेश भेजने के लिए।" : "to send messages."}
            </div>
          )}
        </section>
      </div>

      {/* Member Profile Modal */}
      {activeProfile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Member profile"
          onClick={() => setActiveProfile(null)}
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white rounded-3xl border border-[#e7dfd3] p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-12 h-12 rounded-2xl bg-[#faf6ef] border border-[#e7dfd3] flex items-center justify-center text-[#c2410c]">
                  <User className="w-6 h-6" />
                </span>
                <div>
                  <h2 className="font-bold text-lg text-[#1e1b18]">
                    {activeProfile.name}
                  </h2>
                  <p className="text-xs text-[#5c5346]">
                    {activeProfile.village} • {activeProfile.cardId}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveProfile(null)}
                aria-label="Close profile"
                className="p-1.5 rounded-lg hover:bg-[#faf6ef] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#faf6ef] border border-[#e7dfd3]">
                <div className="text-[#5c5346]">
                  {isHi ? "इस समूह में संदेश" : "Group Messages"}
                </div>
                <div className="font-bold text-base text-[#1e1b18] mt-0.5">
                  {activeProfile.messageCount}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#faf6ef] border border-[#e7dfd3]">
                <div className="text-[#5c5346]">
                  {isHi ? "अंतिम सक्रियता" : "Last Active"}
                </div>
                <div className="font-bold text-[11px] text-[#1e1b18] mt-1">
                  {activeProfile.lastActive || "-"}
                </div>
              </div>
            </div>

            {user?.id !== activeProfile.userId && (
              <button
                type="button"
                onClick={() =>
                  toggleMuteUser(activeProfile.userId, activeProfile.name)
                }
                className="w-full min-h-[44px] rounded-xl bg-[#faf6ef] border border-[#e7dfd3] hover:border-red-300 text-sm font-bold text-[#1e1b18] cursor-pointer"
              >
                {mutedUserIds.includes(activeProfile.userId)
                  ? isHi
                    ? "इस सदस्य को अनम्यूट करें"
                    : "Unmute Member"
                  : isHi
                  ? "इस सदस्य को म्यूट करें"
                  : "Mute Member"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
