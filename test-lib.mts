import { MOVIES, PRESETS, generateCommunity, nearestFans, predict, recommend, tasteProfile, trainModel } from "./lib/recommend.ts";
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, extra = "") => { console.log(ok ? "PASS" : "FAIL", name, extra); ok ? pass++ : fail++; };

check("24 movies", MOVIES.length === 24);
const community = generateCommunity();
check("60 fans", community.length === 60);
check("community ratings in 1..5", community.every(f => f.ratings.every(r => r.value >= 1 && r.value <= 5)));
check("community deterministic", JSON.stringify(generateCommunity()[0].ratings) === JSON.stringify(community[0].ratings));

const sciFi = trainModel(PRESETS["Sci-fi nerd"]);
check("training reduces RMSE", sciFi.rmseAfter < sciFi.rmseBefore, `${sciFi.rmseBefore.toFixed(2)} -> ${sciFi.rmseAfter.toFixed(2)}`);
check("RMSE sane (<1.0)", sciFi.rmseAfter < 1.0, sciFi.rmseAfter.toFixed(3));
const recs = recommend(sciFi, PRESETS["Sci-fi nerd"]);
check("6 recommendations, none already rated", recs.length === 6 && recs.every(r => !(r.movie.id in PRESETS["Sci-fi nerd"])));
check("recommendations sorted desc", recs.every((r, i) => i === 0 || recs[i - 1].predicted >= r.predicted));
check("predictions within 1..5", MOVIES.every(m => { const p = predict(sciFi, 0, m.id); return p >= 1 && p <= 5; }));

const romance = trainModel(PRESETS["Romance lover"]);
const action = trainModel(PRESETS["Action fan"]);
// romance lover should be predicted to like La La Land (13, already rated 5) vs Mad Max (0, rated 1) direction
check("romance fan: romance > action prediction", predict(romance, 0, 14) > predict(romance, 0, 1),
  `${predict(romance, 0, 14).toFixed(2)} vs ${predict(romance, 0, 1).toFixed(2)}`);
check("action fan: action > romance prediction", predict(action, 0, 0) > predict(action, 0, 14),
  `${predict(action, 0, 0).toFixed(2)} vs ${predict(action, 0, 14).toFixed(2)}`);
check("different tastes -> different top pick",
  recommend(romance, PRESETS["Romance lover"])[0].movie.id !== recommend(action, PRESETS["Action fan"])[0].movie.id);

const taste = tasteProfile(PRESETS["Sci-fi nerd"]);
check("sci-fi preset taste top is Sci-Fi", taste[0].genre === "Sci-Fi", JSON.stringify(taste[0]));
check("empty taste all zero", tasteProfile({}).every(t => t.score === 0));
const cold = trainModel({});
check("cold start still recommends", recommend(cold, {}).length === 6);
const fans = nearestFans(sciFi, PRESETS["Sci-fi nerd"]);
check("4 neighbours, similarity in range", fans.length === 4 && fans.every(f => f.similarity >= -1 && f.similarity <= 1));
check("neighbours sorted by similarity", fans.every((f, i) => i === 0 || fans[i - 1].similarity >= f.similarity));
const again = trainModel(PRESETS["Sci-fi nerd"]);
check("training deterministic", Math.abs(again.rmseAfter - sciFi.rmseAfter) < 1e-9);

console.log(`\n${pass}/${pass + fail} tests pass`);
if (fail) process.exit(1);
