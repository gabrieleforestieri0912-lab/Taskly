import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Anteprima dei link condivisi (WhatsApp, LinkedIn, X, Slack): generata al
// build, nessun dato d'uso: mostra com'è fatta una pagina Taskly.
export const alt =
  "Taskly: task, note, calendario e obiettivi nella stessa pagina";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#16131f";
const MUTED = "#6b6780";
const LINE = "#e6e2f0";
const ACCENT = "#7b39fc";

export default async function Image() {
  const logo = await readFile(join(process.cwd(), "public/taskly.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  const check = (done: boolean) => (
    <div
      style={{
        width: 26,
        height: 26,
        borderRadius: 7,
        border: `2px solid ${done ? ACCENT : "#c9c4d8"}`,
        background: done ? ACCENT : "white",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {done && (
        <div
          style={{
            width: 8,
            height: 14,
            marginTop: -3,
            borderRight: "3px solid white",
            borderBottom: "3px solid white",
            transform: "rotate(45deg)",
          }}
        />
      )}
    </div>
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#f6f5fa",
          padding: "64px 0 64px 72px",
          color: INK,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: 560,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <img src={logoSrc} width={64} height={64} alt="" />
            <div style={{ fontSize: 40, letterSpacing: -1 }}>Taskly</div>
          </div>
          <div
            style={{
              fontSize: 66,
              lineHeight: 1.04,
              letterSpacing: -2.5,
              display: "flex",
            }}
          >
            Task, note, calendario e obiettivi nella stessa pagina.
          </div>
          <div style={{ fontSize: 26, color: MUTED, display: "flex" }}>
            {"Gratis per iniziare, con l'AI integrata."}
          </div>
        </div>

        {/* Una pagina Taskly: testo libero con una lista di task e un
            obiettivo incorporati. Esce dal bordo destro di proposito. */}
        <div
          style={{
            marginLeft: 64,
            width: 560,
            height: 446,
            marginTop: 30,
            background: "white",
            border: `1px solid ${LINE}`,
            borderRadius: 28,
            boxShadow: "0 30px 60px -30px rgba(40, 20, 90, 0.35)",
            padding: "40px 44px",
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          <div style={{ fontSize: 44, letterSpacing: -1.5 }}>Settimana</div>
          <div style={{ fontSize: 22, color: MUTED, display: "flex" }}>
            Newsletter in uscita venerdì.
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 14,
              border: `1px solid ${LINE}`,
              borderRadius: 18,
              padding: "20px 22px",
            }}
          >
            {[
              ["Bozza del testo", true],
              ["Scegliere la data di invio", false],
              ["Rileggere con Giulia", false],
            ].map(([label, done]) => (
              <div
                key={label as string}
                style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 22 }}
              >
                {check(done as boolean)}
                <div
                  style={{
                    color: done ? MUTED : INK,
                    textDecoration: done ? "line-through" : "none",
                  }}
                >
                  {label as string}
                </div>
              </div>
            ))}
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 10,
              border: `1px solid ${LINE}`,
              borderRadius: 18,
              padding: "18px 22px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 21 }}>
              <div>Leggere 12 libri</div>
              <div style={{ color: MUTED }}>5 / 12</div>
            </div>
            <div style={{ display: "flex", height: 10, borderRadius: 5, background: "#eeebf6" }}>
              <div style={{ width: "42%", borderRadius: 5, background: ACCENT }} />
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
