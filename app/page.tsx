"use client";
import { useMemo, useState } from "react";
import { MOVIES, PRESETS, nearestFans, recommend, tasteProfile, trainModel } from "../lib/recommend";

const GENRE_COLORS: Record<string, string> = {
  Action: "#f87171", Comedy: "#facc15", Drama: "#60a5fa", "Sci-Fi": "#a78bfa",
  Romance: "#f472b6", Thriller: "#34d399", Animation: "#fb923c",
};

function Stars({ value, onRate }: { value: number; onRate: (v: number) => void }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <button key={s} onClick={() => onRate(s === value ? 0 : s)} aria-label={`Rate ${s} stars`}
          className={`text-lg leading-none transition hover:scale-125 ${s <= value ? "text-amber-400" : "text-slate-600"}`}>★</button>
      ))}
    </div>
  );
}

export default function Page() {
  const [ratings, setRatings] = useState<Record<number, number>>(PRESETS["Sci-fi nerd"]);
  const [preset, setPreset] = useState("Sci-fi nerd");
  const [copied, setCopied] = useState(false);

  const model = useMemo(() => trainModel(ratings), [ratings]);
  const recs = useMemo(() => recommend(model, ratings, 6), [model, ratings]);
  const taste = useMemo(() => tasteProfile(ratings), [ratings]);
  const fans = useMemo(() => nearestFans(model, ratings, 4), [model, ratings]);
  const ratedCount = Object.keys(ratings).length;
  const confidence = Math.min(98, Math.round(30 + ratedCount * 7));

  const rate = (id: number, v: number) => {
    setPreset("");
    setRatings((r) => { const next = { ...r }; if (v === 0) delete next[id]; else next[id] = v; return next; });
  };

  // latent map coordinates (first two factors)
  const pts = MOVIES.map((m) => ({ m, x: model.movieFactors[m.id][0], y: model.movieFactors[m.id][1] }));
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const minX = Math.min(...xs, model.userFactors[0][0]), maxX = Math.max(...xs, model.userFactors[0][0]);
  const minY = Math.min(...ys, model.userFactors[0][1]), maxY = Math.max(...ys, model.userFactors[0][1]);
  const sx = (x: number) => 30 + ((x - minX) / (maxX - minX || 1)) * 440;
  const sy = (y: number) => 270 - ((y - minY) / (maxY - minY || 1)) * 240;

  const copyReport = async () => {
    const text = `RecommendForge — my AI movie picks\nRated ${ratedCount} movies · model RMSE ${model.rmseAfter.toFixed(2)} (was ${model.rmseBefore.toFixed(2)})\nTop taste: ${taste.slice(0, 3).map((t) => t.genre).join(", ")}\nRecommendations:\n${recs.map((r, i) => `${i + 1}. ${r.movie.title} — predicted ${r.predicted.toFixed(1)}/5 (${r.match}% match)`).join("\n")}`;
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <header className="fadeup">
          <p className="text-sm font-semibold uppercase tracking-widest text-violet-400">Collaborative filtering · Matrix factorization</p>
          <h1 className="mt-2 text-4xl font-extrabold sm:text-5xl">Recommend<span className="text-violet-400">Forge</span></h1>
          <p className="mt-3 max-w-3xl text-slate-300">
            Netflix does not read your mind. It reads people like you. Rate a few movies below and watch a real
            matrix-factorization model train in your browser on 60 movie fans — then guess what you will love next.
          </p>
        </header>

        <section className="mt-6 grid gap-3 sm:grid-cols-4">
          {[
            ["Your ratings", `${ratedCount} / 24`],
            ["Training ratings", model.ratingCount.toLocaleString()],
            ["Model error (RMSE)", `${model.rmseBefore.toFixed(2)} → ${model.rmseAfter.toFixed(2)}`],
            ["Confidence", ratedCount === 0 ? "Cold start" : `${confidence}%`],
          ].map(([k, v]) => (
            <div key={k} className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs uppercase tracking-wide text-slate-400">{k}</p>
              <p className="mt-1 text-xl font-bold">{v}</p>
            </div>
          ))}
        </section>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-sm text-slate-400">Try a taste:</span>
          {Object.keys(PRESETS).map((name) => (
            <button key={name} onClick={() => { setPreset(name); setRatings(PRESETS[name]); }}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${preset === name ? "bg-violet-600 text-white" : "bg-slate-800 text-slate-200 hover:bg-slate-700"}`}>{name}</button>
          ))}
          <button onClick={() => { setPreset(""); setRatings({}); }} className="rounded-full bg-slate-800 px-4 py-1.5 text-sm hover:bg-slate-700">Clear all</button>
          <button onClick={copyReport} className="ml-auto rounded-full bg-emerald-600 px-4 py-1.5 text-sm font-medium hover:bg-emerald-500">{copied ? "Copied ✓" : "Copy my picks"}</button>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-5">
          <section className="lg:col-span-3">
            <h2 className="text-xl font-bold">1 · Rate what you have seen</h2>
            <p className="mt-1 text-sm text-slate-400">Every star retrains the model instantly. Click the same star again to un-rate.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {MOVIES.map((m) => (
                <div key={m.id} className={`rounded-2xl border p-3 transition ${ratings[m.id] ? "border-violet-500/60 bg-violet-950/30" : "border-slate-800 bg-slate-900"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold leading-tight">{m.title}</p>
                      <p className="mt-0.5 text-xs text-slate-400">{m.year}</p>
                    </div>
                    <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: GENRE_COLORS[m.genre] + "33", color: GENRE_COLORS[m.genre] }}>{m.genre}</span>
                  </div>
                  <div className="mt-2"><Stars value={ratings[m.id] || 0} onRate={(v) => rate(m.id, v)} /></div>
                </div>
              ))}
            </div>
          </section>

          <section className="lg:col-span-2">
            <h2 className="text-xl font-bold">2 · The AI thinks you will love</h2>
            {ratedCount === 0 ? (
              <div className="mt-4 rounded-2xl border border-amber-500/40 bg-amber-950/30 p-4 text-sm text-amber-200">
                <strong>Cold start problem:</strong> with zero ratings the model only knows what is popular overall.
                Rate at least 3–4 movies and the picks become personal.
              </div>
            ) : null}
            <div className="mt-4 space-y-3">
              {recs.map((r, i) => (
                <div key={r.movie.id} className="fadeup rounded-2xl border border-slate-800 bg-slate-900 p-4" style={{ animationDelay: `${i * 60}ms` }}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold">{i + 1}. {r.movie.title} <span className="text-sm font-normal text-slate-400">({r.movie.year})</span></p>
                    <span className="rounded-full bg-violet-600 px-2.5 py-0.5 text-xs font-bold">{r.match}% match</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
                    <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400 transition-all duration-500" style={{ width: `${r.match}%` }} />
                  </div>
                  <p className="mt-2 text-sm text-slate-400">Predicted rating <strong className="text-amber-400">{r.predicted.toFixed(1)} / 5 ★</strong> · {r.movie.genre}</p>
                </div>
              ))}
            </div>

            <h2 className="mt-8 text-xl font-bold">Your taste profile</h2>
            <div className="mt-3 space-y-2 rounded-2xl border border-slate-800 bg-slate-900 p-4">
              {taste.map((t) => (
                <div key={t.genre} className="flex items-center gap-3 text-sm">
                  <span className="w-20 shrink-0">{t.genre}</span>
                  <div className="relative h-2.5 flex-1 rounded-full bg-slate-800">
                    <div className="absolute top-0 h-full rounded-full transition-all duration-500"
                      style={{ background: GENRE_COLORS[t.genre], left: t.score < 0 ? `${50 + t.score * 22}%` : "50%", width: `${Math.min(50, Math.abs(t.score) * 22)}%` }} />
                    <div className="absolute left-1/2 top-[-2px] h-3.5 w-px bg-slate-500" />
                  </div>
                  <span className="w-12 text-right text-slate-400">{t.score > 0 ? "+" : ""}{t.score.toFixed(2)}</span>
                </div>
              ))}
            </div>

            <h2 className="mt-8 text-xl font-bold">Fans like you</h2>
            <p className="mt-1 text-sm text-slate-400">Nearest neighbours in latent-factor space — the people driving your picks.</p>
            <div className="mt-3 space-y-2">
              {fans.map(({ fan, similarity, loved }) => (
                <div key={fan.id} className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm">
                  <div>
                    <p className="font-semibold">{fan.name}</p>
                    <p className="text-slate-400">{loved ? `Loved ${loved.title} — you have not rated it` : "No unseen 5★ pick"}</p>
                  </div>
                  <span className="font-bold text-emerald-400">{Math.round(Math.max(0, similarity) * 100)}% similar</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="mt-10 grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-xl font-bold">3 · Your taste on the latent map</h2>
            <p className="mt-1 text-sm text-slate-400">
              The model invents hidden dimensions (latent factors) nobody labelled. Movies near your star are the ones
              it expects you to love. Watch the map reorganise as you rate.
            </p>
            <div className="mt-3 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
              <svg viewBox="0 0 500 300" className="w-full">
                {pts.map(({ m, x, y }) => (
                  <g key={m.id}>
                    <circle cx={sx(x)} cy={sy(y)} r={ratings[m.id] ? 7 : 5} fill={GENRE_COLORS[m.genre]} opacity={ratings[m.id] ? 1 : 0.75} stroke="#0f172a" strokeWidth="1.5" />
                    <text x={sx(x) + 9} y={sy(y) + 3} fontSize="9" fill="#cbd5e1">{m.title.length > 18 ? m.title.slice(0, 17) + "…" : m.title}</text>
                  </g>
                ))}
                <text x={sx(model.userFactors[0][0])} y={sy(model.userFactors[0][1])} fontSize="22" textAnchor="middle" fill="#facc15">★</text>
                <text x={sx(model.userFactors[0][0])} y={sy(model.userFactors[0][1]) + 18} fontSize="10" textAnchor="middle" fill="#facc15" fontWeight="bold">YOU</text>
              </svg>
            </div>
            <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-400">
              {Object.entries(GENRE_COLORS).map(([g, c]) => (
                <span key={g} className="flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: c }} />{g}</span>
              ))}
            </div>
          </div>
          <div>
            <h2 className="text-xl font-bold">How it actually works</h2>
            <div className="mt-3 space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-5 text-sm leading-relaxed text-slate-300">
              <p><strong className="text-white">The trick:</strong> every fan and every movie gets 5 hidden numbers (latent factors). A predicted rating is basically the dot product of your numbers with the movie&apos;s numbers, plus biases.</p>
              <p><strong className="text-white">Training:</strong> gradient descent (SGD) runs {model.epochs} epochs over {model.ratingCount.toLocaleString()} ratings, nudging those numbers until predictions match reality — error drops from {model.rmseBefore.toFixed(2)} to {model.rmseAfter.toFixed(2)} stars.</p>
              <p><strong className="text-white">Why it feels smart:</strong> nobody told the model what &quot;Sci-Fi&quot; means. It discovers taste clusters purely from who liked what — the same idea behind the Netflix Prize-winning systems.</p>
              <p><strong className="text-white">Honest note:</strong> the 60 fans here are simulated so the tool works with zero sign-up and zero API keys. Your ratings never leave this page.</p>
            </div>
          </div>
        </section>

        <footer className="mt-12 border-t border-slate-800 pt-6 text-center text-sm text-slate-500">
          Built by Dilawar Ayaz · Next.js + TypeScript + Tailwind · 100% client-side, no API keys
        </footer>
      </div>
    </main>
  );
}
