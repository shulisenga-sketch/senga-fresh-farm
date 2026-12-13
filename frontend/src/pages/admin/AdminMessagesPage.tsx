import { useState } from "react";
import { Check, Mail, MailOpen, MessageCircle, Phone, User } from "lucide-react";
import type { ApiResponse, ContactMessage } from "@/types";
import { useFetch } from "@/hooks/useFetch";
import { useSEO } from "@/lib/seo";
import { api, getApiError } from "@/lib/api";
import { useToast } from "@/contexts/ToastContext";
import { cn, formatDateTime } from "@/lib/format";
import {
  AdminEmpty,
  AdminPagination,
  Modal,
} from "@/components/admin/AdminUI";
import { Spinner } from "@/components/ui/Feedback";

function whatsappLink(phone: string) {
  const digits = (phone || "").replace(/\D/g, "");
  const international = digits.startsWith("0") ? `255${digits.slice(1)}` : digits;
  return `https://wa.me/${international}`;
}

export function AdminMessagesPage() {
  const { success, error: toastError } = useToast();
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ContactMessage | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  useSEO({ title: "Contact messages", noIndex: true });

  const { data: messages, meta, loading, error, refetch } = useFetch<ContactMessage[]>(
    `/admin/contact-messages?page=${page}&per_page=20`,
  );

  const unread = (messages || []).filter((message) => !message.is_read).length;

  const markRead = async (message: ContactMessage) => {
    if (message.is_read) return;
    setBusyId(message.id);
    try {
      await api.put<ApiResponse<{ read: boolean }>>(`/admin/contact-messages/${message.id}/read`);
      setSelected((current) => (current && current.id === message.id ? { ...current, is_read: true } : current));
      success("Message marked as read.");
      refetch();
    } catch (err) {
      toastError(getApiError(err, "The message could not be marked as read."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-sans text-base font-bold text-forest-900">Contact messages</h2>
          <p className="text-xs text-stone-500">
            Enquiries submitted through the public contact form, newest first.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {unread > 0 && (
            <span className="rounded-full bg-amber-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-800 ring-1 ring-amber-200">
              {unread} unread on this page
            </span>
          )}
          <div className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-600">
            <Mail className="h-4 w-4 text-leaf-600" />
            {meta?.total ?? 0} total
          </div>
        </div>
      </div>

      <div className="admin-card overflow-hidden">
        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <Spinner className="h-5 w-5 text-leaf-600" />
          </div>
        ) : error ? (
          <AdminEmpty
            title="Messages could not be loaded"
            message={error}
            action={
              <button onClick={refetch} className="admin-btn-primary">
                Try again
              </button>
            }
          />
        ) : (messages || []).length === 0 ? (
          <AdminEmpty
            title="No contact messages yet"
            message="Messages sent through the Contact page will appear here."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>From</th>
                    <th>Phone</th>
                    <th>Message</th>
                    <th>Received</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {(messages || []).map((message) => (
                    <tr key={message.id} className={cn(!message.is_read && "bg-amber-50/40")}>
                      <td>
                        <p className="text-xs font-bold text-forest-900">{message.full_name}</p>
                        {message.email && <p className="text-[10px] text-stone-400">{message.email}</p>}
                      </td>
                      <td className="whitespace-nowrap text-[11px] text-stone-600">{message.phone}</td>
                      <td className="max-w-[320px]">
                        <p className="truncate text-[11px] text-stone-600">{message.message}</p>
                      </td>
                      <td className="whitespace-nowrap text-[11px] text-stone-500">
                        {formatDateTime(message.created_at)}
                      </td>
                      <td>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider",
                            message.is_read ? "bg-stone-100 text-stone-500" : "bg-amber-100 text-amber-800",
                          )}
                        >
                          {message.is_read ? "Read" : "New"}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          {!message.is_read && (
                            <button
                              type="button"
                              onClick={() => markRead(message)}
                              disabled={busyId === message.id}
                              className="text-[10px] font-bold text-leaf-700 hover:text-leaf-800 disabled:opacity-50"
                            >
                              Mark read
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelected(message)}
                            className="text-[10px] font-bold text-forest-700 hover:text-forest-900"
                          >
                            Open
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AdminPagination meta={meta} onPage={setPage} />
          </>
        )}
      </div>

      <MessageModal
        message={selected}
        busy={busyId === selected?.id}
        onClose={() => setSelected(null)}
        onMarkRead={() => selected && markRead(selected)}
      />
    </div>
  );
}

function MessageModal({
  message,
  busy,
  onClose,
  onMarkRead,
}: {
  message: ContactMessage | null;
  busy: boolean;
  onClose: () => void;
  onMarkRead: () => void;
}) {
  return (
    <Modal
      open={Boolean(message)}
      onClose={onClose}
      title="Contact message"
      subtitle={message ? `Received ${formatDateTime(message.created_at)}` : undefined}
      size="md"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider",
              message?.is_read ? "bg-stone-100 text-stone-500" : "bg-amber-100 text-amber-800",
            )}
          >
            {message?.is_read ? "Read" : "Unread"}
          </span>
          <div className="flex flex-wrap gap-2">
            {message && !message.is_read && (
              <button type="button" onClick={onMarkRead} disabled={busy} className="admin-btn-primary">
                <Check className="h-4 w-4" />
                {busy ? "Saving…" : "Mark as read"}
              </button>
            )}
            <button type="button" onClick={onClose} className="admin-btn-secondary">
              Close
            </button>
          </div>
        </div>
      }
    >
      {message && (
        <div className="space-y-4">
          <div className="rounded-xl border border-stone-200 p-4">
            <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">
              <User className="h-3.5 w-3.5" />
              From
            </p>
            <p className="mt-2 text-sm font-bold text-forest-900">{message.full_name}</p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600">
              <a href={`tel:${message.phone}`} className="inline-flex items-center gap-1.5 font-semibold text-leaf-700">
                <Phone className="h-3 w-3" />
                {message.phone}
              </a>
              {message.email && (
                <a href={`mailto:${message.email}`} className="inline-flex items-center gap-1.5 text-stone-600">
                  <MailOpen className="h-3 w-3 text-stone-400" />
                  {message.email}
                </a>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={whatsappLink(message.phone)}
                target="_blank"
                rel="noopener noreferrer"
                className="admin-btn-primary"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Reply on WhatsApp
              </a>
              <a href={`tel:${message.phone}`} className="admin-btn-secondary">
                <Phone className="h-3.5 w-3.5" />
                Call
              </a>
              {message.email && (
                <a href={`mailto:${message.email}`} className="admin-btn-secondary">
                  <MailOpen className="h-3.5 w-3.5" />
                  Email
                </a>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-[#FAF8F2] p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">Message</p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-stone-700">{message.message}</p>
          </div>
        </div>
      )}
    </Modal>
  );
}
