"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MessageCircle, Send, Users } from "lucide-react";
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

  useEffect(() => {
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
      .catch(() => {});
  }, []);

  const loadMessages = async (gid: number) => {
    const res = await fetch(`/api/groups/${gid}/messages`);
    const data = await res.json();
    if (data?.messages) setMessages(data.messages);
  };

  useEffect(() => {
    if (!activeGroupId) return;
    let cancelled = false;
    const fetchMsgs = async () => {
      const res = await fetch(`/api/groups/${activeGroupId}/messages`);
      const data = await res.json();
      if (!cancelled && data?.messages) setMessages(data.messages);
    };
    fetchMsgs().catch(() => {});
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchMsgs().catch(() => {});
      }
    }, 5000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [activeGroupId]);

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
        await loadMessages(activeGroupId);
      } else {
        const errData = await res.json().catch(() => ({}));
        setError(
          errData.error ||
            (isHi ? "संदेश नहीं भेजा जा सका।" : "Could not send message.")
        );
      }
    } finally {
      setSending(false);
    }
  };

  const handleReact = async (messageId: number, emoji: string) => {
    if (!activeGroupId || !user) return;
    setError(null);
    const res = await fetch(`/api/groups/${activeGroupId}/messages`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageId, emoji }),
    });
    if (res.ok) {
      await loadMessages(activeGroupId);
    } else {
      setError(
        isHi ? "प्रतिक्रिया दर्ज नहीं हो सकी।" : "Could not save reaction."
      );
    }
  };

  const activeGroup = groups.find((g) => g.id === activeGroupId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Users className="w-6 h-6 text-[#c2410c]" />
          <span>{isHi ? "पाठक समूह" : "Reader Groups"}</span>
        </h1>
        <p className="text-sm text-[#5c5346]">
          {isHi
            ? "किताबों पर चर्चा करें, विचार साझा करें और अपने गाँव के पाठकों से जुड़ें।"
            : "Discuss books, share thoughts, and connect with readers in your village."}
        </p>
      </div>
      {error && (
        <div
          role="alert"
          className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Groups List */}
        <aside className="space-y-2">
          {groups.map((g) => (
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
              <div className="font-bold flex items-center justify-between">
                <span>{g.name}</span>
                <span className="text-xs uppercase opacity-80">{g.language}</span>
              </div>
              {g.description && (
                <p className="text-xs mt-1 opacity-85 line-clamp-2">
                  {g.description}
                </p>
              )}
            </button>
          ))}
        </aside>

        {/* Chat Area */}
        <section className="md:col-span-2 bg-white rounded-3xl border border-[#e7dfd3] flex flex-col h-[540px] shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#e7dfd3] bg-[#faf6ef] flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold">
              <MessageCircle className="w-5 h-5 text-[#c2410c]" />
              <span>{activeGroup?.name || "Select a group"}</span>
            </div>
            <span className="text-xs text-[#5c5346]">Auto-updates every 5s</span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-[#5c5346]">
                No messages yet. Say namaste to the group! 🙏
              </div>
            ) : (
              messages.map((m) => {
                const mine = user?.id === m.userId;
                return (
                  <div
                    key={m.id}
                    className={`p-3.5 rounded-2xl max-w-[85%] space-y-1.5 ${
                      mine
                        ? "ml-auto bg-amber-50 border border-amber-200"
                        : "bg-[#faf6ef] border border-[#e7dfd3]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 text-xs text-[#5c5346]">
                      <span className="font-bold text-[#1e1b18]">
                        {m.senderName} ({m.senderVillage})
                      </span>
                      <span>{m.senderCardId}</span>
                    </div>
                    <p className="text-sm sm:text-base text-[#1e1b18] whitespace-pre-wrap">
                      {m.messageText}
                    </p>
                    <div className="flex items-center gap-2 pt-1">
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
                placeholder="Write a message / संदेश लिखें..."
                className="flex-1 px-4 py-3 rounded-xl border border-[#e7dfd3] focus:outline-none focus:border-[#c2410c]"
              />
              <button
                type="submit"
                disabled={sending || !newMessage.trim()}
                className="min-h-[48px] px-5 rounded-xl bg-[#c2410c] text-white font-bold flex items-center gap-1.5 hover:bg-[#9a3412] disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Send</span>
              </button>
            </form>
          ) : (
            <div className="p-4 border-t border-[#e7dfd3] bg-[#faf6ef] text-center text-sm">
              <Link href="/card" className="font-bold text-[#c2410c] underline">
                Sign in with your Library Card
              </Link>{" "}
              to send messages.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
