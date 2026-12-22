"use client";
import { useEffect, useState } from "react";
import { plural, t } from "@/i18n";
import { toast } from "@/kit";
import { clearWork, type KeptWork, keptWork } from "@/lib/kept";
import { useLocale } from "@/use-locale";

type State = { work: KeptWork | null; other: boolean };

/** Says what this browser keeps, and deletes it on request. */
export function SavedWork() {
  useLocale();
  const [kept, setKept] = useState<State | null>(null);

  useEffect(() => {
    let active = true;
    keptWork()
      .catch((): State => ({ work: null, other: false }))
      .then((state) => {
        if (active) setKept(state);
      });
    return () => {
      active = false;
    };
  }, []);

  const clear = async () => {
    try {
      await clearWork();
      setKept({ work: null, other: false });
      toast.success(t("Deleted the saved work"));
    } catch {
      toast.error(t("This browser did not let the page delete it. Clear the site data in your browser settings."));
    }
  };

  const work = kept?.work;
  const parts = work ? [work.name ? t("The design for {name}", { name: work.name }) : t("One design"), work.painted ? plural(work.painted, "{count} painted pixel", "{count} painted pixels") : "", work.picture ? t("The picture {name}", { name: work.picture }) : "", kept.other ? t("Another version, from a second tab") : ""].filter(Boolean) : [];
  return (
    <section className="answers kept" aria-labelledby="kept-title">
      <h2 id="kept-title">Saved in this browser</h2>
      <div>
        {kept === null ? (
          <p className="quiet">Looking…</p>
        ) : parts.length ? (
          <ul data-user-content="">
            {parts.map((part) => (
              <li key={part}>{part}</li>
            ))}
          </ul>
        ) : (
          <p className="quiet">There is no work in this browser.</p>
        )}
        <button type="button" className="btn" disabled={!kept?.work && !kept?.other} onClick={() => void clear()}>
          Delete the saved work
        </button>
      </div>
    </section>
  );
}
