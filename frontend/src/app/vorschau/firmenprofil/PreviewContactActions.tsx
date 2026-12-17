"use client";

import { useRef, useState, type FormEvent } from "react";
import { MessageCircle, Phone, PhoneCall } from "lucide-react";

const actionClass = "inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-lg border border-white/65 px-2.5 py-2 text-center text-sm font-bold leading-tight focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white";

type PreviewAction = "phone" | "chat" | "callback";

const dialogTitles = {
  phone: "Telefonnummer des Pflegedienstes",
  chat: "Nachricht an Seewinkel Pflege & Alltag",
  callback: "Rückruf anfragen",
};

export default function PreviewContactActions() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [action, setAction] = useState<PreviewAction>("chat");
  const [draft, setDraft] = useState("");
  const [sampleMessage, setSampleMessage] = useState("");

  function open(nextAction: PreviewAction) {
    setAction(nextAction);
    dialog.current?.showModal();
  }

  function sendSample(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = draft.trim();
    if (!message) return;

    setSampleMessage(message);
    setDraft("");
  }

  return (
    <>
      <button type="button" className={`${actionClass} bg-white text-primary hover:bg-white/90`} onClick={() => open("phone")}>
        <Phone className="size-4 shrink-0" aria-hidden="true" />
        07541 / 000 000
      </button>
      <button type="button" className={`${actionClass} bg-primary-light text-white hover:bg-white/15`} onClick={() => open("chat")}>
        <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
        Nachricht schreiben
      </button>
      <button type="button" className={`${actionClass} text-white hover:bg-white/15`} onClick={() => open("callback")}>
        <PhoneCall className="size-4 shrink-0" aria-hidden="true" />
        Rückruf anfragen
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="contact-preview-title"
        className="m-auto max-h-[85dvh] w-[calc(100%-1.25rem)] max-w-lg overflow-y-auto rounded-2xl border border-primary/15 bg-white p-5 text-primary shadow-xl backdrop:bg-primary/45 sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-primary/80">Vorschau</p>
            <h2 id="contact-preview-title" className="mt-1 text-xl font-bold">{dialogTitles[action]}</h2>
          </div>
          <form method="dialog">
            <button type="submit" className="min-h-11 rounded-lg border border-primary/25 px-2.5 text-sm font-semibold hover:bg-primary/5">
              Schließen
            </button>
          </form>
        </div>

        {action === "chat" ? (
          <>
            <div role="log" aria-label="Beispielunterhaltung" className="my-4 space-y-2 rounded-xl bg-background p-3 text-sm">
              <p className="w-fit rounded-xl bg-white px-3 py-2">
                Guten Tag! Wie können wir Ihnen helfen?
              </p>
              {sampleMessage && (
                <>
                  <p className="ml-auto w-fit max-w-full rounded-xl bg-primary px-3 py-2 break-words text-white">{sampleMessage}</p>
                  <p className="w-fit rounded-xl bg-white px-3 py-2">
                    Beispielantwort: Vielen Dank für Ihre Anfrage. Unser Büro meldet sich zurück.
                  </p>
                </>
              )}
            </div>
            <form onSubmit={sendSample} className="space-y-2">
              <label htmlFor="company-demo-message" className="block text-sm font-bold">Beispielnachricht</label>
              <div className="flex flex-wrap gap-2">
                <input
                  id="company-demo-message"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  maxLength={280}
                  required
                  placeholder="Haben Sie nächste Woche einen Termin?"
                  className="min-h-11 min-w-0 flex-1 rounded-lg border border-primary/35 px-3 text-base"
                />
                <button type="submit" className="min-h-11 rounded-lg bg-primary px-4 font-bold text-white hover:bg-primary-light">
                  Senden
                </button>
              </div>
              <p className="text-xs leading-relaxed text-primary/80">Die Beispielnachricht bleibt in dieser Vorschau.</p>
            </form>
          </>
        ) : (
          <p className="mt-4 leading-relaxed">
            {action === "phone"
              ? "07541 / 000 000 ist eine Beispielnummer. Hier würde sich die Telefon-App öffnen."
              : "Hier könnten Sie Ihre Telefonnummer und eine passende Rückrufzeit angeben."}
          </p>
        )}
      </dialog>
    </>
  );
}
